/**
 * Unified Multi-Option Auth Client (SMS OTP, Google/Gmail OAuth, Email & Password, Email OTP, Password Reset)
 */

export const CLOUD_API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
export const LOCAL_API_URL = 'http://localhost:5000/api/v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isLocalhost() {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.endsWith('.local')
  );
}

function getEndpoints(path) {
  // When using relative `/api/v1` (Docker Caddy / Next proxy), stay on same origin cleanly.
  // Only fall back to direct port 5000 if an explicit remote API URL is unreachable during localhost dev.
  if (CLOUD_API_URL.startsWith('/')) {
    const isStandaloneNextDev =
      typeof window !== 'undefined' &&
      isLocalhost() &&
      window.location.port === '3000';
    return isStandaloneNextDev
      ? [`${CLOUD_API_URL}${path}`, `${LOCAL_API_URL}${path}`]
      : [`${CLOUD_API_URL}${path}`];
  }
  return isLocalhost()
    ? [`${LOCAL_API_URL}${path}`, `${CLOUD_API_URL}${path}`]
    : [`${CLOUD_API_URL}${path}`];
}

function normalizePhoneInput(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

function formatFetchError(err, fallback = 'Could not connect to server. Please try again.') {
  if (!err) return fallback;
  const msg = typeof err === 'string' ? err : err.message || '';
  if (
    err?.name === 'AbortError' ||
    err?.name === 'TimeoutError' ||
    msg.toLowerCase().includes('abort')
  ) {
    return 'Request timed out. Please check your connection and try again.';
  }
  return msg || fallback;
}

/** Fetch with an explicit AbortError reason and timeout (default 30s for Render cold starts) */
async function fetchWithTimeout(url, options, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'AbortError'));
  }, timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function postAuth(path, body, fallbackError, { requireUser = false } = {}) {
  const endpoints = getEndpoints(path);
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'include',
      });

      const contentType = res.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');
      const data = isJson ? await res.json().catch(() => ({})) : {};

      if (res.ok && (!requireUser || data.user)) {
        return { success: true, ...data };
      }

      if (!res.ok && !isJson) {
        lastError =
          res.status === 404
            ? 'Authentication endpoint could not be reached (404).'
            : `Authentication service temporarily unavailable (${res.status}). Please try again.`;
        continue;
      }

      const apiMsg =
        typeof data.error === 'string'
          ? data.error
          : typeof data.message === 'string'
          ? data.message
          : fallbackError;

      // Do not retry alternate endpoint on explicit 4xx JSON validation/auth errors
      if (res.status >= 400 && res.status < 500) {
        return { success: false, error: apiMsg, status: res.status };
      }

      lastError = apiMsg;
    } catch (err) {
      lastError = formatFetchError(err, fallbackError);
    }
  }

  return {
    success: false,
    error: lastError || fallbackError,
  };
}

/* ─────────────────────────────────────────────────────────────
   1. PHONE SMS OTP
   ───────────────────────────────────────────────────────────── */

export async function sendOtpService(phone) {
  const cleanPhone = normalizePhoneInput(phone);
  if (cleanPhone.length !== 10) {
    return { success: false, error: 'Please enter a valid 10-digit mobile number' };
  }
  return postAuth('/auth/send-otp', { phone: cleanPhone }, 'Failed to send SMS OTP');
}

export async function verifyOtpService({ phone, otp }) {
  const cleanPhone = normalizePhoneInput(phone);
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (cleanPhone.length !== 10) {
    return { success: false, error: 'Valid 10-digit phone number required' };
  }
  if (cleanOtp.length < 4) {
    return { success: false, error: 'Please enter the verification code' };
  }

  return postAuth(
    '/auth/verify-otp',
    { phone: cleanPhone, otp: cleanOtp },
    'Incorrect or expired OTP. Please try again.',
    { requireUser: true }
  );
}

/* ─────────────────────────────────────────────────────────────
   2. EMAIL & PASSWORD + FORGOT/RESET PASSWORD
   ───────────────────────────────────────────────────────────── */

export async function loginWithPasswordService({ email, password }) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const cleanPassword = String(password || '');

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: 'Please enter a valid email address' };
  }
  if (!cleanPassword) {
    return { success: false, error: 'Please enter your password' };
  }

  return postAuth(
    '/auth/login',
    { email: normalizedEmail, password: cleanPassword },
    'Invalid email or password',
    { requireUser: true }
  );
}

export async function registerWithPasswordService({ email, password, name, phone }) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const cleanPassword = String(password || '');
  const cleanPhone = phone ? normalizePhoneInput(phone) : undefined;

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: 'Valid email address is required' };
  }
  if (cleanPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }
  if (cleanPhone && cleanPhone.length !== 10) {
    return { success: false, error: 'Mobile number must be 10 digits' };
  }

  return postAuth(
    '/auth/register',
    {
      email: normalizedEmail,
      password: cleanPassword,
      name: name?.trim() || undefined,
      phone: cleanPhone || undefined,
    },
    'Could not create account.',
    { requireUser: true }
  );
}

export async function forgotPasswordService(email) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: 'Please enter a valid email address' };
  }
  return postAuth(
    '/auth/forgot-password',
    { email: normalizedEmail },
    'Could not send password reset code.'
  );
}

export async function resetPasswordService({ email, otp, newPassword }) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  const cleanPassword = String(newPassword || '');

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: 'Valid email address is required' };
  }
  if (cleanOtp.length < 4) {
    return { success: false, error: 'Please enter the verification code' };
  }
  if (cleanPassword.length < 6) {
    return { success: false, error: 'New password must be at least 6 characters' };
  }

  return postAuth(
    '/auth/reset-password',
    { email: normalizedEmail, otp: cleanOtp, newPassword: cleanPassword },
    'Could not reset password.',
    { requireUser: true }
  );
}

/* ─────────────────────────────────────────────────────────────
   3. GOOGLE / GMAIL OAUTH SIGN-IN
   ───────────────────────────────────────────────────────────── */

export async function googleAuthService(payload) {
  return postAuth(
    '/auth/google',
    payload,
    'Google sign-in failed. Please try again.',
    { requireUser: true }
  );
}

let googleSdkPromise = null;

/**
 * Dynamically load Google Identity Services SDK once and wait until ready.
 */
export function loadGoogleGsiScript(timeoutMs = 8000) {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.oauth2 || window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (googleSdkPromise) return googleSdkPromise;

  googleSdkPromise = new Promise((resolve) => {
    const finish = (ok) => {
      if (!ok) googleSdkPromise = null;
      resolve(ok);
    };

    const existing = document.getElementById('google-gsi-client');
    const timer = setTimeout(() => finish(Boolean(window.google?.accounts)), timeoutMs);

    const onReady = () => {
      clearTimeout(timer);
      finish(true);
    };
    const onFail = () => {
      clearTimeout(timer);
      finish(false);
    };

    if (existing) {
      if (window.google?.accounts?.oauth2 || window.google?.accounts?.id) {
        onReady();
      } else {
        existing.addEventListener('load', onReady, { once: true });
        existing.addEventListener('error', onFail, { once: true });
      }
      return;
    }

    const s = document.createElement('script');
    s.id = 'google-gsi-client';
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = onReady;
    s.onerror = onFail;
    document.body.appendChild(s);
  });

  return googleSdkPromise;
}

/**
 * Trigger Google / Gmail OAuth popup flow cleanly with error & cancellation callbacks.
 * @returns {Promise<{ success: boolean, payload?: { accessToken?: string, credential?: string }, error?: string }>}
 */
export async function requestGoogleCredential() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) {
    return { success: false, error: 'Google Sign-In is not configured yet.' };
  }

  const loaded = await loadGoogleGsiScript();
  if (!loaded || !window.google?.accounts) {
    return {
      success: false,
      error: 'Could not load Google Sign-In. Check your internet or blocker settings and try again.',
    };
  }

  if (window.google.accounts.oauth2) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (result) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };

      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'email profile openid',
          callback: (resp) => {
            if (resp?.access_token) {
              done({ success: true, payload: { accessToken: resp.access_token } });
            } else if (resp?.error) {
              done({
                success: false,
                error:
                  resp.error === 'access_denied'
                    ? 'Google sign-in permission was declined.'
                    : `Google sign-in failed (${resp.error}).`,
              });
            } else {
              done({ success: false, error: 'Google sign-in was cancelled.' });
            }
          },
          error_callback: (err) => {
            const type = err?.type || '';
            if (type === 'popup_closed') {
              done({ success: false, error: 'Google sign-in window was closed.' });
            } else if (type === 'popup_failed_to_open') {
              done({
                success: false,
                error: 'Popup was blocked by your browser. Please allow popups for this site and try again.',
              });
            } else {
              done({
                success: false,
                error: err?.message || 'Google sign-in could not start. Please try Email OTP instead.',
              });
            }
          },
        });

        client.requestAccessToken({ prompt: 'select_account' });
      } catch (err) {
        done({ success: false, error: err?.message || 'Could not open Google sign-in.' });
      }
    });
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (resp) => {
          if (resp?.credential) {
            done({ success: true, payload: { credential: resp.credential } });
          } else {
            done({ success: false, error: 'Google sign-in was cancelled.' });
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
          done({
            success: false,
            error: 'Google One Tap could not be displayed. Please try Email OTP or Email & Password.',
          });
        }
      });
    } catch (err) {
      done({ success: false, error: err?.message || 'Could not initialize Google sign-in.' });
    }
  });
}

/* ─────────────────────────────────────────────────────────────
   4. EMAIL OTP LOGIN (PASSWORDLESS)
   ───────────────────────────────────────────────────────────── */

export async function sendEmailOtpService(email) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: 'Please enter a valid email address' };
  }
  return postAuth('/auth/send-email-otp', { email: normalizedEmail }, 'Failed to send email OTP.');
}

export async function verifyEmailOtpService({ email, otp }) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: 'Valid email address is required' };
  }
  if (cleanOtp.length < 4) {
    return { success: false, error: 'Please enter the verification code' };
  }

  return postAuth(
    '/auth/verify-email-otp',
    { email: normalizedEmail, otp: cleanOtp },
    'Incorrect or expired email OTP.',
    { requireUser: true }
  );
}

/* ─────────────────────────────────────────────────────────────
   5. SESSION REFRESH
   ───────────────────────────────────────────────────────────── */

export async function refreshSessionService() {
  return postAuth('/auth/refresh', {}, 'Session expired. Please sign in again.', { requireUser: true });
}
