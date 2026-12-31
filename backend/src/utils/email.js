import nodemailer from 'nodemailer';

const SMTP_TIMEOUT_MS = 8000;
const RESEND_TIMEOUT_MS = 10000;

function buildOtpEmailContent(otp, purpose = 'login') {
  const isReset = purpose === 'reset';
  const subject = isReset
    ? `${otp} — Reset your Praso password`
    : `${otp} — Your Praso login code`;
  const heading = isReset ? 'Reset your password' : 'Your login code';
  const description = isReset
    ? 'Use this code to reset your Praso account password. It expires in <strong>10 minutes</strong>.'
    : 'Use this code to sign in to Praso. It expires in <strong>10 minutes</strong>.';

  const text = `Your Praso ${isReset ? 'password reset' : 'verification'} code is: ${otp}\n\nValid for 10 minutes. Do not share it with anyone.\n\n– Praso Team`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;background:#f4fafc;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4fafc;padding:40px 16px;">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,58,108,0.08);max-width:480px;width:100%;">
        <!-- Header -->
        <tr>
          <td style="background:#15aec0;padding:28px 40px;text-align:center;">
            <p style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.3px;">Praso</p>
            <p style="margin:4px 0 0;color:#ffffff;opacity:0.9;font-size:12px;">Goodness in every bowl</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:36px 40px 28px;">
            <p style="margin:0 0 8px;font-size:18px;font-weight:700;color:#003a6c;">${heading}</p>
            <p style="margin:0 0 24px;font-size:14px;color:#003a6c;opacity:0.75;line-height:1.6;">
              ${description}
            </p>
            <!-- OTP Box -->
            <div style="background:#f4fafc;border:2px solid #0180a1;border-radius:10px;padding:20px;text-align:center;margin-bottom:24px;">
              <p style="margin:0 0 2px;font-size:11px;font-weight:700;color:#0180a1;letter-spacing:0.08em;text-transform:uppercase;">Verification Code</p>
              <p style="margin:0;font-size:42px;font-weight:800;color:#003a6c;letter-spacing:0.2em;font-family:'Courier New',monospace;">${otp}</p>
            </div>
            <p style="margin:0;font-size:12px;color:#003a6c;opacity:0.6;line-height:1.6;">
              Never share this code. Praso will never ask for it via call or message.
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#f4fafc;border-top:1px solid #e6f5fa;padding:16px 40px;text-align:center;">
            <p style="margin:0;font-size:11px;color:#003a6c;opacity:0.65;">© ${new Date().getFullYear()} Praso · <a href="https://praso.in" style="color:#0180a1;text-decoration:none;">praso.in</a></p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

/** Send via Resend HTTPS API (port 443 — bypasses Render/cloud outbound SMTP port blocks). */
async function sendViaResend({ to, subject, text, html, replyTo }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { attempted: false };

  const fromEmail = process.env.EMAIL_FROM || 'Praso <noreply@praso.in>';
  const from = fromEmail.includes('<') ? fromEmail : `Praso <${fromEmail}>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: replyTo,
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        attempted: true,
        success: false,
        error: data?.message || data?.error || `Resend failed (${res.status})`,
      };
    }
    return { attempted: true, success: true, previewUrl: null };
  } catch (err) {
    return { attempted: true, success: false, error: err.message };
  }
}

/** Create Nodemailer transporter with explicit fast timeouts so cloud firewalls fail fast instead of hanging 2 minutes. */
async function getSmtpTransporter() {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (gmailUser && gmailPass) {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPass },
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
    });
  }

  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  // Dev fallback: Ethereal fake SMTP
  try {
    const testAccount = await nodemailer.createTestAccount();
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
    });
  } catch {
    return null;
  }
}

/**
 * Send an OTP email to the given address.
 * @param {string} to  - recipient email
 * @param {string} otp - 6-digit OTP code
 * @param {'login'|'reset'} [purpose='login'] - OTP purpose
 * @returns {Promise<{ success: boolean, error?: string, previewUrl?: string | null }>}
 */
export async function sendOtpEmail(to, otp, purpose = 'login') {
  const { subject, text, html } = buildOtpEmailContent(otp, purpose);
  const replyToAddress = process.env.SUPPORT_EMAIL || 'support.praso@gmail.com';

  // 1. Prefer HTTPS email API (Resend) when configured — never blocked by Render SMTP restrictions
  const resendResult = await sendViaResend({
    to,
    subject,
    text,
    html,
    replyTo: replyToAddress,
  });
  if (resendResult.attempted) {
    if (resendResult.success) {
      console.log(`  ✅ OTP email sent via Resend to ${to}`);
      return { success: true, previewUrl: null };
    }
    console.warn('Resend send failed, falling back to SMTP:', resendResult.error);
  }

  // 2. Fallback to Gmail SMTP (or Ethereal in non-production)
  const transporter = await getSmtpTransporter();
  if (!transporter) {
    return {
      success: false,
      error:
        'Email service is not configured. Add RESEND_API_KEY (recommended for production) or GMAIL_USER and GMAIL_APP_PASSWORD.',
    };
  }

  try {
    const fromAddress = process.env.GMAIL_USER || process.env.EMAIL_FROM || 'support.praso@gmail.com';

    const info = await transporter.sendMail({
      from: `"Praso" <${fromAddress}>`,
      replyTo: replyToAddress,
      to,
      subject,
      text,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`\n  📧 [DEV] Email preview URL: ${previewUrl}\n`);
    } else {
      console.log(`  ✅ OTP email sent via SMTP to ${to}`);
    }

    return { success: true, previewUrl: previewUrl || null };
  } catch (err) {
    const msg = String(err?.message || err || 'Email send failed');
    const isTimeout = /timeout|ETIMEDOUT|ECONNREFUSED|ENETUNREACH/i.test(msg);
    if (isTimeout) {
      console.error(
        `Email SMTP network failure (${msg}). Cloud hosts like Render Free Tier block outbound SMTP ports 465/587 — set RESEND_API_KEY to send via HTTPS.`
      );
    } else {
      console.error('Email send error:', msg);
    }
    return { success: false, error: msg };
  }
}
