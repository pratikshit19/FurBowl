/**
 * Complete Multi-Option Auth Client (SMS OTP, Email/Password, Gmail/Google, Email OTP)
 * Automatically handles localhost dev and cloud failovers with timeout resilience.
 */

export const CLOUD_API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
export const LOCAL_API_URL = 'http://localhost:5000/api/v1';

export function isLocalhost() {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.endsWith('.local')
  );
}

function getEndpoints(path) {
  if (CLOUD_API_URL.startsWith('/')) {
    return isLocalhost()
      ? [`${CLOUD_API_URL}${path}`, `${LOCAL_API_URL}${path}`]
      : [`${CLOUD_API_URL}${path}`];
  }
  return isLocalhost()
    ? [`${LOCAL_API_URL}${path}`, `${CLOUD_API_URL}${path}`]
    : [`${CLOUD_API_URL}${path}`];
}

/** Fetch with a timeout (default 12s) */
async function fetchWithTimeout(url, options, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/* ─────────────────────────────────────────────────────────────
   1. PHONE SMS OTP (PRIMARY LOGIN)
   ───────────────────────────────────────────────────────────── */

/**
 * Send SMS OTP to 10-digit Indian phone number
 */
export async function sendOtpService(phone) {
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (!cleanPhone || cleanPhone.length !== 10) {
    return { success: false, error: 'Please enter a valid 10-digit mobile number' };
  }

  const endpoints = getEndpoints('/auth/send-otp');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        return { success: true, phone: cleanPhone, devMode: data.devMode };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Failed to send SMS OTP');
    } catch (err) {
      if (err.name === 'AbortError') {
        lastError = 'Request timed out. Please check your connection and try again.';
      } else {
        lastError = err.message;
      }
    }
  }

  return {
    success: false,
    error: lastError || 'Could not connect to server. Please try again.',
  };
}

/**
 * Verify Phone SMS OTP
 */
export async function verifyOtpService({ phone, otp }) {
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  const cleanOtp = String(otp).replace(/\D/g, '').trim();

  if (!cleanPhone || cleanPhone.length !== 10) {
    return { success: false, error: 'Valid 10-digit phone number required' };
  }
  if (!cleanOtp || cleanOtp.length < 4) {
    return { success: false, error: 'Please enter the verification code' };
  }

  const endpoints = getEndpoints('/auth/verify-otp');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, otp: cleanOtp }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        return { success: true, ...data };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Invalid OTP');
    } catch (err) {
      if (err.name === 'AbortError') {
        lastError = 'Request timed out. Please try again.';
      } else {
        lastError = err.message;
      }
    }
  }

  return {
    success: false,
    error: lastError || 'Incorrect or expired OTP. Please try again.',
  };
}

/* ─────────────────────────────────────────────────────────────
   2. EMAIL & PASSWORD LOGIN / SIGNUP
   ───────────────────────────────────────────────────────────── */

/**
 * Login with Email and Password
 */
export async function loginWithPasswordService({ email, password }) {
  const normalizedEmail = String(email).toLowerCase().trim();
  const cleanPassword = String(password || '');

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address' };
  }
  if (!cleanPassword) {
    return { success: false, error: 'Please enter your password' };
  }

  const endpoints = getEndpoints('/auth/login');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password: cleanPassword }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        return { success: true, ...data };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Invalid email or password');
    } catch (err) {
      if (err.name === 'AbortError') {
        lastError = 'Request timed out. Please try again.';
      } else {
        lastError = err.message;
      }
    }
  }

  return {
    success: false,
    error: lastError || 'Could not log in with email and password.',
  };
}

/**
 * Register with Email and Password
 */
export async function registerWithPasswordService({ email, password, name, phone }) {
  const normalizedEmail = String(email).toLowerCase().trim();
  const cleanPassword = String(password || '');
  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : undefined;

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { success: false, error: 'Valid email address is required' };
  }
  if (!cleanPassword || cleanPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }

  const endpoints = getEndpoints('/auth/register');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          password: cleanPassword,
          name: name?.trim() || undefined,
          phone: cleanPhone,
        }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        return { success: true, ...data };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Failed to create account');
    } catch (err) {
      lastError = err.message;
    }
  }

  return {
    success: false,
    error: lastError || 'Could not register account.',
  };
}

/* ─────────────────────────────────────────────────────────────
   3. GOOGLE / GMAIL OAUTH SIGN-IN
   ───────────────────────────────────────────────────────────── */

export async function googleAuthService(payload) {
  const endpoints = getEndpoints('/auth/google');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        return { success: true, ...data };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Google sign-in failed');
    } catch (err) {
      lastError = err.message;
    }
  }

  return {
    success: false,
    error: lastError || 'Google sign-in failed. Please try again.',
  };
}

/* ─────────────────────────────────────────────────────────────
   4. EMAIL OTP LOGIN (FALLBACK)
   ───────────────────────────────────────────────────────────── */

export async function sendEmailOtpService(email) {
  const normalizedEmail = email.toLowerCase().trim();
  const endpoints = getEndpoints('/auth/send-email-otp');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        return { success: true, email: normalizedEmail, devMode: data.devMode };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Failed to send OTP');
    } catch (err) {
      lastError = err.message;
    }
  }

  return {
    success: false,
    error: lastError || 'Could not send email OTP.',
  };
}

export async function verifyEmailOtpService({ email, otp }) {
  const normalizedEmail = email.toLowerCase().trim();
  const cleanedOtp = String(otp).replace(/\D/g, '').trim();
  const endpoints = getEndpoints('/auth/verify-email-otp');
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, otp: cleanedOtp }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        return { success: true, ...data };
      }

      lastError = typeof data.error === 'string' ? data.error : (data.message || 'Invalid OTP');
    } catch (err) {
      lastError = err.message;
    }
  }

  return {
    success: false,
    error: lastError || 'Incorrect or expired email OTP.',
  };
}
