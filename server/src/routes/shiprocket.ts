import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { notifyOrderStatusUpdated, type NotificationOrderPayload } from '../services/notificationService.js';
import {
  getShiprocketShippingQuote,
  mapShiprocketStatus,
  type ShiprocketMeta,
} from '../services/shiprocketService.js';

export const shiprocketRouter = Router();

const shippingQuoteSchema = z.object({
  delivery_pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  state: z.string().trim().optional().default(''),
  items: z
    .array(
      z.object({
        sku: z.string().optional().default(''),
        variant_label: z.string().optional().default(''),
        quantity: z.number().int().min(1).max(25),
      }),
    )
    .min(1),
});

shiprocketRouter.post('/quote', async (req, res, next) => {
  try {
    const parsed = shippingQuoteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join(' • ') });
      return;
    }

    const quote = await getShiprocketShippingQuote({
      deliveryPincode: parsed.data.delivery_pincode,
      state: parsed.data.state,
      items: parsed.data.items,
    });
    res.json(quote);
  } catch (err) {
    next(err);
  }
});

/**
 * Shiprocket Tracking Webhook
 * Configure in Shiprocket Panel -> Settings -> API -> Webhooks
 * URL: https://<your-api>/api/courier/webhook  (avoids restricted "shiprocket" keyword)
 * Header: x-api-key OR Authorization = <SHIPROCKET_WEBHOOK_SECRET> (optional "Bearer " prefix supported)
 */
shiprocketRouter.post('/webhook', async (req, res, next) => {
  try {
    const configuredSecret = env.SHIPROCKET_WEBHOOK_SECRET.trim();
    if (!configuredSecret) {
      res.status(503).json({ error: 'SHIPROCKET_WEBHOOK_SECRET not configured' });
      return;
    }

    const rawAuthHeader = (
      req.header('x-api-key') ||
      req.header('authorization') ||
      ''
    ).trim();
    const providedKey = rawAuthHeader.replace(/^Bearer\s+/i, '').trim();
    const provBuf = Buffer.from(providedKey);
    const expBuf = Buffer.from(configuredSecret);
    if (provBuf.length !== expBuf.length || !crypto.timingSafeEqual(provBuf, expBuf)) {
      res.status(401).json({ error: 'Invalid Shiprocket webhook token' });
      return;
    }

    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Supabase not configured' });
      return;
    }

    const body = (req.body ?? {}) as {
      order_id?: string | number;
      sr_order_id?: string | number;
      shipment_id?: string | number;
      awb?: string;
      courier_name?: string;
      current_status?: string;
      shipment_status?: string;
      edd?: string;
    };

    const orderNumber = String(body.order_id ?? '').trim().toUpperCase();
    if (!orderNumber) {
      // Acknowledge empty test pings cleanly
      res.json({ received: true, ignored: 'missing_order_id' });
      return;
    }

    const { data: existing, error } = await supabaseAdmin
      .from('orders')
      .select(
        'order_number, customer_name, customer_email, customer_phone, total_inr, order_status, payment_status, shipping_address',
      )
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error || !existing) {
      res.json({ received: true, ignored: 'order_not_found', order_number: orderNumber });
      return;
    }

    const currentAddr =
      existing.shipping_address && typeof existing.shipping_address === 'object'
        ? (existing.shipping_address as Record<string, unknown>)
        : {};
    const prevSr =
      currentAddr._shiprocket && typeof currentAddr._shiprocket === 'object'
        ? (currentAddr._shiprocket as ShiprocketMeta)
        : {};
    const prevTracking =
      currentAddr._tracking && typeof currentAddr._tracking === 'object'
        ? (currentAddr._tracking as Record<string, string>)
        : {};

    const rawStatus = String(body.current_status || body.shipment_status || '').trim();
    const mappedStatus = mapShiprocketStatus(rawStatus);
    const awb = String(body.awb ?? prevSr.awb_code ?? prevTracking.tracking_number ?? '').trim();
    const courier = String(
      body.courier_name ?? prevSr.courier_name ?? prevTracking.courier ?? '',
    ).trim();

    const nextSr: ShiprocketMeta = {
      ...prevSr,
      sr_order_id: body.sr_order_id ?? prevSr.sr_order_id,
      shipment_id: body.shipment_id ?? prevSr.shipment_id,
      awb_code: awb || undefined,
      courier_name: courier || undefined,
      status: rawStatus || prevSr.status,
      edd: body.edd || prevSr.edd,
      updated_at: new Date().toISOString(),
      error: undefined,
    };

    const nextAddr: Record<string, unknown> = {
      ...currentAddr,
      _shiprocket: nextSr,
      _tracking: {
        courier: courier || 'Shiprocket',
        tracking_number: awb,
        tracking_url: awb
          ? `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`
          : prevTracking.tracking_url || '',
      },
    };

    // Never downgrade a delivered order back to packed/shipped
    let nextOrderStatus = String(existing.order_status);
    if (mappedStatus && !(existing.order_status === 'delivered' && mappedStatus !== 'delivered')) {
      nextOrderStatus = mappedStatus;
    }

    const statusChanged = nextOrderStatus !== existing.order_status;

    const { error: updateErr } = await supabaseAdmin
      .from('orders')
      .update({
        order_status: nextOrderStatus,
        shipping_address: nextAddr,
      })
      .eq('order_number', orderNumber);

    if (updateErr) {
      res.status(500).json({ error: updateErr.message });
      return;
    }

    if (statusChanged && ['packed', 'shipped', 'delivered', 'cancelled'].includes(nextOrderStatus)) {
      await notifyOrderStatusUpdated({
        order_number: existing.order_number,
        customer_name: existing.customer_name,
        customer_email: existing.customer_email,
        customer_phone: existing.customer_phone,
        total_inr: Number(existing.total_inr),
        order_status: nextOrderStatus,
        payment_status: existing.payment_status,
        shipping_address: nextAddr as NotificationOrderPayload['shipping_address'],
      });
    }

    res.json({
      received: true,
      updated: true,
      order_number: orderNumber,
      order_status: nextOrderStatus,
      status_changed: statusChanged,
    });
  } catch (err) {
    next(err);
  }
});
