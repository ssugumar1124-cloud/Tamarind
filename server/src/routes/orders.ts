import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { listProducts } from '../services/catalogService.js';
import {
  notifyCancelRequested,
  notifyOrderConfirmed,
  type NotificationOrderPayload,
} from '../services/notificationService.js';
import {
  getShiprocketShippingQuote,
  syncOrderToShiprocket,
} from '../services/shiprocketService.js';

export const ordersRouter = Router();

interface InMemoryOrder {
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: Record<string, string>;
  items: Array<{
    product_id: string;
    product_name: string;
    variant_label: string;
    sku: string;
    quantity: number;
    unit_price_inr: number;
    line_total_inr: number;
  }>;
  subtotal_inr: number;
  shipping_inr: number;
  total_inr: number;
  payment_provider: 'razorpay' | 'stripe';
  payment_status: 'pending' | 'paid' | 'failed';
  payment_order_id: string;
  payment_id?: string;
  order_status: string;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  created_at: string;
}

const inMemoryOrders = new Map<string, InMemoryOrder>([
  [
    'TAM-20261207-DEMO1',
    {
      order_number: 'TAM-20261207-DEMO1',
      customer_name: 'Priya Dharshini',
      customer_email: 'priya.demo@example.com',
      customer_phone: '+91 98401 11223',
      shipping_address: {
        line1: '14 Gandhi Nagar',
        city: 'Madurai',
        state: 'Tamil Nadu',
        postal_code: '625020',
        country: 'India',
      },
      items: [
        {
          product_id: '11111111-1111-4111-8111-111111111101',
          product_name: 'Sun-Dried Organic Seedless Tamarind',
          variant_label: '500g',
          sku: 'TAM-500G',
          quantity: 1,
          unit_price_inr: 299,
          line_total_inr: 299,
        },
        {
          product_id: '11111111-1111-4111-8111-111111111101',
          product_name: 'Sun-Dried Organic Seedless Tamarind',
          variant_label: '1kg',
          sku: 'TAM-1KG',
          quantity: 1,
          unit_price_inr: 549,
          line_total_inr: 549,
        },
      ],
      subtotal_inr: 848,
      shipping_inr: 0,
      total_inr: 848,
      payment_provider: 'razorpay',
      payment_status: 'paid',
      payment_order_id: 'order_demo_rzp_001',
      payment_id: 'pay_demo_rzp_001',
      order_status: 'confirmed',
      utm_source: 'instagram',
      utm_medium: 'reels',
      utm_campaign: 'tamarind_harvest_reel',
      created_at: new Date().toISOString(),
    },
  ],
]);

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  customer_email: z.string().trim().email('Please enter a valid email address'),
  customer_phone: z.string().trim().min(8, 'Phone number must be at least 8 digits').max(30),
  shipping_address: z.object({
    line1: z.string().trim().min(3, 'Delivery address must be at least 3 characters'),
    line2: z.string().trim().optional().default(''),
    alternate_phone: z
      .string()
      .trim()
      .max(30)
      .refine((v) => v === '' || v.length >= 8, 'Alternative phone must be at least 8 digits')
      .optional()
      .default(''),
    city: z.string().trim().min(2, 'Please select or enter a city'),
    state: z.string().trim().min(2, 'Please select a state'),
    postal_code: z.string().trim().min(4, 'PIN code must be at least 4 characters').max(12),
    country: z.string().trim().default('India'),
  }),
  items: z
    .array(
      z.object({
        slug: z.string().min(1),
        variant_sku: z.string().optional(),
        quantity: z.number().int().min(1).max(25),
      }),
    )
    .min(1, 'Cart cannot be empty'),
  // Online payments ONLY (COD intentionally disabled for now)
  payment_provider: z.enum(['razorpay', 'stripe']),
  utm: z
    .object({
      utm_source: z.string().optional().nullable(),
      utm_medium: z.string().optional().nullable(),
      utm_campaign: z.string().optional().nullable(),
      utm_content: z.string().optional().nullable(),
    })
    .optional(),
});

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TAM-${datePart}-${randPart}`;
}

ordersRouter.post('/checkout', async (req, res, next) => {
  try {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      const reasons = parsed.error.issues.map((i) => i.message).join(' • ');
      res.status(400).json({
        error: reasons || 'Invalid checkout data',
        details: parsed.error.flatten(),
      });
      return;
    }

    const { customer_name, customer_email, customer_phone, shipping_address, items, payment_provider, utm } =
      parsed.data;

    const { data: catalog } = await listProducts();
    const productMap = new Map(catalog.map((p) => [p.slug, p]));

    const lineItems: InMemoryOrder['items'] = [];
    let subtotal = 0;

    for (const item of items) {
      const product = productMap.get(item.slug);
      if (!product) {
        res.status(400).json({ error: `Product not found or unavailable: ${item.slug}` });
        return;
      }

      const matchedVariant = item.variant_sku
        ? product.variants?.find((v) => v.sku === item.variant_sku)
        : product.variants?.find((v) => v.is_default) ?? product.variants?.[0];

      const unitPrice = matchedVariant ? matchedVariant.price_inr : product.price_inr;
      const availableStock = matchedVariant ? matchedVariant.stock_qty : product.stock_qty;
      const variantLabel = matchedVariant ? matchedVariant.label : product.weight_label;
      const sku = matchedVariant ? matchedVariant.sku : product.sku;

      if (availableStock < item.quantity) {
        res.status(400).json({ error: `Insufficient stock for ${product.name} (${variantLabel})` });
        return;
      }
      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      subtotal += lineTotal;
      lineItems.push({
        product_id: product.id,
        product_name: product.name,
        variant_label: variantLabel,
        sku,
        quantity: item.quantity,
        unit_price_inr: unitPrice,
        line_total_inr: lineTotal,
      });
    }

    // Compute live courier shipping charge server-side via Shiprocket (with safe zone/weight fallback)
    const shippingQuote = await getShiprocketShippingQuote({
      deliveryPincode: shipping_address.postal_code,
      state: shipping_address.state,
      items: lineItems.map((li) => ({
        variant_label: li.variant_label,
        sku: li.sku,
        quantity: li.quantity,
      })),
    });
    const shipping = shippingQuote.shipping_inr;
    const total = Number((subtotal + shipping).toFixed(2));
    const orderNumber = generateOrderNumber();

    const shippingAddressWithQuote = {
      ...shipping_address,
      _shipping_quote: shippingQuote,
    };

    // Create gateway order / payment intent
    let paymentMode: 'live' | 'sandbox' = 'sandbox';
    let paymentOrderId = `sandbox_${payment_provider}_${crypto.randomBytes(6).toString('hex')}`;
    let clientKey: string | null = null;

    if (payment_provider === 'razorpay' && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
      const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(total * 100), // paise
          currency: 'INR',
          receipt: orderNumber,
        }),
      });
      if (!rzpRes.ok) {
        const errBody = await rzpRes.text();
        res.status(502).json({ error: 'Razorpay order creation failed', details: errBody });
        return;
      }
      const rzpOrder = (await rzpRes.json()) as { id: string };
      paymentOrderId = rzpOrder.id;
      clientKey = env.RAZORPAY_KEY_ID;
      paymentMode = 'live';
    } else if (payment_provider === 'stripe' && env.STRIPE_SECRET_KEY) {
      const params = new URLSearchParams({
        amount: String(Math.round(total * 100)),
        currency: 'inr',
        'metadata[order_number]': orderNumber,
      });
      const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      if (!stripeRes.ok) {
        const errBody = await stripeRes.text();
        res.status(502).json({ error: 'Stripe PaymentIntent creation failed', details: errBody });
        return;
      }
      const intent = (await stripeRes.json()) as { id: string; client_secret: string };
      paymentOrderId = intent.id;
      clientKey = intent.client_secret;
      paymentMode = 'live';
    }

    const orderRecord: InMemoryOrder = {
      order_number: orderNumber,
      customer_name,
      customer_email,
      customer_phone,
      shipping_address,
      items: lineItems,
      subtotal_inr: subtotal,
      shipping_inr: shipping,
      total_inr: total,
      payment_provider,
      payment_status: 'pending',
      payment_order_id: paymentOrderId,
      order_status: 'created',
      utm_source: utm?.utm_source ?? null,
      utm_medium: utm?.utm_medium ?? null,
      utm_campaign: utm?.utm_campaign ?? null,
      created_at: new Date().toISOString(),
    };

    let persistedInSupabase = false;
    if (supabaseAdmin) {
      const { data: insertedOrder, error: orderErr } = await supabaseAdmin
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_name,
          customer_email,
          customer_phone,
          shipping_address: shippingAddressWithQuote,
          subtotal_inr: subtotal,
          shipping_inr: shipping,
          total_inr: total,
          payment_provider,
          payment_status: 'pending',
          payment_order_id: paymentOrderId,
          order_status: 'created',
          utm_source: utm?.utm_source ?? null,
          utm_medium: utm?.utm_medium ?? null,
          utm_campaign: utm?.utm_campaign ?? null,
          utm_content: utm?.utm_content ?? null,
        })
        .select('id')
        .single();

      if (orderErr) {
        console.error('[Supabase Order Insert Error]', orderErr);
      }

      if (!orderErr && insertedOrder) {
        persistedInSupabase = true;
        await supabaseAdmin.from('order_items').insert(
          lineItems.map((li) => ({
            order_id: insertedOrder.id,
            product_id: li.product_id,
            product_name: li.product_name,
            variant_label: li.variant_label,
            sku: li.sku,
            quantity: li.quantity,
            unit_price_inr: li.unit_price_inr,
            line_total_inr: li.line_total_inr,
          })),
        );
      }
    }

    if (!persistedInSupabase) {
      inMemoryOrders.set(orderNumber, orderRecord);
    }

    res.status(201).json({
      order_number: orderNumber,
      payment_provider,
      payment_mode: paymentMode,
      payment_order_id: paymentOrderId,
      client_key: clientKey,
      amount_inr: total,
      subtotal_inr: subtotal,
      shipping_inr: shipping,
      currency: 'INR',
      cod_enabled: false,
    });
  } catch (err) {
    next(err);
  }
});

const verifySchema = z.object({
  order_number: z.string().min(1),
  payment_provider: z.enum(['razorpay', 'stripe']),
  payment_id: z.string().min(1),
  payment_order_id: z.string().min(1),
  signature: z.string().optional(),
});

ordersRouter.post('/verify-payment', async (req, res, next) => {
  try {
    const parsed = verifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid verification payload', details: parsed.error.flatten() });
      return;
    }

    const { order_number, payment_provider, payment_id, payment_order_id, signature } = parsed.data;
    const isSandboxOrder = payment_order_id.startsWith('sandbox_');

    if (!isSandboxOrder && payment_provider === 'razorpay') {
      if (!env.RAZORPAY_KEY_SECRET || !signature) {
        res.status(400).json({ error: 'Missing Razorpay signature verification parameters' });
        return;
      }
      const expectedSignature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${payment_order_id}|${payment_id}`)
        .digest('hex');

      if (expectedSignature !== signature) {
        res.status(400).json({ error: 'Invalid Razorpay payment signature' });
        return;
      }
    }

    const memOrder = inMemoryOrders.get(order_number);
    if (memOrder) {
      memOrder.payment_status = 'paid';
      memOrder.payment_id = payment_id;
      memOrder.order_status = 'confirmed';
    }

    if (supabaseAdmin) {
      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'paid',
          payment_id,
          order_status: 'confirmed',
        })
        .eq('order_number', order_number);
    }

    // Build payload from memory or Supabase and send Email + WhatsApp intimation
    let notifyPayload: NotificationOrderPayload | null = memOrder
      ? {
          order_number: memOrder.order_number,
          customer_name: memOrder.customer_name,
          customer_email: memOrder.customer_email,
          customer_phone: memOrder.customer_phone,
          total_inr: memOrder.total_inr,
          order_status: 'confirmed',
          payment_status: 'paid',
          shipping_address: memOrder.shipping_address,
          items: memOrder.items,
        }
      : null;

    if (!notifyPayload && supabaseAdmin) {
      const { data: dbOrder } = await supabaseAdmin
        .from('orders')
        .select('order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, shipping_address, order_items(product_name, variant_label, quantity, line_total_inr)')
        .eq('order_number', order_number)
        .maybeSingle();
      if (dbOrder) {
        notifyPayload = {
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
      }
    }

    const notifications = notifyPayload
      ? await notifyOrderConfirmed(notifyPayload)
      : { email_customer: false, email_owner: false, webhook: false, sent_at: new Date().toISOString() };

    if (supabaseAdmin && notifyPayload) {
      const currentAddr =
        notifyPayload.shipping_address && typeof notifyPayload.shipping_address === 'object'
          ? (notifyPayload.shipping_address as Record<string, unknown>)
          : {};
      await supabaseAdmin
        .from('orders')
        .update({ shipping_address: { ...currentAddr, _notifications: notifications } })
        .eq('order_number', order_number);
    }

    // Best-effort auto-push to Shiprocket (re-reads latest shipping_address, never overwrites _notifications)
    if (supabaseAdmin && !isSandboxOrder) {
      void syncOrderToShiprocket(order_number);
    }

    res.json({
      verified: true,
      order_number,
      payment_status: 'paid',
      order_status: 'confirmed',
      mode: isSandboxOrder ? 'sandbox' : 'live',
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Razorpay Server-to-Server Webhook (payment.captured / order.paid / payment.failed)
 * Guarantees orders are confirmed even if the customer closes their browser right after paying.
 */
ordersRouter.post('/razorpay-webhook', async (req, res, next) => {
  try {
    const signature = req.header('x-razorpay-signature') || '';
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured' });
      return;
    }

    const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
    const payloadString = rawBody ? rawBody.toString('utf8') : JSON.stringify(req.body);
    const expectedSig = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(payloadString)
      .digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(400).json({ error: 'Invalid webhook signature' });
      return;
    }

    const eventName = String(req.body?.event || '');
    const paymentEntity = req.body?.payload?.payment?.entity as
      | { id?: string; order_id?: string; notes?: { order_number?: string } }
      | undefined;
    const orderEntity = req.body?.payload?.order?.entity as
      | { id?: string; receipt?: string }
      | undefined;

    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || '';
    const razorpayPaymentId = paymentEntity?.id || '';

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      if (razorpayOrderId) {
        for (const ord of inMemoryOrders.values()) {
          if (ord.payment_order_id === razorpayOrderId) {
            ord.payment_status = 'paid';
            if (razorpayPaymentId) ord.payment_id = razorpayPaymentId;
            ord.order_status = 'confirmed';
          }
        }

        if (supabaseAdmin) {
          const { data: updatedOrder } = await supabaseAdmin
            .from('orders')
            .update({
              payment_status: 'paid',
              ...(razorpayPaymentId ? { payment_id: razorpayPaymentId } : {}),
              order_status: 'confirmed',
            })
            .eq('payment_order_id', razorpayOrderId)
            .select('order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, shipping_address, order_items(product_name, variant_label, quantity, line_total_inr)')
            .maybeSingle();

          if (updatedOrder) {
            const currentAddr =
              updatedOrder.shipping_address && typeof updatedOrder.shipping_address === 'object'
                ? (updatedOrder.shipping_address as Record<string, unknown>)
                : {};
            const prevNotif = currentAddr._notifications as { email_customer?: boolean } | undefined;
            if (!prevNotif?.email_customer) {
              const notifications = await notifyOrderConfirmed({
                order_number: updatedOrder.order_number,
                customer_name: updatedOrder.customer_name,
                customer_email: updatedOrder.customer_email,
                customer_phone: updatedOrder.customer_phone,
                total_inr: Number(updatedOrder.total_inr),
                order_status: updatedOrder.order_status,
                payment_status: updatedOrder.payment_status,
                shipping_address: updatedOrder.shipping_address as NotificationOrderPayload['shipping_address'],
                items: (updatedOrder.order_items as NotificationOrderPayload['items']) ?? [],
              });
              await supabaseAdmin
                .from('orders')
                .update({ shipping_address: { ...currentAddr, _notifications: notifications } })
                .eq('order_number', updatedOrder.order_number);
            }
            // Auto-push to Shiprocket (duplicate-safe inside syncOrderToShiprocket)
            void syncOrderToShiprocket(updatedOrder.order_number);
          }
        }
      }
    } else if (eventName === 'payment.failed' && razorpayOrderId) {
      if (supabaseAdmin) {
        await supabaseAdmin
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('payment_order_id', razorpayOrderId)
          .eq('payment_status', 'pending');
      }
    }

    res.json({ received: true, event: eventName });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/track/:orderNumber', async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    if (!orderNumber) {
      res.status(400).json({ error: 'Order number is required' });
      return;
    }

    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('orders')
        .select('order_number, order_status, payment_status, payment_provider, subtotal_inr, shipping_inr, total_inr, shipping_address, created_at, updated_at, order_items(product_name, variant_label, quantity, line_total_inr)')
        .eq('order_number', orderNumber)
        .maybeSingle();

      if (!error && data) {
        const addr = (data.shipping_address ?? {}) as Record<string, unknown>;
        const tracking = (addr._tracking ?? null) as {
          courier?: string;
          tracking_number?: string;
          tracking_url?: string;
        } | null;
        const refund = (addr._refund ?? null) as {
          refund_id?: string;
          amount_inr?: number;
          is_partial?: boolean;
          reason?: string;
          mode?: string;
          refunded_at?: string;
        } | null;
        const cancelRequest = (addr._cancel_request ?? null) as {
          reason?: string;
          requested_at?: string;
          status?: string;
        } | null;

        res.json({
          order: {
            order_number: data.order_number,
            order_status: data.order_status,
            payment_status: data.payment_status,
            payment_provider: data.payment_provider,
            subtotal_inr: Number(data.subtotal_inr),
            shipping_inr: Number(data.shipping_inr),
            total_inr: Number(data.total_inr),
            city: String(addr.city || ''),
            state: String(addr.state || ''),
            area: String(addr.line2 || ''),
            tracking,
            refund,
            cancel_request: cancelRequest,
            items: data.order_items ?? [],
            created_at: data.created_at,
            updated_at: data.updated_at,
          },
          source: 'supabase',
        });
        return;
      }

      if (!error && !data) {
        res.status(404).json({ error: `Order "${orderNumber}" not found. Please check your Order ID.` });
        return;
      }
    }

    const memOrder = inMemoryOrders.get(orderNumber);
    if (!memOrder) {
      res.status(404).json({ error: `Order "${orderNumber}" not found. Please check your Order ID.` });
      return;
    }

    res.json({
      order: {
        order_number: memOrder.order_number,
        order_status: memOrder.order_status,
        payment_status: memOrder.payment_status,
        payment_provider: memOrder.payment_provider,
        subtotal_inr: memOrder.subtotal_inr,
        shipping_inr: memOrder.shipping_inr,
        total_inr: memOrder.total_inr,
        city: memOrder.shipping_address?.city || '',
        state: memOrder.shipping_address?.state || '',
        area: memOrder.shipping_address?.line2 || '',
        tracking: null,
        refund: null,
        cancel_request: null,
        items: memOrder.items.map((i) => ({
          product_name: i.product_name,
          variant_label: i.variant_label,
          quantity: i.quantity,
          line_total_inr: i.line_total_inr,
        })),
        created_at: memOrder.created_at,
        updated_at: memOrder.created_at,
      },
      source: 'memory',
    });
  } catch (err) {
    next(err);
  }
});

const cancelRequestSchema = z.object({
  order_number: z.string().trim().min(3),
  phone: z.string().trim().min(8, 'Enter the phone number used during checkout'),
  reason: z.string().trim().max(300).optional().default(''),
});

ordersRouter.post('/request-cancel', async (req, res, next) => {
  try {
    const parsed = cancelRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join(' • ') });
      return;
    }

    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const orderNumber = parsed.data.order_number.toUpperCase();
    const { data: dbOrder, error } = await supabaseAdmin
      .from('orders')
      .select(
        'order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, shipping_address',
      )
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error || !dbOrder) {
      res.status(404).json({ error: `Order ${orderNumber} not found` });
      return;
    }

    // Verify phone number matches order owner (last 10 digits)
    const providedDigits = parsed.data.phone.replace(/\D/g, '').slice(-10);
    const storedDigits = String(dbOrder.customer_phone || '').replace(/\D/g, '').slice(-10);
    if (providedDigits.length < 8 || providedDigits !== storedDigits) {
      res.status(403).json({ error: 'Phone number does not match this order.' });
      return;
    }

    if (['packed', 'shipped', 'delivered', 'cancelled'].includes(dbOrder.order_status)) {
      res.status(400).json({
        error:
          dbOrder.order_status === 'cancelled'
            ? 'This order is already cancelled.'
            : `Order is already "${dbOrder.order_status}" and cannot be cancelled online. Please contact us on WhatsApp.`,
      });
      return;
    }

    const currentAddress =
      dbOrder.shipping_address && typeof dbOrder.shipping_address === 'object'
        ? (dbOrder.shipping_address as Record<string, unknown>)
        : {};

    const cancelRequest = {
      reason: parsed.data.reason || 'Customer requested cancellation',
      requested_at: new Date().toISOString(),
      status: 'pending',
    };

    const { error: updateErr } = await supabaseAdmin
      .from('orders')
      .update({
        shipping_address: {
          ...currentAddress,
          _cancel_request: cancelRequest,
        },
      })
      .eq('order_number', orderNumber);

    if (updateErr) {
      res.status(500).json({ error: updateErr.message });
      return;
    }

    void notifyCancelRequested(
      {
        order_number: dbOrder.order_number,
        customer_name: dbOrder.customer_name,
        customer_email: dbOrder.customer_email,
        customer_phone: dbOrder.customer_phone,
        total_inr: Number(dbOrder.total_inr),
        order_status: dbOrder.order_status,
        payment_status: dbOrder.payment_status,
        shipping_address: dbOrder.shipping_address as NotificationOrderPayload['shipping_address'],
      },
      cancelRequest.reason,
    );

    res.json({ requested: true, order_number: orderNumber, cancel_request: cancelRequest });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/:orderNumber', async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber;
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('orders')
        .select('*, order_items(*)')
        .eq('order_number', orderNumber)
        .maybeSingle();
      if (!error && data) {
        res.json({ order: data, source: 'supabase' });
        return;
      }
      if (!error && !data) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
    }
    const memOrder = inMemoryOrders.get(orderNumber);
    if (!memOrder) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json({ order: memOrder, source: 'memory' });
  } catch (err) {
    next(err);
  }
});
