/**
 * Check whether local-only OTP bypass is permitted.
 * Strictly disabled in Render / hosted production domains (`praso.in`, `onrender.com`).
 */
export function isLocalOtpBypassAllowed(req = null) {
  if (process.env.RENDER === 'true' || process.env.RENDER_SERVICE_ID) return false;

  const frontendUrl = (process.env.FRONTEND_URL || '').toLowerCase();
  if (frontendUrl.includes('praso.in')) return false;

  const reqHost = (req?.headers?.host || '').toLowerCase();
  const reqOrigin = (req?.headers?.origin || '').toLowerCase();
  if (
    reqHost.includes('praso.in') ||
    reqHost.includes('onrender.com') ||
    reqOrigin.includes('praso.in') ||
    reqOrigin.includes('onrender.com')
  ) {
    return false;
  }

  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_BYPASS === 'true';
}

/**
 * Send OTP via MSG91 SMS (SendOTP v5 Engine with Widget sendOtp fallback)
 * @param {string} phone - 10-digit Indian phone number
 * @param {string} otp - 6-digit OTP code
 * @param {object} [req] - optional Express request for host context
 */
export async function sendOtp(phone, otp, req = null) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  const widgetId = process.env.MSG91_WIDGET_ID;
  const allowBypass = isLocalOtpBypassAllowed(req);

  if (allowBypass) {
    console.log(`\n  📱 [SMS OTP Local] Code for +91 ${phone}: ${otp}\n`);
  }

  if (!authKey) {
    console.warn('MSG91_AUTH_KEY not configured.');
    return { success: allowBypass, dispatched: false, provider: null, error: 'SMS provider not configured' };
  }

  let dispatched = false;
  let provider = null;
  let reqId = null;
  let lastError = '';

  // 1. Primary: Direct MSG91 SendOTP v5 Engine (uses our generated OTP stored in Redis/DB)
  if (templateId) {
    try {
      const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(templateId)}&mobile=91${phone}&authkey=${encodeURIComponent(authKey)}&otp=${encodeURIComponent(otp)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          OTP: otp,
          otp,
          code: otp,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.type === 'success' || data.status === 'success')) {
        console.log(`✅ MSG91 SMS OTP dispatched to +91 ${phone} (ReqID: ${data.request_id || data.message})`);
        dispatched = true;
        provider = 'msg91-otp';
        reqId = data.request_id || data.message || null;
      } else {
        lastError = data.message || `HTTP ${res.status}`;
        console.warn('MSG91 SendOTP v5 rejected:', JSON.stringify(data));
      }
    } catch (err) {
      lastError = err.message;
      console.warn('MSG91 SendOTP v5 error:', err.message);
    }
  }

  // 2. Fallback: MSG91 Widget sendOtp endpoint (stores reqId for server-side widget/verifyOtp)
  if (!dispatched && widgetId) {
    try {
      const widgetRes = await fetch('https://api.msg91.com/api/v5/widget/sendOtp', {
        method: 'POST',
        headers: {
          authkey: authKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          widgetId,
          identifier: `91${phone}`,
        }),
      });
      const widgetData = await widgetRes.json().catch(() => ({}));
      if (widgetRes.ok && (widgetData.type === 'success' || widgetData.status === 'success')) {
        reqId = widgetData.message || widgetData.request_id || null;
        console.log(`✅ MSG91 SMS Widget OTP dispatched to +91 ${phone} (ReqID: ${reqId})`);
        dispatched = true;
        provider = 'msg91-widget';
      } else {
        lastError = widgetData.message || `Widget HTTP ${widgetRes.status}`;
        console.warn('MSG91 Widget sendOtp rejected:', JSON.stringify(widgetData));
      }
    } catch (err) {
      lastError = err.message;
      console.warn('MSG91 Widget sendOtp error:', err.message);
    }
  }

  return {
    success: dispatched || allowBypass,
    dispatched,
    provider,
    reqId,
    error: lastError || undefined,
  };
}

/**
 * Verify an OTP issued by the MSG91 Widget sendOtp fallback using its reqId.
 */
export async function verifyWidgetOtp(reqId, otp) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const widgetId = process.env.MSG91_WIDGET_ID;
  if (!authKey || !widgetId || !reqId) {
    return { ok: false, error: 'Verification session unavailable. Please request a new OTP.' };
  }

  try {
    const res = await fetch('https://api.msg91.com/api/v5/widget/verifyOtp', {
      method: 'POST',
      headers: {
        authkey: authKey,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        widgetId,
        reqId,
        otp: String(otp).trim(),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && (data.type === 'success' || data.status === 'success')) {
      return { ok: true };
    }
    return { ok: false, error: data.message || 'Incorrect OTP. Please try again.' };
  } catch (err) {
    console.warn('MSG91 Widget verifyOtp error:', err.message);
    return { ok: false, error: 'Could not verify OTP right now. Please try again.' };
  }
}
