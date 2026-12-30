import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database.js';
import {
  generateTokens,
  generateOtpCode,
  verifyAccessToken,
  verifyRefreshToken,
} from '../utils/token.js';
import { sendOtpEmail } from '../utils/email.js';
import { sendOtp, verifyWidgetOtp, isLocalOtpBypassAllowed } from '../utils/sms.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { setExpiringJson, getExpiringJson, deleteKey } from '../utils/redis.js';

const router = Router();

const OTP_TTL_SECONDS = 10 * 60;
const MAX_OTP_ATTEMPTS = 5;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatUserResponse(user, fallbackName = null) {
  return {
    id: user.id,
    phone: user.phone || null,
    email: user.email || null,
    name: user.name || fallbackName || null,
    dogName: user.dogName || null,
    role: user.role || 'CUSTOMER',
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    hasPassword: Boolean(user.passwordHash),
    mostOrderedProduct: user.mostOrderedProduct || null,
    lastOrderDate: user.lastOrderDate || null,
    lastOrderSummary: user.lastOrderSummary || null,
    lastOrderStatus: user.lastOrderStatus || null,
  };
}

/** Build refreshToken cookie options matching protocol and same-origin vs cross-origin context. */
function getRefreshCookieOptions(req, includeMaxAge = true) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const origin = req.headers.origin;
  const host = req.headers.host;
  let isCrossOrigin = false;
  if (origin && host) {
    try {
      isCrossOrigin = new URL(origin).host !== host;
    } catch {
      isCrossOrigin = false;
    }
  }

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps && isCrossOrigin ? 'none' : 'lax',
    path: '/',
    ...(includeMaxAge ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
  };
}

function isDevBypassEnabled(req = null) {
  return isLocalOtpBypassAllowed(req);
}

function normalizePhone(rawPhone) {
  if (!rawPhone) return '';
  const digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

function normalizeEmail(rawEmail) {
  return String(rawEmail || '').toLowerCase().trim();
}

async function verifyStoredOtp(storeKey, submittedOtp, allowBypassCode = false) {
  const cleanedOtp = String(submittedOtp || '').replace(/\D/g, '').trim();
  if (!cleanedOtp) {
    return { ok: false, error: 'Verification code is required.' };
  }

  if (allowBypassCode && (cleanedOtp === '1234' || cleanedOtp === '123456')) {
    await deleteKey(storeKey);
    return { ok: true };
  }

  const stored = await getExpiringJson(storeKey);
  if (!stored) {
    return { ok: false, error: 'OTP not found or expired. Please request a new one.' };
  }

  if (Date.now() > stored.expiresAt) {
    await deleteKey(storeKey);
    return { ok: false, error: 'OTP has expired. Please request a new one.' };
  }

  const nextAttempts = (stored.attempts || 0) + 1;
  if (nextAttempts > MAX_OTP_ATTEMPTS) {
    await deleteKey(storeKey);
    return { ok: false, error: 'Too many incorrect attempts. Please request a new OTP.' };
  }

  if (cleanedOtp !== stored.otp) {
    if (stored.provider === 'msg91-widget' && stored.reqId) {
      const widgetCheck = await verifyWidgetOtp(stored.reqId, cleanedOtp);
      if (widgetCheck.ok) {
        await deleteKey(storeKey);
        return { ok: true };
      }
      const remainingSeconds = Math.max(1, Math.ceil((stored.expiresAt - Date.now()) / 1000));
      await setExpiringJson(storeKey, { ...stored, attempts: nextAttempts }, remainingSeconds);
      return { ok: false, error: widgetCheck.error || 'Incorrect OTP. Please try again.' };
    }

    const remainingSeconds = Math.max(1, Math.ceil((stored.expiresAt - Date.now()) / 1000));
    await setExpiringJson(storeKey, { ...stored, attempts: nextAttempts }, remainingSeconds);
    return { ok: false, error: 'Incorrect OTP. Please try again.' };
  }

  await deleteKey(storeKey);
  return { ok: true };
}

function setAuthCookiesAndRespond(req, res, user, { status = 200, isNewUser = false, message } = {}) {
  const { accessToken, refreshToken } = generateTokens(user);
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions(req));
  return res.status(status).json({
    ...(message ? { message } : {}),
    user: formatUserResponse(user),
    token: accessToken,
    isNewUser,
  });
}

// ─── 1. MOBILE SMS OTP ────────────────────────────────────────────────────────

// POST /api/v1/auth/send-otp
router.post(
  '/send-otp',
  rateLimit({ windowMs: 10 * 60 * 1000, max: 10, key: (req) => `${req.ip}:${normalizePhone(req.body?.phone)}` }),
  async (req, res, next) => {
    try {
      const cleanPhone = normalizePhone(req.body?.phone);
      if (!cleanPhone || cleanPhone.length !== 10) {
        return res.status(400).json({ error: 'Valid 10-digit Indian mobile number is required' });
      }

      const otp = generateOtpCode();
      const storeKey = `otp:sms:${cleanPhone}`;

      let smsResult = { success: false, dispatched: false, provider: null, reqId: null };
      try {
        smsResult = await sendOtp(cleanPhone, otp, req);
      } catch (smsErr) {
        console.warn(`SMS dispatch error for ${cleanPhone}:`, smsErr.message);
      }

      if (!smsResult.success) {
        return res.status(502).json({ error: 'Could not send SMS verification code right now. Please try again or use Email/Google.' });
      }

      await setExpiringJson(
        storeKey,
        {
          otp,
          provider: smsResult.provider || 'local',
          reqId: smsResult.reqId || null,
          expiresAt: Date.now() + OTP_TTL_SECONDS * 1000,
          attempts: 0,
        },
        OTP_TTL_SECONDS
      );

      return res.json({
        message: 'OTP sent to mobile via SMS',
        phone: cleanPhone,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/auth/verify-otp
router.post(
  '/verify-otp',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 15, key: (req) => `${req.ip}:${normalizePhone(req.body?.phone)}` }),
  async (req, res, next) => {
    try {
      const { phone, otp, accessToken } = req.body;
      if (!phone && !accessToken) {
        return res.status(400).json({ error: 'Phone or verified access token is required' });
      }

      let verifiedPhone = normalizePhone(phone);
      let verifiedByWidget = false;

      if (accessToken && process.env.MSG91_AUTH_KEY) {
        try {
          const msg91Res = await fetch('https://api.msg91.com/api/v5/widget/verifyAccessToken', {
            method: 'POST',
            headers: {
              authkey: process.env.MSG91_AUTH_KEY,
              'Content-Type': 'application/json',
            },
            signal: AbortSignal.timeout(8000),
            body: JSON.stringify({ 'access-token': accessToken }),
          });

          const msg91Data = await msg91Res.json().catch(() => ({}));
          if (msg91Data.type === 'success' || msg91Data.status === 'success') {
            const rawIdentifier = msg91Data.data?.identifier || msg91Data.message || msg91Data.mobile || '';
            const cleanedId = normalizePhone(rawIdentifier);
            if (cleanedId.length === 10) {
              verifiedPhone = cleanedId;
              verifiedByWidget = true;
            }
          } else if (!otp) {
            return res.status(400).json({ error: msg91Data.message || 'OTP verification failed' });
          }
        } catch (err) {
          console.error('MSG91 verifyAccessToken error:', err.message);
          if (!otp) {
            return res.status(502).json({ error: 'Failed to verify OTP with MSG91' });
          }
        }
      }

      if (!verifiedByWidget) {
        if (!verifiedPhone || verifiedPhone.length !== 10 || !otp) {
          return res.status(400).json({ error: 'Valid 10-digit phone number and OTP are required' });
        }

        const check = await verifyStoredOtp(`otp:sms:${verifiedPhone}`, otp, isDevBypassEnabled(req));
        if (!check.ok) {
          return res.status(400).json({ error: check.error });
        }
      }

      let user = await prisma.user.findUnique({ where: { phone: verifiedPhone } });
      const isNewUser = !user || !user.name;

      if (!user) {
        user = await prisma.user.create({
          data: { phone: verifiedPhone, phoneVerified: true },
        });
      } else if (!user.phoneVerified) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { phoneVerified: true },
        });
      }

      return setAuthCookiesAndRespond(req, res, user, { isNewUser });
    } catch (error) {
      next(error);
    }
  }
);

// ─── 2. EMAIL OTP (PASSWORDLESS) ──────────────────────────────────────────────

// POST /api/v1/auth/send-email-otp
router.post(
  '/send-email-otp',
  rateLimit({ windowMs: 10 * 60 * 1000, max: 6, key: (req) => `${req.ip}:${normalizeEmail(req.body?.email)}` }),
  async (req, res, next) => {
    try {
      const normalizedEmail = normalizeEmail(req.body?.email);
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Valid email address is required' });
      }

      const otp = generateOtpCode();
      const storeKey = `otp:email:${normalizedEmail}`;
      await setExpiringJson(
        storeKey,
        { otp, expiresAt: Date.now() + OTP_TTL_SECONDS * 1000, attempts: 0 },
        OTP_TTL_SECONDS
      );

      console.log(`\n  📧 [Email OTP] Code for ${normalizedEmail}: ${otp}\n`);

      const emailResult = await sendOtpEmail(normalizedEmail, otp, 'login');
      if (!emailResult.success) {
        console.error('Email OTP send failed:', emailResult.error);
        if (isDevBypassEnabled(req)) {
          return res.json({
            message: 'Verification code sent to email',
            email: normalizedEmail,
          });
        }
        await deleteKey(storeKey);
        return res.status(502).json({ error: 'Failed to send verification email. Please try again.' });
      }

      return res.json({ message: 'Verification code sent to email', email: normalizedEmail });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/auth/verify-email-otp
router.post(
  '/verify-email-otp',
  rateLimit({ windowMs: 10 * 60 * 1000, max: 12, key: (req) => `${req.ip}:${normalizeEmail(req.body?.email)}` }),
  async (req, res, next) => {
    try {
      const normalizedEmail = normalizeEmail(req.body?.email);
      const { otp } = req.body;
      if (!EMAIL_REGEX.test(normalizedEmail) || !otp) {
        return res.status(400).json({ error: 'Valid email and OTP are required' });
      }

      const check = await verifyStoredOtp(`otp:email:${normalizedEmail}`, otp, isDevBypassEnabled(req));
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }

      let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      const isNewUser = !user || !user.name;

      if (!user) {
        user = await prisma.user.create({
          data: { email: normalizedEmail, emailVerified: true, phoneVerified: false },
        });
      } else if (!user.emailVerified) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { emailVerified: true },
        });
      }

      return setAuthCookiesAndRespond(req, res, user, { isNewUser });
    } catch (error) {
      next(error);
    }
  }
);

// ─── 3. EMAIL & PASSWORD (REGISTER, LOGIN, FORGOT/RESET PASSWORD) ─────────────

// POST /api/v1/auth/register
router.post(
  '/register',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }),
  async (req, res, next) => {
    try {
      const { email, password, name, phone } = req.body;
      const normalizedEmail = normalizeEmail(email);
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Valid email address is required' });
      }
      if (!password || String(password).length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }

      const cleanPhone = phone ? normalizePhone(phone) : undefined;
      if (cleanPhone && cleanPhone.length !== 10) {
        return res.status(400).json({ error: 'Mobile number must be 10 digits' });
      }

      const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (existing) {
        return res.status(400).json({ error: 'An account with this email already exists. Try signing in instead.' });
      }

      if (cleanPhone) {
        const existingPhone = await prisma.user.findUnique({ where: { phone: cleanPhone } });
        if (existingPhone) {
          return res.status(400).json({ error: 'This mobile number is already registered. Sign in with SMS OTP or use another number.' });
        }
      }

      const passwordHash = await bcrypt.hash(String(password), 10);
      const user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          name: name?.trim() || null,
          phone: cleanPhone || null,
          phoneVerified: false,
          emailVerified: true,
        },
      });

      return setAuthCookiesAndRespond(req, res, user, {
        status: 201,
        isNewUser: !user.name,
      });
    } catch (error) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'An account with this email or mobile already exists.' });
      }
      next(error);
    }
  }
);

// POST /api/v1/auth/login
router.post(
  '/login',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 12, key: (req) => `${req.ip}:${normalizeEmail(req.body?.email)}` }),
  async (req, res, next) => {
    try {
      const normalizedEmail = normalizeEmail(req.body?.email);
      const { password } = req.body;
      if (!EMAIL_REGEX.test(normalizedEmail) || !password) {
        return res.status(400).json({ error: 'Valid email and password are required' });
      }

      const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      if (!user.passwordHash) {
        return res.status(400).json({
          error: 'No password is set for this email yet. Sign in with Google, Email OTP, or reset your password to set one.',
        });
      }

      const isMatch = await bcrypt.compare(String(password), user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      return setAuthCookiesAndRespond(req, res, user, { isNewUser: !user.name });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/auth/forgot-password
router.post(
  '/forgot-password',
  rateLimit({ windowMs: 10 * 60 * 1000, max: 5, key: (req) => `${req.ip}:${normalizeEmail(req.body?.email)}` }),
  async (req, res, next) => {
    try {
      const normalizedEmail = normalizeEmail(req.body?.email);
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Valid email address is required' });
      }

      const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!user) {
        return res.status(404).json({ error: 'No account found with that email address. Please create an account first.' });
      }

      const otp = generateOtpCode();
      const storeKey = `otp:reset:${normalizedEmail}`;
      await setExpiringJson(
        storeKey,
        { otp, expiresAt: Date.now() + OTP_TTL_SECONDS * 1000, attempts: 0 },
        OTP_TTL_SECONDS
      );

      console.log(`\n  🔑 [Password Reset OTP] Code for ${normalizedEmail}: ${otp}\n`);

      const emailResult = await sendOtpEmail(normalizedEmail, otp, 'reset');
      if (!emailResult.success) {
        console.error('Reset OTP email send failed:', emailResult.error);
        if (isDevBypassEnabled(req)) {
          return res.json({
            message: 'Password reset code sent to your email',
            email: normalizedEmail,
          });
        }
        await deleteKey(storeKey);
        return res.status(502).json({ error: 'Failed to send password reset email. Please try again.' });
      }

      return res.json({
        message: 'Password reset code sent to your email',
        email: normalizedEmail,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/auth/reset-password
router.post(
  '/reset-password',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10, key: (req) => `${req.ip}:${normalizeEmail(req.body?.email)}` }),
  async (req, res, next) => {
    try {
      const normalizedEmail = normalizeEmail(req.body?.email);
      const { otp, newPassword } = req.body;

      if (!EMAIL_REGEX.test(normalizedEmail) || !otp) {
        return res.status(400).json({ error: 'Valid email and verification code are required' });
      }
      if (!newPassword || String(newPassword).length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters' });
      }

      const check = await verifyStoredOtp(`otp:reset:${normalizedEmail}`, otp, isDevBypassEnabled(req));
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }

      const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!existing) {
        return res.status(404).json({ error: 'Account not found.' });
      }

      const passwordHash = await bcrypt.hash(String(newPassword), 10);
      const user = await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash, emailVerified: true },
      });

      return setAuthCookiesAndRespond(req, res, user, {
        message: 'Password updated successfully',
        isNewUser: !user.name,
      });
    } catch (error) {
      next(error);
    }
  }
);

// ─── 4. GOOGLE / GMAIL OAUTH ──────────────────────────────────────────────────

// POST /api/v1/auth/google
router.post(
  '/google',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }),
  async (req, res, next) => {
    try {
      const { credential, accessToken } = req.body;
      if (!credential && !accessToken) {
        return res.status(400).json({ error: 'Google credential or access token is required' });
      }

      const expectedClientId = process.env.GOOGLE_CLIENT_ID;
      let payload;

      if (credential) {
        const verifyRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
          { signal: AbortSignal.timeout(8000) }
        );
        payload = await verifyRes.json().catch(() => ({}));
        if (!verifyRes.ok || !payload.email) {
          return res.status(401).json({ error: payload.error_description || 'Invalid Google credential' });
        }
        if (expectedClientId && payload.aud !== expectedClientId) {
          return res.status(401).json({ error: 'Google token audience mismatch' });
        }
        if (payload.email_verified !== true && payload.email_verified !== 'true') {
          return res.status(401).json({ error: 'Google account email is not verified' });
        }
      } else {
        const [userinfoRes, tokeninfoRes] = await Promise.all([
          fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(8000),
          }),
          expectedClientId
            ? fetch(
                `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
                { signal: AbortSignal.timeout(8000) }
              ).catch(() => null)
            : Promise.resolve(null),
        ]);

        payload = await userinfoRes.json().catch(() => ({}));
        if (!userinfoRes.ok || !payload.email) {
          return res.status(401).json({ error: 'Invalid or expired Google access token' });
        }
        if (payload.email_verified === false) {
          return res.status(401).json({ error: 'Google account email is not verified' });
        }
        if (expectedClientId && tokeninfoRes?.ok) {
          const tokenInfo = await tokeninfoRes.json().catch(() => ({}));
          const tokenAud = tokenInfo.aud || tokenInfo.azp;
          if (tokenAud && tokenAud !== expectedClientId) {
            return res.status(401).json({ error: 'Google token client mismatch' });
          }
        }
      }

      const email = normalizeEmail(payload.email);
      const name = payload.name || payload.given_name || null;

      let user = await prisma.user.findUnique({ where: { email } });
      let isNewUser = false;

      if (!user) {
        isNewUser = true;
        user = await prisma.user.create({
          data: {
            email,
            name,
            emailVerified: true,
            phoneVerified: false,
          },
        });
      } else {
        const updateData = {};
        if (!user.name && name) updateData.name = name;
        if (!user.emailVerified) updateData.emailVerified = true;

        if (Object.keys(updateData).length > 0) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: updateData,
          });
        }
      }

      return setAuthCookiesAndRespond(req, res, user, {
        isNewUser: isNewUser || !user.name,
      });
    } catch (error) {
      if (error.name === 'TimeoutError' || error.name === 'AbortError') {
        return res.status(504).json({ error: 'Google verification timed out. Please try again.' });
      }
      console.error('Google Auth Error:', error);
      return res.status(500).json({ error: error.message || 'Google sign-in encountered an internal error.' });
    }
  }
);

// ─── 5. SESSION & PROFILE LIFECYCLE ───────────────────────────────────────────

// POST /api/v1/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ error: 'No refresh token provided' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      res.clearCookie('refreshToken', getRefreshCookieOptions(req, false));
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      res.clearCookie('refreshToken', getRefreshCookieOptions(req, false));
      return res.status(401).json({ error: 'User no longer exists' });
    }

    return setAuthCookiesAndRespond(req, res, user, { isNewUser: !user.name });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken', getRefreshCookieOptions(req, false));
  // Clear legacy cookie path `/` in case older cookies exist
  res.clearCookie('refreshToken', { ...getRefreshCookieOptions(req, false), path: '/' });
  res.json({ message: 'Logged out' });
});

// GET /api/v1/auth/me
router.get('/me', async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Not authenticated' });

    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) return res.status(401).json({ error: 'User not found' });

    res.json({ user: formatUserResponse(user) });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired or invalid' });
    }
    next(error);
  }
});

// PUT /api/v1/auth/profile
router.put('/profile', async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Not authenticated' });

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        const refreshCookie = req.cookies?.refreshToken;
        if (!refreshCookie) {
          return res.status(401).json({ error: 'Session expired. Please log in again.' });
        }
        try {
          decoded = verifyRefreshToken(refreshCookie);
        } catch {
          return res.status(401).json({ error: 'Session expired. Please log in again.' });
        }
      } else {
        return res.status(401).json({ error: 'Invalid session. Please log in again.' });
      }
    }

    const { name, email, phone, dogName, password } = req.body;
    const cleanPhone = phone ? normalizePhone(phone) : (phone === null ? null : undefined);
    const cleanEmail = email ? normalizeEmail(email) : (email === null ? null : undefined);
    const cleanName = name ? name.trim() : (name === null ? null : undefined);
    const cleanDogName = dogName !== undefined ? (dogName ? dogName.trim() : null) : undefined;

    if (cleanPhone && cleanPhone.length !== 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
    }
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    // 1. Check if phone is already linked to another user
    if (cleanPhone) {
      const existingPhoneUser = await prisma.user.findUnique({ where: { phone: cleanPhone } });
      if (existingPhoneUser && existingPhoneUser.id !== decoded.userId) {
        if (!existingPhoneUser.email) {
          await prisma.order.updateMany({
            where: { userId: existingPhoneUser.id },
            data: { userId: decoded.userId },
          });
          await prisma.address.updateMany({
            where: { userId: existingPhoneUser.id },
            data: { userId: decoded.userId },
          });
          await prisma.cartItem.deleteMany({ where: { userId: existingPhoneUser.id } });
          await prisma.wishlistItem.deleteMany({ where: { userId: existingPhoneUser.id } });
          await prisma.user.delete({ where: { id: existingPhoneUser.id } });
        } else {
          return res.status(400).json({
            error: `This mobile number is already linked to another account (${existingPhoneUser.email}).`,
          });
        }
      }
    }

    // 2. Check if email is already linked to another user
    if (cleanEmail) {
      const existingEmailUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existingEmailUser && existingEmailUser.id !== decoded.userId) {
        return res.status(400).json({
          error: 'This email address is already linked to another account.',
        });
      }
    }

    const updateData = {};
    if (cleanName !== undefined) updateData.name = cleanName;
    if (cleanEmail !== undefined) updateData.email = cleanEmail;
    if (cleanPhone !== undefined) updateData.phone = cleanPhone;
    if (cleanDogName !== undefined) updateData.dogName = cleanDogName;

    if (password && String(password).trim()) {
      if (String(password).trim().length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      }
      updateData.passwordHash = await bcrypt.hash(String(password).trim(), 10);
    }

    const user = await prisma.user.update({
      where: { id: decoded.userId },
      data: updateData,
    });

    const { accessToken: newAccessToken, refreshToken } = generateTokens(user);
    res.cookie('refreshToken', refreshToken, getRefreshCookieOptions(req));

    res.json({
      message: 'Profile updated successfully',
      user: formatUserResponse(user),
      token: newAccessToken,
    });
  } catch (error) {
    console.error('Profile update error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({
        error: 'The mobile number or email address is already registered to another account.',
      });
    }
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
    }
    next(error);
  }
});

export default router;
