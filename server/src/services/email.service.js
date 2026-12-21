import nodemailer from 'nodemailer';
import { env, features } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!features.email) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

export function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString('en-US')}`;
}

/** Sends an email when SMTP is configured; otherwise logs it to the console. Never throws. */
export async function sendEmail({ to, subject, html, text }) {
  const t = getTransporter();
  if (!t) {
    const preview = (text || String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 700);
    console.log(`\n📧 [Email — dev fallback, SMTP not configured]\n   To: ${to}\n   Subject: ${subject}\n   ${preview}\n`);
    return { delivered: false, preview: true };
  }
  try {
    await t.sendMail({ from: env.smtp.from, to, subject, html, text });
    return { delivered: true };
  } catch (error) {
    console.error(`Email delivery failed (${subject}):`, error.message);
    return { delivered: false, error: error.message };
  }
}

function layout(title, body) {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#FFF9F0;font-family:Arial,Helvetica,sans-serif;color:#171717;">
  <div style="max-width:600px;margin:0 auto;padding:24px 12px;">
    <div style="background:#171717;padding:22px 28px;text-align:center;border-radius:12px 12px 0 0;">
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;letter-spacing:6px;color:#FFFFFF;">GLAM<span style="color:#C9A34E;">O</span>RE</div>
      <div style="font-size:11px;letter-spacing:2px;color:#C9A34E;margin-top:6px;">YOUR STYLE. YOUR BEAUTY. YOUR CONFIDENCE.</div>
    </div>
    <div style="background:#FFFFFF;padding:28px;border:1px solid #E9E0D2;border-top:none;border-radius:0 0 12px 12px;">
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:22px;margin:0 0 16px;color:#171717;">${title}</h1>
      ${body}
    </div>
    <p style="text-align:center;font-size:12px;color:#7A7065;margin-top:18px;">© ${new Date().getFullYear()} GLAMORE. All rights reserved.</p>
  </div>
</body></html>`;
}

const p = 'margin:0 0 12px;font-size:15px;line-height:1.6;color:#3a3530;';
const btn = 'display:inline-block;background:#171717;color:#FFFFFF;text-decoration:none;padding:13px 26px;border-radius:999px;font-size:14px;font-weight:bold;letter-spacing:0.5px;';

export function welcomeEmail(user) {
  return {
    subject: 'Welcome to GLAMORE ✨',
    html: layout(
      `Welcome, ${user.name.split(' ')[0]}!`,
      `<p style="${p}">Thank you for joining GLAMORE — your destination for fashion, beauty and everything in between.</p>
       <p style="${p}">Explore new arrivals, timeless jewellery, statement shoes, luxury bags and beauty essentials curated just for you.</p>
       <p style="margin:24px 0 8px;"><a href="${env.clientUrl}/shop" style="${btn}">START SHOPPING</a></p>`
    ),
  };
}

export function passwordResetEmail(user, resetUrl) {
  return {
    subject: 'Reset your GLAMORE password',
    html: layout(
      'Password reset request',
      `<p style="${p}">Hi ${user.name.split(' ')[0]},</p>
       <p style="${p}">We received a request to reset your password. Click the button below to choose a new one. This link expires in 30 minutes.</p>
       <p style="margin:24px 0 8px;"><a href="${resetUrl}" style="${btn}">RESET PASSWORD</a></p>
       <p style="font-size:13px;color:#7A7065;line-height:1.6;">If the button doesn't work, copy and paste this link into your browser:<br/><span style="word-break:break-all;">${resetUrl}</span></p>
       <p style="font-size:13px;color:#7A7065;">If you didn't request this, you can safely ignore this email.</p>`
    ),
    text: `Reset your GLAMORE password using this link (valid for 30 minutes): ${resetUrl}`,
  };
}

function itemsTable(order) {
  const rows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #F1EAE0;font-size:14px;">${item.name}${item.variantLabel && item.variantLabel !== 'Default' ? ` <span style="color:#7A7065;">(${item.variantLabel})</span>` : ''} × ${item.quantity}</td>
        <td style="padding:10px 0;border-bottom:1px solid #F1EAE0;font-size:14px;text-align:right;white-space:nowrap;">${formatNaira(item.unitPrice * item.quantity)}</td>
      </tr>`
    )
    .join('');
  return `<table style="width:100%;border-collapse:collapse;margin:14px 0;">
      ${rows}
      <tr><td style="padding:10px 0 4px;font-size:14px;color:#7A7065;">Subtotal</td><td style="padding:10px 0 4px;font-size:14px;text-align:right;">${formatNaira(order.itemsTotal)}</td></tr>
      ${order.discount > 0 ? `<tr><td style="padding:4px 0;font-size:14px;color:#7A7065;">Discount ${order.coupon?.code ? `(${order.coupon.code})` : ''}</td><td style="padding:4px 0;font-size:14px;text-align:right;">−${formatNaira(order.discount)}</td></tr>` : ''}
      <tr><td style="padding:4px 0;font-size:14px;color:#7A7065;">Shipping</td><td style="padding:4px 0;font-size:14px;text-align:right;">${order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)}</td></tr>
      <tr><td style="padding:10px 0 0;font-size:16px;font-weight:bold;">Total</td><td style="padding:10px 0 0;font-size:16px;font-weight:bold;text-align:right;">${formatNaira(order.total)}</td></tr>
    </table>`;
}

export function orderConfirmationEmail(order) {
  const address = order.shippingAddress;
  return {
    subject: `Order ${order.orderNumber} confirmed — GLAMORE`,
    html: layout(
      'Thank you for your order!',
      `<p style="${p}">Hi ${address.fullName.split(' ')[0]}, your payment was successful and your order is now being prepared.</p>
       <p style="${p}"><strong>Order number:</strong> ${order.orderNumber}</p>
       ${itemsTable(order)}
       <p style="${p}"><strong>Delivering to:</strong><br/>${address.fullName}<br/>${address.line1}${address.line2 ? `, ${address.line2}` : ''}<br/>${address.city}, ${address.state}<br/>${address.country}</p>
       <p style="margin:24px 0 8px;"><a href="${env.clientUrl}/account/orders/${order._id}" style="${btn}">TRACK YOUR ORDER</a></p>`
    ),
    text: `Order ${order.orderNumber} confirmed. Total: ${formatNaira(order.total)}. Track it at ${env.clientUrl}/account/orders/${order._id}`,
  };
}

const STATUS_MESSAGES = {
  processing: 'Your payment has been confirmed and your order is being prepared.',
  shipped: 'Great news — your order is on its way!',
  delivered: 'Your order has been delivered. We hope you love it!',
  cancelled: 'Your order has been cancelled.',
};

export function orderStatusEmail(order, status) {
  const tracking = order.tracking?.number
    ? `<p style="${p}"><strong>Tracking:</strong> ${order.tracking.carrier ? `${order.tracking.carrier} — ` : ''}${order.tracking.number}</p>`
    : '';
  return {
    subject: `Order ${order.orderNumber}: ${status.replace('_', ' ')} — GLAMORE`,
    html: layout(
      `Your order is ${status}`,
      `<p style="${p}">Hi ${order.shippingAddress.fullName.split(' ')[0]},</p>
       <p style="${p}">${STATUS_MESSAGES[status] || 'Your order status has been updated.'}</p>
       <p style="${p}"><strong>Order number:</strong> ${order.orderNumber}</p>
       ${tracking}
       <p style="margin:24px 0 8px;"><a href="${env.clientUrl}/account/orders/${order._id}" style="${btn}">VIEW ORDER</a></p>`
    ),
    text: `Order ${order.orderNumber} is now ${status}. View details at ${env.clientUrl}/account/orders/${order._id}`,
  };
}
