/**
 * Send OTP via MSG91 SMS
 * @param {string} phone - 10-digit Indian phone number
 * @param {string} otp - 6-digit OTP code
 */
export async function sendOtp(phone, otp) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;

  // Always log OTP to server console for testing/development
  console.log(`\n  📱 [SMS OTP] Verification code for +91 ${phone}: ${otp}\n`);

  if (!authKey) {
    console.warn('MSG91 auth key not configured. OTP logged to console.');
    return { success: true, devMode: true };
  }

  let dispatched = false;

  // 1. Primary: Direct MSG91 SendOTP v5 Engine
  if (templateId) {
    try {
      const url = `https://control.msg91.com/api/v5/otp?template_id=${templateId}&mobile=91${phone}&authkey=${authKey}&otp=${otp}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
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
      } else {
        console.warn('MSG91 SendOTP response:', data);
      }
    } catch (err) {
      console.warn('MSG91 SendOTP error:', err.message);
    }
  }

  // 2. Fallback: SMS Widget endpoint
  if (!dispatched && process.env.MSG91_WIDGET_ID) {
    try {
      const widgetRes = await fetch('https://api.msg91.com/api/v5/widget/sendOtp', {
        method: 'POST',
        headers: {
          'authkey': authKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          widgetId: process.env.MSG91_WIDGET_ID,
          identifier: `91${phone}`,
        }),
      });
      const widgetData = await widgetRes.json().catch(() => ({}));
      if (widgetRes.ok && (widgetData.type === 'success' || widgetData.status === 'success')) {
        console.log(`✅ MSG91 SMS Widget OTP dispatched to +91 ${phone}`);
        dispatched = true;
      }
    } catch (err) {
      console.warn('MSG91 Widget error:', err.message);
    }
  }

  const allowBypass = process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_BYPASS === 'true';
  return { success: dispatched || allowBypass, dispatched };
}
