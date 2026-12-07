import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { listProducts } from '../services/catalogService.js';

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

const inMemoryOrders = new Map<string, InMemoryOrder>();

const checkoutSchema = z.object({
  customer_name: z.string().min(2).max(120),
  customer_email: z.string().email(),
  customer_phone: z.string().min(8).max(20),
  shipping_address: z.object({
    line1: z.string().min(4),
    line2: z.string().optional().default(''),
    city: z.string().min(2),
    state: z.string().min(2),
    postal_code: z.string().min(4).max(12),
    country: z.string().default('India'),
  }),
  items: z
    .array(
      z.object({
        slug: z.string().min(1),
        variant_sku: z.string().optional(),
        quantity: z.number().int().min(1).max(25),
      }),
    )
    .min(1),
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
      res.status(400).json({ error: 'Invalid checkout data', details: parsed.error.flatten() });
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

    // Free shipping over ₹799, flat ₹69 otherwise
    const shipping = subtotal >= 799 ? 0 : 69;
    const total = Number((subtotal + shipping).toFixed(2));
    const orderNumber = generateOrderNumber();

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

    inMemoryOrders.set(orderNumber, orderRecord);

    if (supabaseAdmin) {
      const { data: insertedOrder, error: orderErr } = await supabaseAdmin
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_name,
          customer_email,
          customer_phone,
          shipping_address,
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

      if (!orderErr && insertedOrder) {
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

    res.json({
      verified: true,
      order_number,
      payment_status: 'paid',
      order_status: 'confirmed',
      mode: isSandboxOrder ? 'sandbox' : 'live',
    });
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
