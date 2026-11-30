/**
 * @file server/services/emailService.js
 * @description Email service with SMTP as the primary provider and Resend as fallback.
 * Every delivery attempt is persisted to EmailLog for CRM visibility.
 */

const nodemailer = require('nodemailer');
const { Resend } = require('resend');
const EmailLog = require('../models/EmailLog');

let smtpTransporter = null;
let resendClient = null;

const BRAND_NAME = 'Greencart';
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@grncart.com';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getFromAddress() {
  return process.env.EMAIL_FROM || `${BRAND_NAME} <no-reply@grncart.com>`;
}

function getSmtpTransporter() {
  if (!process.env.SMTP_HOST) {
    throw new Error('SMTP_HOST is not configured');
  }

  if (!smtpTransporter) {
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const auth = process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
      : undefined;

    smtpTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth,
      ...(process.env.SMTP_REQUIRE_TLS === 'true' && { requireTLS: true }),
    });
  }

  return smtpTransporter;
}

function getResendClient() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured');
  }

  if (!resendClient) {
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }

  return resendClient;
}

function getConfiguredProviders() {
  const providers = [];
  if (process.env.SMTP_HOST) providers.push('SMTP');
  if (process.env.RESEND_API_KEY) providers.push('Resend');
  return providers;
}

async function sendViaSmtp({ to, toName, subject, html, text }) {
  const info = await getSmtpTransporter().sendMail({
    from: getFromAddress(),
    to: toName ? { name: toName, address: to } : to,
    subject,
    html,
    text,
  });
  return { messageId: info.messageId || '' };
}

async function sendViaResend({ to, toName, subject, html, text }) {
  const resend = getResendClient();
  const { data, error } = await resend.emails.send({
    from: getFromAddress(),
    to: [toName ? `${toName} <${to}>` : to],
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(error.message || 'Resend delivery failed');
  }

  return { messageId: data?.id || '' };
}

async function sendEmail({
  to,
  toName = '',
  subject,
  html,
  text = '',
  template = 'manual',
  category = 'Other',
  userId = null,
  metadata = {},
  throwOnError = false,
}) {
  const recipient = String(to || '').trim().toLowerCase();
  const providers = getConfiguredProviders();
  let status = 'Skipped';
  let provider = providers[providers.length - 1] || 'None';
  let messageId = '';
  let errorMessage = '';
  const attempts = [];

  if (!recipient || !subject || (!html && !text)) {
    errorMessage = 'Recipient, subject, and email body are required';
  } else if (providers.length === 0) {
    errorMessage = 'No email provider configured. Set SMTP_HOST or RESEND_API_KEY.';
  } else {
    for (const candidate of providers) {
      try {
        const result =
          candidate === 'SMTP'
            ? await sendViaSmtp({ to: recipient, toName, subject, html, text })
            : await sendViaResend({ to: recipient, toName, subject, html, text });

        status = 'Sent';
        provider = candidate;
        messageId = result.messageId;
        errorMessage = '';
        attempts.push({ provider: candidate, ok: true });
        break;
      } catch (error) {
        attempts.push({ provider: candidate, ok: false, error: error.message });
        errorMessage = error.message;
        provider = candidate;
      }
    }

    if (status !== 'Sent') {
      status = 'Failed';
    }
  }

  if (status !== 'Sent') {
    console.warn(`[EMAIL ${status}] ${subject} -> ${recipient || 'missing'}: ${errorMessage}`);
  } else {
    console.log(`[EMAIL SENT] ${subject} -> ${recipient} via ${provider}`);
  }

  let log = null;
  try {
    log = await EmailLog.create({
      userId: userId || null,
      recipientEmail: recipient || String(to || ''),
      recipientName: toName || '',
      subject: subject || 'Untitled email',
      template,
      category,
      status,
      provider,
      messageId,
      error: errorMessage,
      metadata: {
        ...metadata,
        attempts,
      },
    });
  } catch (logError) {
    console.error('[EMAIL LOG] Failed to persist delivery log:', logError.message);
  }

  if (status !== 'Sent' && throwOnError) {
    throw new Error(errorMessage);
  }

  return {
    success: status === 'Sent',
    status,
    provider,
    messageId,
    error: errorMessage,
    logId: log?._id || null,
  };
}

function wrapEmail(title, bodyHtml, footerNote = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#F0FDF4;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F0FDF4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border:1px solid #D1FAE5;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#10B981;padding:24px 28px;color:#FFFFFF;">
              <h1 style="margin:0;font-size:22px;line-height:1.3;">${BRAND_NAME}</h1>
              <p style="margin:6px 0 0;font-size:13px;opacity:.9;">Fresh groceries, delivered with care.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h2 style="margin:0 0 16px;font-size:20px;line-height:1.35;color:#0F172A;">${escapeHtml(title)}</h2>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#ECFDF5;border-top:1px solid #D1FAE5;color:#64748B;font-size:12px;line-height:1.6;">
              ${footerNote ? `<p style="margin:0 0 8px;">${footerNote}</p>` : ''}
              <p style="margin:0;">Need help? Email <a href="mailto:${SUPPORT_EMAIL}" style="color:#059669;">${SUPPORT_EMAIL}</a></p>
              <p style="margin:6px 0 0;">${BRAND_NAME}, Velur, Namakkal, Tamil Nadu, India</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function paragraphHtml(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((part) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">${escapeHtml(part).replace(/\n/g, '<br />')}</p>`)
    .join('');
}

function buttonHtml(label, url) {
  return `<p style="margin:20px 0;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#10B981;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;font-size:14px;">${escapeHtml(label)}</a></p>`;
}

function orderItemsHtml(order) {
  const products = Array.isArray(order?.products) ? order.products : [];
  if (products.length === 0) return '';

  const rows = products
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #E2E8F0;font-size:14px;color:#334155;">${escapeHtml(item.name)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #E2E8F0;font-size:14px;color:#334155;text-align:center;">${item.qty}</td>
        <td style="padding:10px 0;border-bottom:1px solid #E2E8F0;font-size:14px;color:#334155;text-align:right;">₹${Number(item.price || 0).toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;">
    <thead>
      <tr>
        <th align="left" style="padding:8px 0;border-bottom:2px solid #D1FAE5;font-size:12px;text-transform:uppercase;color:#64748B;">Item</th>
        <th align="center" style="padding:8px 0;border-bottom:2px solid #D1FAE5;font-size:12px;text-transform:uppercase;color:#64748B;">Qty</th>
        <th align="right" style="padding:8px 0;border-bottom:2px solid #D1FAE5;font-size:12px;text-transform:uppercase;color:#64748B;">Price</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function orderDetailsHtml(order) {
  if (!order) return '';
  return `${orderItemsHtml(order)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;font-size:14px;color:#334155;">
    <tr><td style="padding:4px 0;">Order ID</td><td align="right" style="padding:4px 0;font-weight:700;">${escapeHtml(order.orderId)}</td></tr>
    <tr><td style="padding:4px 0;">Payment</td><td align="right" style="padding:4px 0;">${escapeHtml(order.paymentMethod || '')} · ${escapeHtml(order.paymentStatus || '')}</td></tr>
    <tr><td style="padding:4px 0;">Total</td><td align="right" style="padding:4px 0;font-weight:700;">₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}</td></tr>
    ${order.estimatedDelivery ? `<tr><td style="padding:4px 0;">Estimated delivery</td><td align="right" style="padding:4px 0;">${new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr>` : ''}
  </table>`;
}

function buildEmailTemplate(template, data = {}) {
  const customerName = data.name || data.customerName || 'there';

  switch (template) {
    case 'password-reset': {
      const title = 'Reset your password';
      const html = wrapEmail(
        title,
        `${paragraphHtml(`Hello ${customerName},`)}
        ${paragraphHtml('We received a request to reset your Greencart password. This link expires in 15 minutes.')}
        ${buttonHtml('Reset Password', data.resetURL)}
        ${paragraphHtml('If you did not request this, you can safely ignore this email.')}`,
        'For your security, never share this link with anyone.'
      );
      return {
        subject: 'Reset Your Greencart Password',
        html,
        text: `Reset your Greencart password: ${data.resetURL}\nThis link expires in 15 minutes.`,
      };
    }

    case 'welcome': {
      const title = `Welcome to Greencart, ${customerName}!`;
      return {
        subject: 'Welcome to Greencart',
        html: wrapEmail(
          title,
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml('Your Greencart account is ready. Browse fresh groceries, track orders, and enjoy doorstep delivery.')}
          ${buttonHtml('Start Shopping', data.shopURL || process.env.CLIENT_URL || 'http://localhost:5173')}`,
          'You are receiving this because you created a Greencart account.'
        ),
        text: `Welcome to Greencart, ${customerName}! Your account is ready.`,
      };
    }

    case 'order-confirmation': {
      const order = data.order || {};
      return {
        subject: `Order ${order.orderId || ''} confirmed`,
        html: wrapEmail(
          'Your order is confirmed',
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(`Thank you for shopping with Greencart. We have received order ${order.orderId || ''}.`)}
          ${orderDetailsHtml(order)}`,
          'We will email you again when your order status changes.'
        ),
        text: `Order ${order.orderId || ''} confirmed. Total: ₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}.`,
      };
    }

    case 'payment-confirmation': {
      const order = data.order || {};
      return {
        subject: `Payment received for ${order.orderId || 'your order'}`,
        html: wrapEmail(
          'Payment received',
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(`We have received your payment for order ${order.orderId || ''}.`)}
          ${orderDetailsHtml(order)}`,
          'Thank you for shopping with Greencart.'
        ),
        text: `Payment received for order ${order.orderId || ''}.`,
      };
    }

    case 'order-status': {
      const order = data.order || {};
      const status = data.status || order.status || 'updated';
      return {
        subject: `Order ${order.orderId || ''} is now ${status}`,
        html: wrapEmail(
          `Order ${status}`,
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(`Your order ${order.orderId || ''} status has changed to ${status}.`)}
          ${data.note ? paragraphHtml(data.note) : ''}
          ${orderDetailsHtml(order)}`,
          'You can view the latest status from your Greencart account.'
        ),
        text: `Order ${order.orderId || ''} status: ${status}.`,
      };
    }

    case 'complaint-acknowledgement': {
      const complaint = data.complaint || {};
      return {
        subject: `We received your complaint ${complaint.complaintId || ''}`,
        html: wrapEmail(
          'Complaint received',
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(`We have logged your complaint ${complaint.complaintId || ''} under ${complaint.category || 'General'}. Our team will review it shortly.`)}
          ${paragraphHtml(`Subject: ${complaint.subject || ''}`)}`,
          'Please reply to this email if you need to add more details.'
        ),
        text: `Complaint ${complaint.complaintId || ''} received. We will review it shortly.`,
      };
    }

    case 'complaint-status': {
      const complaint = data.complaint || {};
      const status = data.status || complaint.status || 'updated';
      return {
        subject: `Complaint ${complaint.complaintId || ''} is now ${status}`,
        html: wrapEmail(
          `Complaint ${status}`,
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(`Your complaint ${complaint.complaintId || ''} has been updated to ${status}.`)}
          ${data.note ? paragraphHtml(data.note) : ''}`,
          'Thank you for your patience.'
        ),
        text: `Complaint ${complaint.complaintId || ''} status: ${status}.`,
      };
    }

    case 'birthday': {
      const title = `Happy Birthday, ${customerName}!`;
      return {
        subject: `Happy Birthday from Greencart, ${customerName}!`,
        html: wrapEmail(
          title,
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml('Everyone at Greencart wishes you a wonderful birthday and a year full of good health and happiness.')}
          ${buttonHtml('Shop Today', data.shopURL || process.env.CLIENT_URL || 'http://localhost:5173')}`,
          'You are receiving this birthday wish because you shared your birthday with Greencart.'
        ),
        text: `Happy Birthday, ${customerName}! From all of us at Greencart.`,
      };
    }

    case 'promotional': {
      const title = data.subject || 'A fresh offer from Greencart';
      return {
        subject: title,
        html: wrapEmail(
          title,
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(data.message || '')}
          ${buttonHtml('Shop Now', data.shopURL || process.env.CLIENT_URL || 'http://localhost:5173')}`,
          data.footerNote || 'You are receiving this because you opted in to Greencart updates.'
        ),
        text: `${title}\n\n${data.message || ''}`,
      };
    }

    case 'manual':
    default: {
      const title = data.subject || 'A message from Greencart';
      return {
        subject: title,
        html: wrapEmail(
          title,
          `${paragraphHtml(`Hi ${customerName},`)}
          ${paragraphHtml(data.message || '')}`,
          data.footerNote || ''
        ),
        text: `${title}\n\n${data.message || ''}`,
      };
    }
  }
}

async function sendTemplateEmail({
  to,
  toName = '',
  template,
  data = {},
  category = 'Other',
  userId = null,
  metadata = {},
  throwOnError = false,
}) {
  const content = buildEmailTemplate(template, data);
  return sendEmail({
    to,
    toName,
    subject: content.subject,
    html: content.html,
    text: content.text,
    template,
    category,
    userId,
    metadata,
    throwOnError,
  });
}

async function sendPasswordResetEmail(toEmail, resetURL) {
  return sendTemplateEmail({
    to: toEmail,
    template: 'password-reset',
    data: { resetURL },
    category: 'Password Reset',
    throwOnError: true,
  });
}

async function sendWelcomeEmail(user) {
  return sendTemplateEmail({
    to: user.email,
    toName: user.name,
    template: 'welcome',
    data: { name: user.name },
    category: 'Welcome',
    userId: user._id,
  });
}

async function sendOrderConfirmationEmail(user, order) {
  return sendTemplateEmail({
    to: user.email,
    toName: user.name,
    template: 'order-confirmation',
    data: { name: user.name, order },
    category: 'Order Confirmation',
    userId: user._id,
    metadata: { orderId: order._id, orderNumber: order.orderId },
  });
}

async function sendPaymentConfirmationEmail(user, order) {
  return sendTemplateEmail({
    to: user.email,
    toName: user.name,
    template: 'payment-confirmation',
    data: { name: user.name, order },
    category: 'Payment Confirmation',
    userId: user._id,
    metadata: { orderId: order._id, orderNumber: order.orderId },
  });
}

async function sendOrderStatusEmail(user, order, status, note = '') {
  return sendTemplateEmail({
    to: user.email,
    toName: user.name,
    template: 'order-status',
    data: { name: user.name, order, status, note },
    category: 'Order Status',
    userId: user._id,
    metadata: { orderId: order._id, orderNumber: order.orderId, status },
  });
}

async function sendComplaintAcknowledgementEmail(complaint) {
  return sendTemplateEmail({
    to: complaint.email,
    toName: complaint.name,
    template: 'complaint-acknowledgement',
    data: { name: complaint.name, complaint },
    category: 'Complaint',
    userId: complaint.userId || null,
    metadata: { complaintId: complaint._id, complaintNumber: complaint.complaintId },
  });
}

async function sendComplaintStatusEmail(complaint, status, note = '') {
  return sendTemplateEmail({
    to: complaint.email,
    toName: complaint.name,
    template: 'complaint-status',
    data: { name: complaint.name, complaint, status, note },
    category: 'Complaint',
    userId: complaint.userId || null,
    metadata: { complaintId: complaint._id, complaintNumber: complaint.complaintId, status },
  });
}

async function sendBirthdayEmail(user) {
  return sendTemplateEmail({
    to: user.email,
    toName: user.name,
    template: 'birthday',
    data: { name: user.name },
    category: 'Birthday',
    userId: user._id,
  });
}

async function sendPromotionalEmail(user, subject, message) {
  return sendTemplateEmail({
    to: user.email,
    toName: user.name,
    template: 'promotional',
    data: { name: user.name, subject, message },
    category: 'Promotional',
    userId: user._id,
    metadata: { campaignSubject: subject },
  });
}

async function sendManualEmail({ to, toName, userId, subject, message }) {
  return sendTemplateEmail({
    to,
    toName,
    template: 'manual',
    data: { name: toName, subject, message },
    category: 'Manual',
    userId,
  });
}

module.exports = {
  sendEmail,
  sendTemplateEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendOrderConfirmationEmail,
  sendPaymentConfirmationEmail,
  sendOrderStatusEmail,
  sendComplaintAcknowledgementEmail,
  sendComplaintStatusEmail,
  sendBirthdayEmail,
  sendPromotionalEmail,
  sendManualEmail,
};
