import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { isSupabaseConfigured, supabaseAdmin } from '../config/supabase.js';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS, FALLBACK_SOCIAL_LINKS } from '../data/fallbackCatalog.js';
import { listProducts } from '../services/catalogService.js';
import {
  notifyOrderConfirmed,
  notifyOrderRefunded,
  notifyOrderStatusUpdated,
  sendTestEmail,
  type NotificationOrderPayload,
} from '../services/notificationService.js';
import { isShiprocketConfigured, syncOrderToShiprocket } from '../services/shiprocketService.js';

export const adminRouter = Router();

function requireAdminKey(req: Request, res: Response, next: NextFunction) {
  const provided = req.header('x-admin-key') || '';
  if (provided !== env.ADMIN_ACCESS_KEY) {
    res.status(401).json({ error: 'Invalid admin passcode' });
    return;
  }
  next();
}

adminRouter.post('/login', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  if (passcode !== env.ADMIN_ACCESS_KEY) {
    res.status(401).json({ authenticated: false, error: 'Incorrect admin passcode' });
    return;
  }
  res.json({ authenticated: true });
});

adminRouter.use(requireAdminKey);

adminRouter.get('/overview', async (req, res, next) => {
  try {
    const reqProto = req.header('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol;
    const baseUrl = `${reqProto}://${req.get('host')}`;
    const { data: products, source: catalogSource } = await listProducts();

    let orders: Array<Record<string, unknown>> = [];
    let utmEvents: Array<Record<string, unknown>> = [];
    let socialLinks: Array<Record<string, unknown>> = FALLBACK_SOCIAL_LINKS as unknown as Array<
      Record<string, unknown>
    >;

    if (supabaseAdmin) {
      const [ordersRes, utmRes, linksRes] = await Promise.all([
        supabaseAdmin
          .from('orders')
          .select('*, order_items(*)')
          .order('created_at', { ascending: false })
          .limit(100),
        supabaseAdmin
          .from('utm_events')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabaseAdmin
          .from('social_links')
          .select('*')
          .order('sort_order', { ascending: true }),
      ]);

      if (!ordersRes.error && ordersRes.data) orders = ordersRes.data;
      if (!utmRes.error && utmRes.data) utmEvents = utmRes.data;
      if (!linksRes.error && linksRes.data && linksRes.data.length > 0) socialLinks = linksRes.data;
    }

    const paidOrders = orders.filter((o) => o.payment_status === 'paid');
    const totalRevenueInr = paidOrders.reduce((sum, o) => sum + Number(o.total_inr ?? 0), 0);

    const channelVisits: Record<string, number> = {};
    for (const ev of utmEvents) {
      const key = String(ev.utm_source || 'direct');
      channelVisits[key] = (channelVisits[key] ?? 0) + 1;
    }

    const channelRevenue: Record<string, number> = {};
    for (const o of paidOrders) {
      const key = String(o.utm_source || 'direct');
      channelRevenue[key] = (channelRevenue[key] ?? 0) + Number(o.total_inr ?? 0);
    }

    const allProducts = products.length > 0 ? products : FALLBACK_PRODUCTS;
    const mainProduct = allProducts[0];
    const totalStockUnits = allProducts.reduce(
      (sum, p) => sum + (p.variants ?? []).reduce((s, v) => s + v.stock_qty, 0),
      0,
    );

    res.json({
      source: isSupabaseConfigured ? 'supabase' : catalogSource,
      metrics: {
        total_revenue_inr: Number(totalRevenueInr.toFixed(2)),
        total_orders: orders.length,
        paid_orders: paidOrders.length,
        pending_orders: orders.filter((o) => o.payment_status === 'pending').length,
        total_utm_visits: utmEvents.length,
        total_stock_units: totalStockUnits,
      },
      channel_visits: channelVisits,
      channel_revenue: channelRevenue,
      orders,
      product: mainProduct,
      products: allProducts,
      utm_events: utmEvents,
      social_links: socialLinks,
      integrations: {
        supabase_connected: isSupabaseConfigured,
        cod_enabled: false,
        razorpay_configured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
        stripe_configured: Boolean(env.STRIPE_SECRET_KEY),
        meta_pixel_configured: Boolean(env.META_PIXEL_ID),
        meta_capi_configured: Boolean(env.META_PIXEL_ID && env.META_CONVERSIONS_API_TOKEN),
        instagram_handle: env.INSTAGRAM_HANDLE,
        whatsapp_number: env.WHATSAPP_BUSINESS_NUMBER,
        brevo_configured: Boolean(env.BREVO_API_KEY),
        apps_script_configured: Boolean(env.GMAIL_SCRIPT_URL),
        whatsapp_webhook_configured: Boolean(env.WHATSAPP_WEBHOOK_URL),
        shiprocket_configured: isShiprocketConfigured(),
        shiprocket_pickup_location: env.SHIPROCKET_PICKUP_LOCATION || 'Primary',
        shiprocket_webhook_configured: Boolean(env.SHIPROCKET_WEBHOOK_SECRET.trim()),
        shiprocket_webhook_url: `${baseUrl}/api/shiprocket/webhook`,
        feeds: {
          meta_catalog_csv: `${baseUrl}/api/feeds/meta-catalog.csv`,
          google_merchant_xml: `${baseUrl}/api/feeds/google-merchant.xml`,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

const orderStatusSchema = z.object({
  order_status: z.enum(['created', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']),
  courier: z.string().trim().max(80).optional(),
  tracking_number: z.string().trim().max(120).optional(),
  tracking_url: z.string().trim().max(300).optional(),
});

adminRouter.patch('/orders/:orderNumber/status', async (req, res, next) => {
  try {
    const parsed = orderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order_status value' });
      return;
    }

    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }

    const updatePayload: Record<string, unknown> = {
      order_status: parsed.data.order_status,
    };

    if (
      parsed.data.courier !== undefined ||
      parsed.data.tracking_number !== undefined ||
      parsed.data.tracking_url !== undefined
    ) {
      const { data: existing } = await supabaseAdmin
        .from('orders')
        .select('shipping_address')
        .eq('order_number', req.params.orderNumber)
        .maybeSingle();

      const currentAddress =
        existing?.shipping_address && typeof existing.shipping_address === 'object'
          ? (existing.shipping_address as Record<string, unknown>)
          : {};

      const prevTracking =
        currentAddress._tracking && typeof currentAddress._tracking === 'object'
          ? (currentAddress._tracking as Record<string, string>)
          : {};

      updatePayload.shipping_address = {
        ...currentAddress,
        _tracking: {
          courier: parsed.data.courier ?? prevTracking.courier ?? '',
          tracking_number: parsed.data.tracking_number ?? prevTracking.tracking_number ?? '',
          tracking_url: parsed.data.tracking_url ?? prevTracking.tracking_url ?? '',
        },
      };
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .update(updatePayload)
      .eq('order_number', req.params.orderNumber)
      .select('order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, shipping_address')
      .single();

    if (error || !data) {
      res.status(404).json({ error: error?.message || 'Order not found' });
      return;
    }

    if (['packed', 'shipped', 'delivered', 'cancelled'].includes(data.order_status)) {
      void notifyOrderStatusUpdated({
        order_number: data.order_number,
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        total_inr: Number(data.total_inr),
        order_status: data.order_status,
        payment_status: data.payment_status,
        shipping_address: data.shipping_address as NotificationOrderPayload['shipping_address'],
      });
    }

    res.json({ updated: true, order: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/orders/:orderNumber/shiprocket', async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const result = await syncOrderToShiprocket(orderNumber);
    if (!result.ok) {
      res.status(result.skipped ? 400 : 502).json({
        synced: false,
        skipped: Boolean(result.skipped),
        error: result.error || result.reason || 'Could not sync order to Shiprocket',
        shiprocket: result.shiprocket ?? null,
      });
      return;
    }
    res.json({
      synced: true,
      skipped: Boolean(result.skipped),
      reason: result.reason,
      order_number: orderNumber,
      shiprocket: result.shiprocket ?? null,
    });
  } catch (err) {
    next(err);
  }
});

const paymentStatusSchema = z.object({
  payment_status: z.enum(['pending', 'paid', 'failed', 'refunded']),
});

adminRouter.patch('/orders/:orderNumber/payment-status', async (req, res, next) => {
  try {
    const parsed = paymentStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment_status value' });
      return;
    }

    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }

    const updateFields: Record<string, string> = {
      payment_status: parsed.data.payment_status,
    };
    if (parsed.data.payment_status === 'paid') {
      updateFields.order_status = 'confirmed';
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .update(updateFields)
      .eq('order_number', req.params.orderNumber)
      .select('order_number, payment_status, order_status')
      .single();

    if (error || !data) {
      res.status(404).json({ error: error?.message || 'Order not found' });
      return;
    }

    res.json({ updated: true, order: data });
  } catch (err) {
    next(err);
  }
});

const variantUpdateSchema = z.object({
  price_inr: z.coerce.number().positive('Selling price must be greater than 0'),
  compare_at_price_inr: z.preprocess(
    (val) => (val === '' || val === null || val === undefined || Number(val) <= 0 ? null : Number(val)),
    z.number().positive('MRP must be greater than 0').nullable(),
  ),
  stock_qty: z.coerce.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
});

adminRouter.patch('/variants/:sku', async (req, res, next) => {
  try {
    const parsed = variantUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      const reasons = parsed.error.issues.map((i) => i.message).join(' • ');
      res.status(400).json({ error: reasons || 'Invalid variant payload', details: parsed.error.flatten() });
      return;
    }

    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }

    let { data, error } = await supabaseAdmin
      .from('product_variants')
      .update({
        price_inr: parsed.data.price_inr,
        compare_at_price_inr: parsed.data.compare_at_price_inr ?? null,
        stock_qty: parsed.data.stock_qty,
      })
      .eq('sku', req.params.sku)
      .select('*')
      .maybeSingle();

    // Auto-seed matching fallback product if product_variants hasn't been seeded yet
    if (!data) {
      const prod = FALLBACK_PRODUCTS.find((p) => p.variants.some((v) => v.sku === req.params.sku));
      if (prod) {
        await supabaseAdmin.from('categories').upsert(FALLBACK_CATEGORIES, { onConflict: 'slug' });
        const { data: upsertedProd } = await supabaseAdmin
          .from('products')
          .upsert(
            {
              slug: prod.slug,
              sku: prod.sku,
              name: prod.name,
              subtitle: prod.subtitle,
              description: prod.description,
              origin: prod.origin,
              ingredients: prod.ingredients,
              certifications: prod.certifications,
              category_slug: prod.category_slug,
              price_inr: prod.price_inr,
              compare_at_price_inr: prod.compare_at_price_inr,
              weight_label: prod.weight_label,
              stock_qty: prod.stock_qty,
              is_available: prod.is_available,
              is_featured: prod.is_featured,
              is_reel_featured: prod.is_reel_featured,
              image_url: prod.image_url,
              gallery_urls: prod.gallery_urls,
              google_product_category: prod.google_product_category,
            },
            { onConflict: 'slug' },
          )
          .select('id')
          .single();

        if (upsertedProd) {
          await supabaseAdmin.from('product_variants').upsert(
            prod.variants.map((v) => ({
              product_id: upsertedProd.id,
              sku: v.sku,
              label: v.label,
              price_inr: v.sku === req.params.sku ? parsed.data.price_inr : v.price_inr,
              compare_at_price_inr:
                v.sku === req.params.sku
                  ? (parsed.data.compare_at_price_inr ?? null)
                  : v.compare_at_price_inr,
              stock_qty: v.sku === req.params.sku ? parsed.data.stock_qty : v.stock_qty,
              is_default: v.is_default,
            })),
            { onConflict: 'sku' },
          );

          const retry = await supabaseAdmin
            .from('product_variants')
            .select('*')
            .eq('sku', req.params.sku)
            .maybeSingle();
          data = retry.data;
          error = retry.error;
        }
      }
    }

    if (error || !data) {
      res.status(404).json({ error: error?.message || 'Variant not found' });
      return;
    }

    // Keep default product price in sync when a default variant changes
    const matchingProduct = FALLBACK_PRODUCTS.find((p) => p.sku === req.params.sku);
    if (matchingProduct) {
      await supabaseAdmin
        .from('products')
        .update({
          price_inr: parsed.data.price_inr,
          compare_at_price_inr: parsed.data.compare_at_price_inr ?? null,
        })
        .eq('slug', matchingProduct.slug);
    }

    res.json({ updated: true, variant: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/social-links/:id', async (req, res, next) => {
  try {
    const isActive = Boolean(req.body?.is_active);
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from('social_links')
      .update({ is_active: isActive })
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error || !data) {
      res.status(404).json({ error: error?.message || 'Social link not found' });
      return;
    }

    res.json({ updated: true, social_link: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/test-email', async (_req, res, next) => {
  try {
    const result = await sendTestEmail();
    res.status(result.sent ? 200 : 502).json(result);
  } catch (err) {
    next(err);
  }
});

const refundOrderSchema = z.object({
  amount_inr: z.coerce.number().positive('Refund amount must be greater than 0').optional(),
  reason: z.string().trim().max(300).optional().default('Customer requested cancellation'),
});

adminRouter.post('/orders/:orderNumber/refund', async (req, res, next) => {
  try {
    const parsed = refundOrderSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join(' • ') });
      return;
    }

    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }

    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const { data: dbOrder, error } = await supabaseAdmin
      .from('orders')
      .select(
        'order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, payment_provider, payment_id, shipping_address',
      )
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error || !dbOrder) {
      res.status(404).json({ error: error?.message || `Order ${orderNumber} not found` });
      return;
    }

    if (dbOrder.payment_status === 'refunded') {
      res.status(400).json({ error: `Order ${orderNumber} is already refunded.` });
      return;
    }

    if (dbOrder.payment_status !== 'paid') {
      res.status(400).json({
        error: `Order ${orderNumber} payment status is "${dbOrder.payment_status}". Only paid orders can be refunded.`,
      });
      return;
    }

    const totalInr = Number(dbOrder.total_inr);
    const refundAmountInr = Number((parsed.data.amount_inr ?? totalInr).toFixed(2));
    if (refundAmountInr > totalInr) {
      res.status(400).json({
        error: `Refund amount (₹${refundAmountInr}) cannot exceed order total (₹${totalInr}).`,
      });
      return;
    }

    const isPartial = refundAmountInr < totalInr;
    const reason = parsed.data.reason || 'Customer requested cancellation';
    const paymentId = String(dbOrder.payment_id || '');
    const isSandboxPayment = !paymentId || paymentId.startsWith('pay_sandbox_');

    let refundId = `rfnd_sandbox_${Date.now()}`;
    let refundMode: 'live' | 'sandbox' = 'sandbox';

    if (!isSandboxPayment) {
      if (dbOrder.payment_provider !== 'razorpay') {
        res.status(400).json({
          error: `Automated refund is currently configured for Razorpay only (got "${dbOrder.payment_provider}").`,
        });
        return;
      }
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
        res.status(503).json({ error: 'Razorpay credentials are not configured on server.' });
        return;
      }

      const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: Math.round(refundAmountInr * 100), // paise
            speed: 'normal',
            notes: {
              order_number: orderNumber,
              reason,
            },
          }),
        },
      );

      const rzpJson = (await rzpRes.json().catch(() => ({}))) as {
        id?: string;
        error?: { description?: string; reason?: string };
      };

      if (!rzpRes.ok || !rzpJson.id) {
        const msg =
          rzpJson.error?.description ||
          rzpJson.error?.reason ||
          `Razorpay refund failed (${rzpRes.status})`;
        res.status(502).json({ error: msg });
        return;
      }

      refundId = rzpJson.id;
      refundMode = 'live';
    }

    const currentAddress =
      dbOrder.shipping_address && typeof dbOrder.shipping_address === 'object'
        ? (dbOrder.shipping_address as Record<string, unknown>)
        : {};

    const existingCancelReq =
      currentAddress._cancel_request && typeof currentAddress._cancel_request === 'object'
        ? (currentAddress._cancel_request as Record<string, unknown>)
        : null;

    const refundRecord = {
      refund_id: refundId,
      amount_inr: refundAmountInr,
      is_partial: isPartial,
      reason,
      mode: refundMode,
      refunded_at: new Date().toISOString(),
    };

    const nextAddress: Record<string, unknown> = {
      ...currentAddress,
      _refund: refundRecord,
      ...(existingCancelReq
        ? { _cancel_request: { ...existingCancelReq, status: 'approved' } }
        : {}),
    };

    const nextPaymentStatus = isPartial ? 'paid' : 'refunded';
    const nextOrderStatus = isPartial ? dbOrder.order_status : 'cancelled';

    const { error: updateErr } = await supabaseAdmin
      .from('orders')
      .update({
        payment_status: nextPaymentStatus,
        order_status: nextOrderStatus,
        shipping_address: nextAddress,
      })
      .eq('order_number', orderNumber);

    if (updateErr) {
      res.status(500).json({
        error: `Refund issued in Razorpay (${refundId}), but DB update failed: ${updateErr.message}`,
      });
      return;
    }

    const notifications = await notifyOrderRefunded(
      {
        order_number: dbOrder.order_number,
        customer_name: dbOrder.customer_name,
        customer_email: dbOrder.customer_email,
        customer_phone: dbOrder.customer_phone,
        total_inr: totalInr,
        order_status: nextOrderStatus,
        payment_status: nextPaymentStatus,
        shipping_address: nextAddress as NotificationOrderPayload['shipping_address'],
      },
      {
        refund_id: refundId,
        amount_inr: refundAmountInr,
        is_partial: isPartial,
        reason,
      },
    );

    res.json({
      refunded: true,
      order_number: orderNumber,
      payment_status: nextPaymentStatus,
      order_status: nextOrderStatus,
      refund: refundRecord,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/orders/:orderNumber/notify', async (req, res, next) => {
  try {
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }

    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const { data: dbOrder, error } = await supabaseAdmin
      .from('orders')
      .select(
        'order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, shipping_address, order_items(product_name, variant_label, quantity, line_total_inr)',
      )
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error || !dbOrder) {
      res.status(404).json({ error: error?.message || `Order ${orderNumber} not found` });
      return;
    }

    if (dbOrder.payment_status !== 'paid') {
      res.status(400).json({
        error: `Order ${orderNumber} payment status is "${dbOrder.payment_status}". Confirmation email is only sent for paid orders.`,
      });
      return;
    }

    const payload: NotificationOrderPayload = {
      order_number: dbOrder.order_number,
      customer_name: dbOrder.customer_name,
      customer_email: dbOrder.customer_email,
      customer_phone: dbOrder.customer_phone,
      total_inr: Number(dbOrder.total_inr),
      order_status: dbOrder.order_status,
      payment_status: dbOrder.payment_status,
      shipping_address: dbOrder.shipping_address as NotificationOrderPayload['shipping_address'],
      items: (dbOrder.order_items as NotificationOrderPayload['items']) ?? [],
    };

    const notifications = await notifyOrderConfirmed(payload);
    const currentAddr =
      dbOrder.shipping_address && typeof dbOrder.shipping_address === 'object'
        ? (dbOrder.shipping_address as Record<string, unknown>)
        : {};
    await supabaseAdmin
      .from('orders')
      .update({ shipping_address: { ...currentAddr, _notifications: notifications } })
      .eq('order_number', orderNumber);

    res.status(notifications.email_customer || notifications.email_owner ? 200 : 502).json({
      order_number: dbOrder.order_number,
      customer_email: dbOrder.customer_email,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});
