import nodemailer from 'nodemailer';

const SMTP_TIMEOUT_MS = 8000;
const RESEND_TIMEOUT_MS = 10000;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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

/** Shared email dispatcher preferring Resend HTTPS API with Gmail SMTP fallback. */
async function dispatchEmail({ to, subject, text, html, logLabel = 'Email' }) {
  const replyToAddress = process.env.SUPPORT_EMAIL || 'support.praso@gmail.com';

  const resendResult = await sendViaResend({
    to,
    subject,
    text,
    html,
    replyTo: replyToAddress,
  });
  if (resendResult.attempted) {
    if (resendResult.success) {
      console.log(`  ✅ ${logLabel} sent via Resend to ${to}`);
      return { success: true, previewUrl: null };
    }
    console.warn(`Resend send failed for ${logLabel}, falling back to SMTP:`, resendResult.error);
  }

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
      console.log(`\n  📧 [DEV] ${logLabel} preview URL: ${previewUrl}\n`);
    } else {
      console.log(`  ✅ ${logLabel} sent via SMTP to ${to}`);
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
      console.error(`${logLabel} send error:`, msg);
    }
    return { success: false, error: msg };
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
  return dispatchEmail({ to, subject, text, html, logLabel: 'OTP email' });
}

/**
 * Send a Praso order confirmation email after COD placement or successful Razorpay payment.
 */
export async function sendOrderConfirmationEmail(to, order) {
  if (!to || !order?.orderNumber) return { success: false, error: 'Missing recipient or order' };

  const siteUrl = (process.env.FRONTEND_URL || 'https://praso.in').replace(/\/+$/, '');
  const trackUrl = `${siteUrl}/track-order?order=${encodeURIComponent(order.orderNumber)}`;
  const items = Array.isArray(order.items) ? order.items : [];
  const addr = order.shippingAddressSnapshot || {};

  const itemsText = items
    .map((i) => `- ${i.productNameSnapshot} (${i.variantNameSnapshot}) x ${i.quantity} = Rs. ${Number(i.total || 0)}`)
    .join('\n');

  const itemsHtml = items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e6f5fa;font-size:13px;color:#003a6c;">
          <strong>${escapeHtml(i.productNameSnapshot)}</strong><br/>
          <span style="font-size:11px;opacity:0.7;">${escapeHtml(i.variantNameSnapshot)} × ${Number(i.quantity)}</span>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #e6f5fa;font-size:13px;font-weight:700;color:#003a6c;white-space:nowrap;">
          ₹${Number(i.total || 0).toLocaleString('en-IN')}
        </td>
      </tr>`
    )
    .join('');

  const totalFmt = Number(order.total || 0).toLocaleString('en-IN');
  const subject = `Order Confirmed #${order.orderNumber} — Praso Fresh Dog Food`;
  const text = `Thank you for your Praso order!\n\nOrder Number: #${order.orderNumber}\nPayment: ${order.paymentMethod} (${order.paymentStatus})\n\nItems:\n${itemsText}\n\nTotal: Rs. ${totalFmt}\n\nTrack your order live: ${trackUrl}\n\n– Praso Team`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;background:#fffdf2;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffdf2;padding:36px 16px;">
    <tr><td align="center">
      <table width="540" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #d9eff5;box-shadow:0 4px 20px rgba(0,58,108,0.08);max-width:540px;width:100%;">
        <tr>
          <td style="background:#0180a1;padding:26px 32px;text-align:center;">
            <p style="margin:0;color:#ffffff;font-size:22px;font-weight:800;">Praso</p>
            <p style="margin:4px 0 0;color:#fef08a;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Order Confirmed</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <p style="margin:0 0 6px;font-size:19px;font-weight:800;color:#003a6c;">Thank you${addr.fullName ? `, ${escapeHtml(addr.fullName)}` : ''}!</p>
            <p style="margin:0 0 18px;font-size:13px;color:#003a6c;opacity:0.75;line-height:1.5;">
              We've received order <strong>#${escapeHtml(order.orderNumber)}</strong> and queued it for fresh small-batch preparation.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
              ${itemsHtml}
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4fafc;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
              <tr>
                <td style="font-size:12px;color:#003a6c;">Subtotal</td>
                <td align="right" style="font-size:12px;color:#003a6c;">₹${Number(order.subtotal || 0).toLocaleString('en-IN')}</td>
              </tr>
              ${Number(order.discountAmount || 0) > 0 ? `<tr><td style="font-size:12px;color:#047857;padding-top:4px;">Discount</td><td align="right" style="font-size:12px;color:#047857;padding-top:4px;">-₹${Number(order.discountAmount).toLocaleString('en-IN')}</td></tr>` : ''}
              <tr>
                <td style="font-size:12px;color:#003a6c;padding-top:4px;">Shipping</td>
                <td align="right" style="font-size:12px;color:#003a6c;padding-top:4px;">${Number(order.shippingAmount || 0) === 0 ? 'FREE' : `₹${Number(order.shippingAmount).toLocaleString('en-IN')}`}</td>
              </tr>
              <tr>
                <td style="font-size:15px;font-weight:800;color:#003a6c;padding-top:8px;border-top:1px solid #d9eff5;">Total (${escapeHtml(order.paymentMethod)})</td>
                <td align="right" style="font-size:15px;font-weight:800;color:#0180a1;padding-top:8px;border-top:1px solid #d9eff5;">₹${totalFmt}</td>
              </tr>
            </table>
            ${addr.addressLine1 ? `<p style="margin:0 0 20px;font-size:12px;color:#003a6c;opacity:0.8;line-height:1.5;"><strong>Delivering to:</strong> ${escapeHtml(addr.fullName || '')}, ${escapeHtml(addr.addressLine1)}${addr.city ? `, ${escapeHtml(addr.city)}` : ''}${addr.state ? `, ${escapeHtml(addr.state)}` : ''} ${escapeHtml(addr.pincode || '')}</p>` : ''}
            <div style="text-align:center;">
              <a href="${trackUrl}" style="display:inline-block;background:#0180a1;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:12px 24px;border-radius:10px;">Track Your Order Live →</a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background:#f4fafc;border-top:1px solid #e6f5fa;padding:14px 32px;text-align:center;">
            <p style="margin:0;font-size:11px;color:#003a6c;opacity:0.65;">© ${new Date().getFullYear()} Praso · Questions? Reply to support.praso@gmail.com</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return dispatchEmail({ to, subject, text, html, logLabel: `Order confirmation (${order.orderNumber})` });
}
