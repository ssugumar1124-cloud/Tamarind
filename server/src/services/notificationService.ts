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
    line2?: string;
    area?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    postalCode?: string;
    alternate_phone?: string;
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

function resolveStoreUrl(): string {
  const configured = (env.STORE_URL || '').trim().replace(/\/+$/, '');
  if (
    env.NODE_ENV === 'production' &&
    (!configured || configured.includes('localhost') || configured.includes('127.0.0.1'))
  ) {
    return 'https://tamarind-client.vercel.app';
  }
  return configured || 'https://tamarind-client.vercel.app';
}

function buildTrackUrl(orderNumber: string): string {
  return `${resolveStoreUrl()}/track-order?order=${encodeURIComponent(orderNumber)}`;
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

interface EmailDeliveryResult {
  sent: boolean;
  provider: 'brevo' | 'apps_script' | 'smtp' | 'resend' | 'none';
  error?: string;
  attempts?: Array<{ provider: string; error: string }>;
}

function extractEmailAddress(raw: string): string {
  const trimmed = raw.trim();
  const angleMatch = trimmed.match(/<([^>]+)>/);
  return (angleMatch ? angleMatch[1] : trimmed).trim();
}

async function deliverEmail(
  to: string,
  subject: string,
  html: string,
  textBody: string,
): Promise<EmailDeliveryResult> {
  if (!to) {
    return { sent: false, provider: 'none', error: 'Recipient email is empty' };
  }

  const replyTo = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER || undefined;
  const senderEmail = extractEmailAddress(
    env.NOTIFY_FROM_EMAIL || env.NOTIFY_OWNER_EMAIL || env.SMTP_USER || '',
  );
  let lastProvider: EmailDeliveryResult['provider'] = 'none';
  let lastError: string | undefined;
  const attempts: Array<{ provider: string; error: string }> = [];

  // 1. Brevo REST API over HTTPS (port 443 — 300/day free, strong transactional Inbox IP, works on Render Free)
  const brevoKey = env.BREVO_API_KEY.trim().replace(/^['"]|['"]$/g, '');
  if (brevoKey && senderEmail) {
    lastProvider = 'brevo';
    const keyPrefix = brevoKey.includes('-') ? `${brevoKey.split('-')[0]}-` : brevoKey.slice(0, 6);
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          'api-key': brevoKey,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: env.BRAND_NAME, email: senderEmail },
          ...(replyTo ? { replyTo: { name: env.BRAND_NAME, email: replyTo } } : {}),
          to: [{ email: to }],
          subject,
          htmlContent: html,
          textContent: textBody,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: 'brevo' };
      }
      const errText = await res.text();
      lastError = `Brevo ${res.status} [prefix=${keyPrefix} len=${brevoKey.length}]: ${errText.slice(0, 250)}`;
      attempts.push({ provider: 'brevo', error: lastError });
      console.warn('[Notify:Brevo] Failed:', lastError);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      attempts.push({ provider: 'brevo', error: lastError });
      console.warn('[Notify:Brevo] Request error:', lastError);
    }
  }

  // 2. Google Apps Script Web App over HTTPS (port 443 — never blocked on Render Free tier)
  if (env.GMAIL_SCRIPT_URL) {
    lastProvider = 'apps_script';
    try {
      const res = await fetch(env.GMAIL_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: env.GMAIL_SCRIPT_SECRET.trim() || undefined,
          to,
          subject,
          text: textBody,
          html,
          replyTo,
          senderName: env.BRAND_NAME,
        }),
      });
      const text = await res.text();
      if (!res.ok) {
        lastError = `Apps Script HTTP ${res.status}: ${text.slice(0, 200)}`;
        attempts.push({ provider: 'apps_script', error: lastError });
        console.warn('[Notify:AppsScript] Failed:', lastError);
      } else {
        try {
          const parsed = JSON.parse(text) as { ok?: boolean; error?: string };
          if (parsed.ok === false) {
            lastError = parsed.error || 'Apps Script returned ok=false';
            attempts.push({ provider: 'apps_script', error: lastError });
            console.warn('[Notify:AppsScript] Error:', lastError);
          } else {
            return { sent: true, provider: 'apps_script' };
          }
        } catch {
          // Non-JSON 2xx response from Apps Script usually means an HTML auth/permission page
          if (text.toLowerCase().includes('<!doctype') || text.toLowerCase().includes('<html')) {
            lastError =
              'Apps Script returned HTML instead of JSON. Check Web App access is set to "Anyone" and redeploy.';
            attempts.push({ provider: 'apps_script', error: lastError });
            console.warn('[Notify:AppsScript] Misconfigured:', lastError);
          } else {
            return { sent: true, provider: 'apps_script' };
          }
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      attempts.push({ provider: 'apps_script', error: lastError });
      console.warn('[Notify:AppsScript] Request error:', lastError);
    }
  }

  // 2. Direct SMTP from Gmail / Business Email (works locally or on paid Render plans)
  const transporter = getSmtpTransporter();
  if (transporter) {
    lastProvider = 'smtp';
    try {
      await transporter.sendMail({
        from: env.NOTIFY_FROM_EMAIL || `${env.BRAND_NAME} <${env.SMTP_USER}>`,
        replyTo,
        to,
        subject,
        text: textBody,
        html,
      });
      return { sent: true, provider: 'smtp' };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      attempts.push({ provider: 'smtp', error: lastError });
      console.warn('[Notify:SMTP] Error sending email:', err);
    }
  }

  // 3. Fallback to Resend HTTPS API if configured
  if (env.RESEND_API_KEY) {
    lastProvider = 'resend';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.NOTIFY_FROM_EMAIL || `${env.BRAND_NAME} <onboarding@resend.dev>`,
          reply_to: replyTo,
          to: [to],
          subject,
          text: textBody,
          html,
        }),
      });
      if (res.ok) return { sent: true, provider: 'resend' };
      const errText = await res.text();
      lastError = `Resend ${res.status}: ${errText}`;
      attempts.push({ provider: 'resend', error: lastError });
      console.warn(`[Notify:Email] Resend failed (${res.status}):`, errText);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      attempts.push({ provider: 'resend', error: lastError });
      console.warn('[Notify:Email] Error sending email:', err);
    }
  }

  return {
    sent: false,
    provider: lastProvider,
    error:
      lastError ||
      'No BREVO_API_KEY, GMAIL_SCRIPT_URL, SMTP_USER/SMTP_PASS, or RESEND_API_KEY configured',
    attempts,
  };
}

async function sendEmail(
  to: string,
  subject: string,
  html: string,
  textBody: string,
): Promise<boolean> {
  const result = await deliverEmail(to, subject, html, textBody);
  return result.sent;
}

function buildOwnerQuickLinks(phone: string, whatsappMessage: string, smsMessage: string) {
  const normalized = normalizeWhatsAppPhone(phone);
  return {
    whatsappUrl: `https://wa.me/${normalized}?text=${encodeURIComponent(whatsappMessage)}`,
    smsUrl: `sms:+${normalized}?body=${encodeURIComponent(smsMessage)}`,
  };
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
  webhook: boolean;
  sent_at: string;
}> {
  const trackUrl = buildTrackUrl(order.order_number);
  const itemsText = formatItemsText(order.items);
  const addr = order.shipping_address;
  const addressLine = [
    addr?.line1,
    addr?.line2 || addr?.area,
    addr?.city,
    addr?.state,
    addr?.postal_code || addr?.postalCode,
  ]
    .filter(Boolean)
    .join(', ');

  const supportEmail = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER || 'tamarindsindhujafin@gmail.com';
  const customerText =
    `Vanakkam ${order.customer_name},\n\n` +
    `Thank you for your order with ${env.BRAND_NAME}. Your payment has been confirmed.\n\n` +
    `Order ID: ${order.order_number}\n` +
    `Amount Paid: Rs. ${order.total_inr}\n` +
    `Status: Confirmed & Preparing for Dispatch (Dindigul Hub)\n` +
    `Delivery Address: ${addressLine || 'Provided at checkout'}\n\n` +
    `Items Ordered:\n${itemsText}\n\n` +
    `Track your order: ${trackUrl}\n\n` +
    `If you have any questions, simply reply to this email (${supportEmail}).\n` +
    `${env.BRAND_NAME}, Dindigul, Tamil Nadu\nFSSAI Lic. No: 22426050000330`;

  const customerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1d18;line-height:1.5;">
  <div style="max-width:560px;margin:0 auto;padding:24px;background:#FAF6F0;border:1px solid #E6D8C5;border-radius:12px;">
    <h2 style="margin:0 0 8px;color:#3B1F16;font-size:20px;">Order Confirmed — ${escapeHtml(order.order_number)}</h2>
    <p style="margin:0 0 16px;font-size:14px;">Vanakkam ${escapeHtml(order.customer_name)}, thank you for ordering from <strong>${escapeHtml(env.BRAND_NAME)}</strong>. Your payment is confirmed.</p>
    <div style="background:#ffffff;padding:14px 16px;border:1px solid #E6D8C5;border-radius:8px;margin-bottom:14px;font-size:13px;">
      <p style="margin:0 0 6px;"><strong>Order ID:</strong> ${escapeHtml(order.order_number)}</p>
      <p style="margin:0 0 6px;"><strong>Amount Paid:</strong> ₹${order.total_inr}</p>
      <p style="margin:0 0 6px;"><strong>Delivery Status:</strong> Preparing for Dispatch (Dindigul Hub)</p>
      <p style="margin:0;"><strong>Delivery Address:</strong> ${escapeHtml(addressLine || 'Provided at checkout')}</p>
    </div>
    <div style="background:#ffffff;padding:14px 16px;border:1px solid #E6D8C5;border-radius:8px;margin-bottom:16px;font-size:13px;">
      <p style="margin:0 0 6px;font-weight:bold;">Items Ordered:</p>
      <p style="margin:0;white-space:pre-line;">${escapeHtml(itemsText)}</p>
    </div>
    <p style="margin:0 0 16px;font-size:13px;">
      Track your order anytime: <a href="${trackUrl}" style="color:#3B1F16;font-weight:bold;">${trackUrl}</a>
    </p>
    <p style="margin:0;font-size:12px;color:#5C382C;">Need help? Simply reply to this email (${escapeHtml(supportEmail)}).<br>${escapeHtml(env.BRAND_NAME)} • Dindigul, Tamil Nadu • FSSAI Lic. No: 22426050000330</p>
  </div>
</body>
</html>`;

  const customerWhatsAppText =
    `Vanakkam ${order.customer_name}!\n` +
    `Your ${env.BRAND_NAME} order ${order.order_number} (Rs. ${order.total_inr}) is Confirmed.\n` +
    `Delivery Status: Preparing for Dispatch (Dindigul)\n` +
    `Track live status: ${trackUrl}`;

  const customerSmsText =
    `${env.BRAND_NAME}: Order ${order.order_number} (Rs.${order.total_inr}) confirmed! Preparing for dispatch. Track: ${trackUrl}`;

  const { whatsappUrl, smsUrl } = buildOwnerQuickLinks(
    order.customer_phone,
    customerWhatsAppText,
    customerSmsText,
  );

  const ownerText =
    `New Paid Order: ${order.order_number} (Rs. ${order.total_inr})\n\n` +
    `Customer: ${order.customer_name}\n` +
    `Phone: ${order.customer_phone}\n` +
    `Email: ${order.customer_email}\n` +
    `Address: ${addressLine || '-'}\n\n` +
    `Items:\n${itemsText}\n\n` +
    `1-Tap WhatsApp to Customer: ${whatsappUrl}\n` +
    `Tracking page: ${trackUrl}`;

  const ownerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#222;line-height:1.5;">
  <div style="max-width:560px;padding:20px;background:#ffffff;border:1px solid #ddd;border-radius:10px;font-size:13px;">
    <h2 style="margin:0 0 10px;font-size:18px;">New Paid Order: ${escapeHtml(order.order_number)} (₹${order.total_inr})</h2>
    <p style="margin:0 0 6px;"><strong>Customer:</strong> ${escapeHtml(order.customer_name)} (${escapeHtml(order.customer_phone)} / ${escapeHtml(order.customer_email)})</p>
    <p style="margin:0 0 10px;"><strong>Address:</strong> ${escapeHtml(addressLine || '-')}</p>
    <p style="margin:0 0 12px;padding:12px;background:#FAF6F0;border-radius:8px;white-space:pre-line;">${escapeHtml(itemsText)}</p>
    <p style="margin:0 0 12px;">
      <a href="${whatsappUrl}" style="display:inline-block;background:#1E8E5A;color:#ffffff;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:bold;margin-right:8px;margin-bottom:6px;">Send WhatsApp from Owner Phone</a>
      <a href="${smsUrl}" style="display:inline-block;background:#3B1F16;color:#FAF6F0;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:bold;margin-bottom:6px;">Send SMS from Owner Phone</a>
    </p>
    <p style="margin:0;">Order Tracking: <a href="${trackUrl}">${trackUrl}</a></p>
  </div>
</body>
</html>`;

  const ownerWebhookText =
    `New Paid Order — ${env.BRAND_NAME}\n` +
    `Order ID: ${order.order_number}\n` +
    `Amount: Rs. ${order.total_inr} (Paid)\n` +
    `Customer: ${order.customer_name} (${order.customer_phone})\n` +
    `Address: ${addressLine || '-'}\n\n` +
    `Items:\n${itemsText}`;

  const ownerEmail = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER;
  const [emailCustomer, emailOwner, webhook] = await Promise.all([
    sendEmail(
      order.customer_email,
      `Order Confirmed (${order.order_number}) — ${env.BRAND_NAME}`,
      customerHtml,
      customerText,
    ),
    ownerEmail
      ? sendEmail(
          ownerEmail,
          `New Order ${order.order_number} (₹${order.total_inr}) — ${order.customer_name}`,
          ownerHtml,
          ownerText,
        )
      : Promise.resolve(false),
    sendWhatsAppWebhook('order.confirmed', order, ownerWebhookText),
  ]);

  return {
    email_customer: emailCustomer,
    email_owner: emailOwner,
    webhook,
    sent_at: new Date().toISOString(),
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

  const statusText =
    `Hi ${order.customer_name},\n\n` +
    `Your ${env.BRAND_NAME} order ${order.order_number} status is now: ${statusUpper}.\n` +
    (trackingLine ? `${trackingLine}\n` : '') +
    `\nTrack your delivery: ${trackUrl}\n\n` +
    `${env.BRAND_NAME}, Dindigul, Tamil Nadu`;

  const customerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1d18;line-height:1.5;">
  <div style="max-width:560px;margin:0 auto;padding:24px;background:#FAF6F0;border:1px solid #E6D8C5;border-radius:12px;">
    <h2 style="margin:0 0 8px;font-size:20px;">Order Update — ${escapeHtml(order.order_number)}</h2>
    <p style="font-size:14px;">Hi ${escapeHtml(order.customer_name)}, your order status is now <strong>${escapeHtml(statusUpper)}</strong>.</p>
    ${trackingLine ? `<p style="font-size:13px;background:#fff;padding:12px;border-radius:8px;border:1px solid #E6D8C5;">${escapeHtml(trackingLine)}</p>` : ''}
    <p style="margin-top:16px;font-size:13px;">Track live delivery status: <a href="${trackUrl}" style="color:#3B1F16;font-weight:bold;">${trackUrl}</a></p>
    <p style="margin:12px 0 0;font-size:12px;color:#5C382C;">${escapeHtml(env.BRAND_NAME)} • Dindigul, Tamil Nadu</p>
  </div>
</body>
</html>`;

  await Promise.all([
    sendEmail(
      order.customer_email,
      `Order ${order.order_number} is ${statusUpper} — ${env.BRAND_NAME}`,
      customerHtml,
      statusText,
    ),
    sendWhatsAppWebhook(`order.${order.order_status}`, order, customerWhatsAppText),
  ]);
}

export async function notifyCancelRequested(
  order: NotificationOrderPayload,
  reason: string,
): Promise<{ email_owner: boolean; email_customer: boolean }> {
  const trackUrl = buildTrackUrl(order.order_number);
  const ownerEmail = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER || '';
  const cleanReason = reason.trim() || 'No reason provided';

  const ownerText =
    `Cancellation Requested: ${order.order_number} (Rs. ${order.total_inr})\n\n` +
    `Customer: ${order.customer_name} (${order.customer_phone} / ${order.customer_email})\n` +
    `Payment Status: ${order.payment_status.toUpperCase()}\n` +
    `Reason: ${cleanReason}\n\n` +
    `Please review this request in Admin Panel -> Orders and click "Refund & Cancel" if approved.\n` +
    `Track page: ${trackUrl}`;

  const ownerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1d18;line-height:1.5;">
  <div style="max-width:560px;padding:20px;background:#FAF6F0;border:1px solid #E6D8C5;border-radius:12px;font-size:13px;">
    <h2 style="margin:0 0 8px;color:#9B3D24;font-size:18px;">Cancellation Requested — ${escapeHtml(order.order_number)}</h2>
    <p style="margin:0 0 6px;"><strong>Customer:</strong> ${escapeHtml(order.customer_name)} (${escapeHtml(order.customer_phone)} / ${escapeHtml(order.customer_email)})</p>
    <p style="margin:0 0 6px;"><strong>Amount:</strong> ₹${order.total_inr} (${escapeHtml(order.payment_status.toUpperCase())})</p>
    <p style="margin:0 0 12px;"><strong>Reason:</strong> ${escapeHtml(cleanReason)}</p>
    <p style="margin:0;">Open your Admin Panel → <strong>Orders</strong> to review and click <strong>Refund &amp; Cancel</strong> if approved.</p>
  </div>
</body>
</html>`;

  const customerText =
    `Vanakkam ${order.customer_name},\n\n` +
    `We received your cancellation request for order ${order.order_number}.\n` +
    `Reason: ${cleanReason}\n\n` +
    `Our team will review it shortly. Once approved, any eligible prepaid refund is sent back to your original Razorpay payment method within 5-7 business days.\n\n` +
    `Track status: ${trackUrl}\n\n` +
    `${env.BRAND_NAME}, Dindigul, Tamil Nadu`;

  const customerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1d18;line-height:1.5;">
  <div style="max-width:560px;margin:0 auto;padding:24px;background:#FAF6F0;border:1px solid #E6D8C5;border-radius:12px;font-size:13px;">
    <h2 style="margin:0 0 8px;color:#3B1F16;font-size:19px;">Cancellation Request Received — ${escapeHtml(order.order_number)}</h2>
    <p style="margin:0 0 10px;">Vanakkam ${escapeHtml(order.customer_name)}, we received your cancellation request and will review it shortly.</p>
    <p style="margin:0 0 10px;padding:12px;background:#ffffff;border:1px solid #E6D8C5;border-radius:8px;"><strong>Reason:</strong> ${escapeHtml(cleanReason)}</p>
    <p style="margin:0 0 12px;">Once approved, your prepaid refund will be initiated back to your original Razorpay payment method (UPI / Card / Bank Account) within 5–7 business days.</p>
    <p style="margin:0;">Track status: <a href="${trackUrl}" style="color:#3B1F16;font-weight:bold;">${trackUrl}</a></p>
  </div>
</body>
</html>`;

  const [emailOwner, emailCustomer] = await Promise.all([
    ownerEmail
      ? sendEmail(
          ownerEmail,
          `Cancel Request: ${order.order_number} (₹${order.total_inr}) — ${order.customer_name}`,
          ownerHtml,
          ownerText,
        )
      : Promise.resolve(false),
    sendEmail(
      order.customer_email,
      `Cancellation Request Received (${order.order_number}) — ${env.BRAND_NAME}`,
      customerHtml,
      customerText,
    ),
  ]);

  return { email_owner: emailOwner, email_customer: emailCustomer };
}

export async function notifyOrderRefunded(
  order: NotificationOrderPayload,
  refund: {
    refund_id: string;
    amount_inr: number;
    is_partial: boolean;
    reason: string;
  },
): Promise<{ email_customer: boolean; email_owner: boolean }> {
  const trackUrl = buildTrackUrl(order.order_number);
  const ownerEmail = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER || '';
  const refundTitle = refund.is_partial ? 'Partial Refund Initiated' : 'Order Cancelled & Refund Initiated';
  const cleanReason = refund.reason.trim() || 'Cancellation approved';

  const customerText =
    `Vanakkam ${order.customer_name},\n\n` +
    `${refundTitle} for your ${env.BRAND_NAME} order ${order.order_number}.\n\n` +
    `Refund Amount: Rs. ${refund.amount_inr}\n` +
    `Refund ID: ${refund.refund_id}\n` +
    `Reason: ${cleanReason}\n\n` +
    `The amount will be credited back to your original Razorpay payment method (UPI / Card / Bank Account) within 5-7 business days.\n\n` +
    `Track details: ${trackUrl}\n\n` +
    `${env.BRAND_NAME}, Dindigul, Tamil Nadu`;

  const customerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1d18;line-height:1.5;">
  <div style="max-width:560px;margin:0 auto;padding:24px;background:#FAF6F0;border:1px solid #E6D8C5;border-radius:12px;font-size:13px;">
    <h2 style="margin:0 0 8px;color:#3B1F16;font-size:19px;">${escapeHtml(refundTitle)} — ${escapeHtml(order.order_number)}</h2>
    <p style="margin:0 0 12px;">Vanakkam ${escapeHtml(order.customer_name)}, your refund has been initiated via Razorpay.</p>
    <div style="background:#ffffff;padding:14px 16px;border:1px solid #E6D8C5;border-radius:8px;margin-bottom:14px;">
      <p style="margin:0 0 6px;"><strong>Refund Amount:</strong> ₹${refund.amount_inr}</p>
      <p style="margin:0 0 6px;"><strong>Refund ID:</strong> ${escapeHtml(refund.refund_id)}</p>
      <p style="margin:0;"><strong>Reason:</strong> ${escapeHtml(cleanReason)}</p>
    </div>
    <p style="margin:0 0 12px;">The amount will reflect in your original <strong>UPI / Card / Bank Account</strong> within <strong>5–7 business days</strong>.</p>
    <p style="margin:0;">Order status: <a href="${trackUrl}" style="color:#3B1F16;font-weight:bold;">${trackUrl}</a></p>
    <p style="margin:12px 0 0;font-size:12px;color:#5C382C;">${escapeHtml(env.BRAND_NAME)} • Dindigul, Tamil Nadu • FSSAI Lic. No: 22426050000330</p>
  </div>
</body>
</html>`;

  const ownerText =
    `${refundTitle}: ${order.order_number}\n` +
    `Customer: ${order.customer_name} (${order.customer_phone})\n` +
    `Refund Amount: Rs. ${refund.amount_inr}\n` +
    `Refund ID: ${refund.refund_id}\n` +
    `Reason: ${cleanReason}`;

  const ownerHtml = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#222;line-height:1.5;">
  <div style="max-width:560px;padding:20px;background:#ffffff;border:1px solid #ddd;border-radius:10px;font-size:13px;">
    <h2 style="margin:0 0 10px;font-size:18px;">${escapeHtml(refundTitle)}: ${escapeHtml(order.order_number)}</h2>
    <p style="margin:0 0 6px;"><strong>Customer:</strong> ${escapeHtml(order.customer_name)} (${escapeHtml(order.customer_phone)})</p>
    <p style="margin:0 0 6px;"><strong>Refund Amount:</strong> ₹${refund.amount_inr}</p>
    <p style="margin:0 0 6px;"><strong>Refund ID:</strong> ${escapeHtml(refund.refund_id)}</p>
    <p style="margin:0;"><strong>Reason:</strong> ${escapeHtml(cleanReason)}</p>
  </div>
</body>
</html>`;

  const [emailCustomer, emailOwner] = await Promise.all([
    sendEmail(
      order.customer_email,
      `${refundTitle} (${order.order_number}) — ${env.BRAND_NAME}`,
      customerHtml,
      customerText,
    ),
    ownerEmail
      ? sendEmail(
          ownerEmail,
          `Refund Issued ${order.order_number} (₹${refund.amount_inr})`,
          ownerHtml,
          ownerText,
        )
      : Promise.resolve(false),
  ]);

  return { email_customer: emailCustomer, email_owner: emailOwner };
}

/**
 * Send a diagnostic test email to the configured owner/SMTP address and return exact outcome.
 */
export async function sendTestEmail(): Promise<{
  sent: boolean;
  to: string;
  provider: 'brevo' | 'apps_script' | 'smtp' | 'resend' | 'none';
  error?: string;
  attempts?: Array<{ provider: string; error: string }>;
}> {
  const to = env.NOTIFY_OWNER_EMAIL || env.SMTP_USER;
  if (!to) {
    return {
      sent: false,
      to: '',
      provider: 'none',
      error: 'NOTIFY_OWNER_EMAIL and SMTP_USER are empty',
    };
  }

  const storeUrl = resolveStoreUrl();
  const subject = `Order Notifications Active — ${env.BRAND_NAME}`;
  const textBody =
    `Vanakkam,\n\n` +
    `Email notifications for ${env.BRAND_NAME} are now connected and active.\n` +
    `Store link: ${storeUrl}\n\n` +
    `Customer order confirmations and dispatch updates will be sent from this address.`;
  const html = `<!doctype html>
<html>
<body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1d18;line-height:1.5;">
  <p>Vanakkam,</p>
  <p>Email notifications for <strong>${escapeHtml(env.BRAND_NAME)}</strong> are now connected and active.</p>
  <p>Store link: <a href="${storeUrl}">${storeUrl}</a></p>
  <p style="font-size:12px;color:#5C382C;">Customer order confirmations and dispatch updates will be sent from this address.</p>
</body>
</html>`;
  const result = await deliverEmail(to, subject, html, textBody);
  return { ...result, to };
}
