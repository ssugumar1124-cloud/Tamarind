import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';

export interface NotificationOrderItem {
  product_name: string;
  variant_label: string;
  quantity: number;
  line_total_inr: number;
}

export interface NotificationOrderPayload {
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  total_inr: number;
  order_status: string;
  payment_status: string;
  shipping_address?: {
    line1?: string;
    area?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    _tracking?: {
      courier?: string;
      tracking_number?: string;
      tracking_url?: string;
    };
  };
  items?: NotificationOrderItem[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function buildTrackUrl(orderNumber: string): string {
  const base = env.STORE_URL.replace(/\/+$/, '');
  return `${base}/track-order?order=${encodeURIComponent(orderNumber)}`;
}

function formatItemsText(items?: NotificationOrderItem[]): string {
  if (!items || items.length === 0) return 'Sindhuja Fin Seedless Tamarind';
  return items
    .map((i) => `• ${i.quantity}x ${i.product_name} (${i.variant_label}) - ₹${i.line_total_inr}`)
    .join('\n');
}

let cachedTransporter: Transporter | null = null;

function getSmtpTransporter(): Transporter | null {
  if (!env.SMTP_USER || !env.SMTP_PASS) return null;
  if (!cachedTransporter) {
    const port = env.SMTP_PORT || 465;
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!to) return false;

  // 1. Direct SMTP from your own Gmail / Business Email (no third-party API key needed)
  const transporter = getSmtpTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: env.NOTIFY_FROM_EMAIL || `${env.BRAND_NAME} <${env.SMTP_USER}>`,
        to,
        subject,
        html,
      });
      return true;
    } catch (err) {
      console.warn('[Notify:SMTP] Error sending email:', err);
      // Fall through to Resend API if configured
    }
  }

  // 2. Fallback to Resend API if configured
  if (!env.RESEND_API_KEY) return false;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.NOTIFY_FROM_EMAIL || `${env.BRAND_NAME} <onboarding@resend.dev>`,
        to: [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[Notify:Email] Resend failed (${res.status}):`, errText);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Notify:Email] Error sending email:', err);
    return false;
  }
}

async function sendWhatsAppCloudMessage(toPhone: string, bodyText: string): Promise<boolean> {
  if (!env.WHATSAPP_CLOUD_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) return false;
  const normalized = normalizeWhatsAppPhone(toPhone);
  if (normalized.length < 10) return false;

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_CLOUD_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: normalized,
          type: 'text',
          text: { preview_url: false, body: bodyText },
        }),
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[Notify:WhatsApp] Cloud API failed (${res.status}):`, errText);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Notify:WhatsApp] Error sending WhatsApp message:', err);
    return false;
  }
}

async function sendWhatsAppWebhook(
  event: string,
  order: NotificationOrderPayload,
  messageText: string,
): Promise<boolean> {
  if (!env.WHATSAPP_WEBHOOK_URL) return false;

  try {
    const res = await fetch(env.WHATSAPP_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        brand: env.BRAND_NAME,
        order_number: order.order_number,
        customer_name: order.customer_name,
        customer_email: order.customer_email,
        customer_phone: normalizeWhatsAppPhone(order.customer_phone),
        owner_whatsapp: normalizeWhatsAppPhone(env.WHATSAPP_BUSINESS_NUMBER),
        total_inr: order.total_inr,
        order_status: order.order_status,
        payment_status: order.payment_status,
        items: order.items ?? [],
        shipping_address: order.shipping_address ?? {},
        track_url: buildTrackUrl(order.order_number),
        message: messageText,
      }),
    });
    if (!res.ok) {
      console.warn(`[Notify:Webhook] Failed (${res.status})`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Notify:Webhook] Error:', err);
    return false;
  }
}

export async function notifyOrderConfirmed(order: NotificationOrderPayload): Promise<{
  email_customer: boolean;
  email_owner: boolean;
  whatsapp_owner: boolean;
  whatsapp_customer: boolean;
  webhook: boolean;
}> {
  const trackUrl = buildTrackUrl(order.order_number);
  const itemsText = formatItemsText(order.items);
  const addr = order.shipping_address;
  const addressLine = [addr?.line1, addr?.area, addr?.city, addr?.state, addr?.postalCode]
    .filter(Boolean)
    .join(', ');

  const customerHtml = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FAF6F0;color:#3B1F16;border-radius:16px;border:1px solid #EFE6D8">
      <h2 style="margin:0 0 8px;color:#3B1F16;">Order Confirmed — ${escapeHtml(order.order_number)}</h2>
      <p style="margin:0 0 16px;font-size:14px;">Vanakkam ${escapeHtml(order.customer_name)}, thank you for ordering from <strong>${escapeHtml(env.BRAND_NAME)}</strong>!</p>
      <div style="background:#FFFFFF;padding:16px;border-radius:12px;border:1px solid #EFE6D8;margin-bottom:16px">
        <p style="margin:0 0 6px;font-size:13px;"><strong>Order Status:</strong> Confirmed &amp; Paid (₹${order.total_inr})</p>
        <p style="margin:0 0 6px;font-size:13px;"><strong>Delivery Status:</strong> Preparing for Dispatch (Dindigul Hub)</p>
        <p style="margin:0;font-size:13px;"><strong>Delivery Address:</strong> ${escapeHtml(addressLine || 'Provided at checkout')}</p>
      </div>
      <div style="background:#FFFFFF;padding:16px;border-radius:12px;border:1px solid #EFE6D8;margin-bottom:16px">
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;">Items Ordered:</p>
        <pre style="margin:0;font-family:inherit;font-size:13px;white-space:pre-wrap">${escapeHtml(itemsText)}</pre>
      </div>
      <p style="margin:0 0 16px;">
        <a href="${trackUrl}" style="display:inline-block;background:#3B1F16;color:#FAF6F0;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:13px;">Track Order &amp; Delivery Status</a>
      </p>
      <p style="margin:0;font-size:11px;color:#5C382C;">${escapeHtml(env.BRAND_NAME)} • Dindigul, Tamil Nadu • FSSAI Lic. No: 22426050000330</p>
    </div>
  `;

  const ownerHtml = `
    <div style="font-family:system-ui,sans-serif;max-width:560px;padding:20px;background:#fff;border:1px solid #ddd;border-radius:12px">
      <h2 style="margin:0 0 10px;">New Paid Order: ${escapeHtml(order.order_number)} (₹${order.total_inr})</h2>
      <p><strong>Customer:</strong> ${escapeHtml(order.customer_name)} (${escapeHtml(order.customer_phone)} / ${escapeHtml(order.customer_email)})</p>
      <p><strong>Address:</strong> ${escapeHtml(addressLine)}</p>
      <pre style="background:#FAF6F0;padding:12px;border-radius:8px;white-space:pre-wrap">${escapeHtml(itemsText)}</pre>
      <p><a href="${trackUrl}">View Order Tracking</a></p>
    </div>
  `;

  const ownerWhatsAppText =
    `🛒 *New Paid Order — ${env.BRAND_NAME}*\n` +
    `Order ID: *${order.order_number}*\n` +
    `Amount: *₹${order.total_inr}* (Paid)\n` +
    `Customer: ${order.customer_name}\n` +
    `Phone: ${order.customer_phone}\n` +
    `Address: ${addressLine || '-'}\n\n` +
    `Items:\n${itemsText}`;

  const customerWhatsAppText =
    `Vanakkam ${order.customer_name}! 🙏\n` +
    `Your *${env.BRAND_NAME}* order *${order.order_number}* (₹${order.total_inr}) is *Confirmed*.\n` +
    `📦 Delivery Status: Preparing for Dispatch (Dindigul)\n` +
    `Track live status: ${trackUrl}`;

  const ownerEmail = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER;
  const [emailCustomer, emailOwner, whatsappOwner, whatsappCustomer, webhook] = await Promise.all([
    sendEmail(
      order.customer_email,
      `Order Confirmed (${order.order_number}) — ${env.BRAND_NAME}`,
      customerHtml,
    ),
    ownerEmail
      ? sendEmail(
          ownerEmail,
          `New Order ${order.order_number} (₹${order.total_inr}) — ${order.customer_name}`,
          ownerHtml,
        )
      : Promise.resolve(false),
    sendWhatsAppCloudMessage(env.WHATSAPP_BUSINESS_NUMBER, ownerWhatsAppText),
    sendWhatsAppCloudMessage(order.customer_phone, customerWhatsAppText),
    sendWhatsAppWebhook('order.confirmed', order, ownerWhatsAppText),
  ]);

  return {
    email_customer: emailCustomer,
    email_owner: emailOwner,
    whatsapp_owner: whatsappOwner,
    whatsapp_customer: whatsappCustomer,
    webhook,
  };
}

export async function notifyOrderStatusUpdated(order: NotificationOrderPayload): Promise<void> {
  const trackUrl = buildTrackUrl(order.order_number);
  const tracking = order.shipping_address?._tracking;
  const trackingLine = tracking?.tracking_number
    ? `Courier: ${tracking.courier || 'Courier Partner'} • Tracking ID: ${tracking.tracking_number}`
    : '';

  const statusUpper = order.order_status.toUpperCase();
  const customerWhatsAppText =
    `📦 *${env.BRAND_NAME} Order Update*\n` +
    `Order *${order.order_number}* status is now: *${statusUpper}*\n` +
    (trackingLine ? `${trackingLine}\n` : '') +
    `Track live: ${trackUrl}`;

  const customerHtml = `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FAF6F0;color:#3B1F16;border-radius:16px;border:1px solid #EFE6D8">
      <h2 style="margin:0 0 8px;">Order Update — ${escapeHtml(order.order_number)}</h2>
      <p style="font-size:14px;">Hi ${escapeHtml(order.customer_name)}, your order status is now <strong>${escapeHtml(statusUpper)}</strong>.</p>
      ${trackingLine ? `<p style="font-size:13px;background:#fff;padding:12px;border-radius:10px;border:1px solid #EFE6D8;">${escapeHtml(trackingLine)}</p>` : ''}
      <p style="margin-top:16px;"><a href="${trackUrl}" style="display:inline-block;background:#3B1F16;color:#FAF6F0;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:13px;">Track Live Delivery Status</a></p>
    </div>
  `;

  await Promise.all([
    sendEmail(
      order.customer_email,
      `Order ${order.order_number} is ${statusUpper} — ${env.BRAND_NAME}`,
      customerHtml,
    ),
    sendWhatsAppCloudMessage(order.customer_phone, customerWhatsAppText),
    sendWhatsAppWebhook(`order.${order.order_status}`, order, customerWhatsAppText),
  ]);
}

/**
 * Send a diagnostic test email to the configured owner/SMTP address and return exact outcome.
 */
export async function sendTestEmail(): Promise<{
  sent: boolean;
  to: string;
  provider: 'smtp' | 'resend' | 'none';
  error?: string;
}> {
  const to = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER;
  if (!to) {
    return { sent: false, to: '', provider: 'none', error: 'NOTIFY_OWNER_EMAIL and SMTP_USER are empty' };
  }

  const subject = `Test Email — ${env.BRAND_NAME}`;
  const html = `<p>This is a live email test from <strong>${escapeHtml(env.BRAND_NAME)}</strong> (${escapeHtml(env.STORE_URL)}).</p>`;

  const transporter = getSmtpTransporter();
  let smtpError: string | undefined;
  if (transporter) {
    try {
      await transporter.sendMail({
        from: env.NOTIFY_FROM_EMAIL || `${env.BRAND_NAME} <${env.SMTP_USER}>`,
        to,
        subject,
        html,
      });
      return { sent: true, to, provider: 'smtp' };
    } catch (err) {
      smtpError = err instanceof Error ? err.message : String(err);
    }
  }

  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.NOTIFY_FROM_EMAIL || `${env.BRAND_NAME} <onboarding@resend.dev>`,
          to: [to],
          subject,
          html,
        }),
      });
      if (res.ok) return { sent: true, to, provider: 'resend' };
      const errText = await res.text();
      return { sent: false, to, provider: 'resend', error: `Resend ${res.status}: ${errText}` };
    } catch (err) {
      return { sent: false, to, provider: 'resend', error: err instanceof Error ? err.message : String(err) };
    }
  }

  return {
    sent: false,
    to,
    provider: transporter ? 'smtp' : 'none',
    error: smtpError || 'No SMTP_USER/SMTP_PASS or RESEND_API_KEY configured',
  };
}
