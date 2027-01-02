import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';

const SHIPROCKET_BASE_URL = 'https://apiv2.shiprocket.in/v1/external';
const TOKEN_TTL_MS = 9 * 24 * 60 * 60 * 1000; // Shiprocket tokens last 10 days; refresh after 9
const QUOTE_CACHE_TTL_MS = 5 * 60 * 1000; // Cache PIN rate quotes for 5 minutes

let cachedToken: { value: string; expiresAt: number } | null = null;
const quoteCache = new Map<string, { expiresAt: number; quote: ShippingQuote }>();

export interface ShippingQuote {
  shipping_inr: number;
  courier_name: string | null;
  courier_company_id: number | null;
  etd: string | null;
  estimated_delivery_days: string | null;
  weight_kg: number;
  pickup_pincode: string;
  delivery_pincode: string;
  source: 'shiprocket_live' | 'fallback';
}

export interface ShiprocketMeta {
  sr_order_id?: number | string;
  shipment_id?: number | string;
  awb_code?: string;
  courier_name?: string;
  status?: string;
  edd?: string;
  synced_at?: string;
  updated_at?: string;
  error?: string;
}

export interface ShiprocketSyncResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
  shiprocket?: ShiprocketMeta;
}

export function isShiprocketConfigured(): boolean {
  return Boolean(env.SHIPROCKET_EMAIL.trim() && env.SHIPROCKET_PASSWORD.trim());
}

async function getShiprocketToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.value;
  }

  const email = env.SHIPROCKET_EMAIL.trim();
  const password = env.SHIPROCKET_PASSWORD.trim();
  if (!email || !password) {
    throw new Error('Shiprocket credentials (SHIPROCKET_EMAIL / SHIPROCKET_PASSWORD) not configured');
  }

  const res = await fetch(`${SHIPROCKET_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(15000),
  });

  const body = (await res.json().catch(() => ({}))) as { token?: string; message?: string };
  if (!res.ok || !body.token) {
    throw new Error(body.message || `Shiprocket auth failed (${res.status})`);
  }

  cachedToken = { value: body.token, expiresAt: Date.now() + TOKEN_TTL_MS };
  return body.token;
}

async function shiprocketFetch<T>(
  path: string,
  init: RequestInit = {},
  retryOn401 = true,
): Promise<{ status: number; data: T }> {
  const token = await getShiprocketToken(false);
  const res = await fetch(`${SHIPROCKET_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20000),
  });

  if (res.status === 401 && retryOn401) {
    cachedToken = null;
    const freshToken = await getShiprocketToken(true);
    const retryRes = await fetch(`${SHIPROCKET_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freshToken}`,
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(20000),
    });
    const retryData = (await retryRes.json().catch(() => ({}))) as T;
    return { status: retryRes.status, data: retryData };
  }

  const data = (await res.json().catch(() => ({}))) as T;
  return { status: res.status, data };
}

function parseUnitWeightKg(label: string, sku: string): number {
  const hay = `${label} ${sku}`.toLowerCase();
  const kgMatch = hay.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (kgMatch) return Number(kgMatch[1]);
  const gMatch = hay.match(/(\d+(?:\.\d+)?)\s*g/);
  if (gMatch) return Number(gMatch[1]) / 1000;
  return 0.25;
}

export function calculateOrderWeightKg(
  items: Array<{ variant_label?: string; sku?: string; quantity?: number }>,
): number {
  let total = 0;
  for (const item of items) {
    const qty = Math.max(1, Number(item.quantity ?? 1));
    total += parseUnitWeightKg(String(item.variant_label ?? ''), String(item.sku ?? '')) * qty;
  }
  // Add modest packaging buffer (50g) and enforce minimum 0.30kg slab
  const withPackaging = Math.max(0.3, total + 0.05);
  return Number(withPackaging.toFixed(2));
}

function calculatePackageDims(weightKg: number): { length: number; breadth: number; height: number } {
  if (weightKg <= 0.6) return { length: 22, breadth: 16, height: 5 };
  if (weightKg <= 1.2) return { length: 25, breadth: 20, height: 8 };
  return { length: 30, breadth: 22, height: 12 };
}

function splitCustomerName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Customer', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function formatShiprocketDate(isoDate?: string): string {
  const dt = isoDate ? new Date(isoDate) : new Date();
  const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(safe);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

export function mapShiprocketStatus(
  rawStatus?: string | null,
): 'packed' | 'shipped' | 'delivered' | 'cancelled' | null {
  const s = String(rawStatus ?? '')
    .trim()
    .toUpperCase();
  if (!s) return null;

  if (s === 'DELIVERED') return 'delivered';
  if (s === 'CANCELED' || s === 'CANCELLED') return 'cancelled';
  if (
    s.includes('RTO') ||
    s.includes('LOST') ||
    s.includes('DAMAGED') ||
    s.includes('UNDELIVERED')
  ) {
    // Keep current status & log exact status string inside _shiprocket.status
    return null;
  }
  if (
    s === 'SHIPPED' ||
    s === 'PICKED UP' ||
    s === 'PICKEDUP' ||
    s.includes('IN TRANSIT') ||
    s.includes('OUT FOR DELIVERY') ||
    s.includes('REACHED AT DESTINATION') ||
    s === 'IN_TRANSIT'
  ) {
    return 'shipped';
  }
  if (
    s === 'AWB ASSIGNED' ||
    s === 'READY TO SHIP' ||
    s === 'PICKUP SCHEDULED' ||
    s === 'PICKUP GENERATED' ||
    s === 'MANIFESTED' ||
    s === 'LABEL GENERATED' ||
    s === 'PACKED'
  ) {
    return 'packed';
  }
  return null;
}

export function estimateFallbackShippingInr(state: string | undefined, weightKg: number): number {
  const s = String(state || '').trim().toLowerCase();
  const extraHalfKgSteps = weightKg > 1.2 ? Math.ceil(weightKg - 1.2) : 0;

  if (s === 'tamil nadu' || s === 'puducherry' || s === 'pondicherry') {
    if (weightKg <= 0.6) return 50;
    if (weightKg <= 1.2) return 70;
    return 70 + extraHalfKgSteps * 35;
  }
  if (['karnataka', 'kerala', 'andhra pradesh', 'telangana'].includes(s)) {
    if (weightKg <= 0.6) return 65;
    if (weightKg <= 1.2) return 90;
    return 90 + extraHalfKgSteps * 45;
  }
  if (weightKg <= 0.6) return 80;
  if (weightKg <= 1.2) return 115;
  return 115 + extraHalfKgSteps * 55;
}

export async function getShiprocketShippingQuote(input: {
  deliveryPincode: string;
  state?: string;
  items: Array<{ variant_label?: string; sku?: string; quantity?: number }>;
}): Promise<ShippingQuote> {
  const pickupPincode = (env.SHIPROCKET_PICKUP_PINCODE || '624306').replace(/\D/g, '').slice(0, 6) || '624306';
  const deliveryPincode = String(input.deliveryPincode || '').replace(/\D/g, '').slice(0, 6);
  const weightKg = calculateOrderWeightKg(input.items);

  const fallbackQuote = (): ShippingQuote => ({
    shipping_inr: estimateFallbackShippingInr(input.state, weightKg),
    courier_name: null,
    courier_company_id: null,
    etd: null,
    estimated_delivery_days: null,
    weight_kg: weightKg,
    pickup_pincode: pickupPincode,
    delivery_pincode: deliveryPincode,
    source: 'fallback',
  });

  if (deliveryPincode.length !== 6 || !isShiprocketConfigured()) {
    return fallbackQuote();
  }

  const cacheKey = `${pickupPincode}:${deliveryPincode}:${weightKg}`;
  const cached = quoteCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.quote;
  }

  try {
    const qs = new URLSearchParams({
      pickup_postcode: pickupPincode,
      delivery_postcode: deliveryPincode,
      weight: String(weightKg),
      cod: '0',
    });

    const { status, data } = await shiprocketFetch<{
      data?: {
        available_courier_companies?: Array<{
          courier_company_id?: number;
          courier_name?: string;
          rate?: number | string;
          etd?: string;
          estimated_delivery_days?: string | number;
        }>;
      };
    }>(`/courier/serviceability/?${qs.toString()}`, { method: 'GET' });

    if (status < 200 || status >= 300) {
      return fallbackQuote();
    }

    const couriers = (data?.data?.available_courier_companies ?? [])
      .map((c) => ({
        id: c.courier_company_id ?? null,
        name: c.courier_name ? String(c.courier_name) : null,
        rate: Number(c.rate ?? 0),
        etd: c.etd ? String(c.etd) : null,
        days: c.estimated_delivery_days != null ? String(c.estimated_delivery_days) : null,
      }))
      .filter((c) => Number.isFinite(c.rate) && c.rate > 0)
      .sort((a, b) => a.rate - b.rate);

    if (couriers.length === 0) {
      return fallbackQuote();
    }

    const cheapest = couriers[0];
    const quote: ShippingQuote = {
      shipping_inr: Math.ceil(cheapest.rate),
      courier_name: cheapest.name,
      courier_company_id: cheapest.id,
      etd: cheapest.etd,
      estimated_delivery_days: cheapest.days,
      weight_kg: weightKg,
      pickup_pincode: pickupPincode,
      delivery_pincode: deliveryPincode,
      source: 'shiprocket_live',
    };

    quoteCache.set(cacheKey, { expiresAt: Date.now() + QUOTE_CACHE_TTL_MS, quote });
    return quote;
  } catch (err) {
    console.warn('[Shiprocket Rate Quote Fallback]', deliveryPincode, err instanceof Error ? err.message : err);
    return fallbackQuote();
  }
}

export async function syncOrderToShiprocket(orderNumber: string): Promise<ShiprocketSyncResult> {
  if (!isShiprocketConfigured()) {
    return { ok: false, skipped: true, reason: 'Shiprocket not configured' };
  }
  if (!supabaseAdmin) {
    return { ok: false, skipped: true, reason: 'Supabase not configured' };
  }

  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .select(
      'order_number, customer_name, customer_email, customer_phone, shipping_address, subtotal_inr, total_inr, payment_status, order_status, created_at, order_items(product_name, variant_label, sku, quantity, unit_price_inr, line_total_inr)',
    )
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (error || !order) {
    return { ok: false, error: error?.message || `Order ${orderNumber} not found` };
  }

  const currentAddr =
    order.shipping_address && typeof order.shipping_address === 'object'
      ? (order.shipping_address as Record<string, unknown>)
      : {};
  const existingSr =
    currentAddr._shiprocket && typeof currentAddr._shiprocket === 'object'
      ? (currentAddr._shiprocket as ShiprocketMeta)
      : null;

  if (existingSr?.sr_order_id) {
    return { ok: true, skipped: true, reason: 'Already synced', shiprocket: existingSr };
  }
  if (order.payment_status !== 'paid') {
    return { ok: false, skipped: true, reason: 'Order is not paid yet' };
  }
  if (order.order_status === 'cancelled') {
    return { ok: false, skipped: true, reason: 'Order is cancelled' };
  }

  const items = Array.isArray(order.order_items)
    ? (order.order_items as Array<{
        product_name?: string;
        variant_label?: string;
        sku?: string;
        quantity?: number;
        unit_price_inr?: number;
        line_total_inr?: number;
      }>)
    : [];

  const { firstName, lastName } = splitCustomerName(String(order.customer_name || 'Customer'));
  const phone = normalizeIndianPhone(String(order.customer_phone || ''));
  const weightKg = calculateOrderWeightKg(items);
  const dims = calculatePackageDims(weightKg);

  const payload = {
    order_id: order.order_number,
    order_date: formatShiprocketDate(String(order.created_at || '')),
    pickup_location: env.SHIPROCKET_PICKUP_LOCATION.trim() || 'Primary',
    comment: env.BRAND_NAME,
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: String(currentAddr.line1 || ''),
    billing_address_2: String(currentAddr.line2 || ''),
    billing_city: String(currentAddr.city || ''),
    billing_pincode: String(currentAddr.postal_code || ''),
    billing_state: String(currentAddr.state || ''),
    billing_country: String(currentAddr.country || 'India'),
    billing_email: String(order.customer_email || ''),
    billing_phone: phone,
    shipping_is_billing: true,
    order_items:
      items.length > 0
        ? items.map((li) => ({
            name: `${li.product_name || 'Tamarind'} (${li.variant_label || ''})`.trim(),
            sku: li.sku || 'TAM-ITEM',
            units: Math.max(1, Number(li.quantity ?? 1)),
            selling_price: Number(li.unit_price_inr ?? li.line_total_inr ?? order.total_inr ?? 1),
            discount: 0,
            tax: 0,
          }))
        : [
            {
              name: env.BRAND_NAME,
              sku: 'TAM-ORDER',
              units: 1,
              selling_price: Number(order.total_inr ?? 1),
              discount: 0,
              tax: 0,
            },
          ],
    payment_method: 'Prepaid',
    sub_total: Number(order.subtotal_inr ?? order.total_inr ?? 1),
    length: dims.length,
    breadth: dims.breadth,
    height: dims.height,
    weight: weightKg,
  };

  try {
    const { status, data } = await shiprocketFetch<{
      order_id?: number;
      shipment_id?: number;
      status?: string;
      awb_code?: string | null;
      courier_name?: string | null;
      message?: string;
      errors?: Record<string, string[]>;
    }>('/orders/create/adhoc', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const now = new Date().toISOString();
    if (status < 200 || status >= 300 || !data.order_id) {
      const errorMsg =
        data.message ||
        (data.errors ? Object.values(data.errors).flat().join('; ') : '') ||
        `Shiprocket rejected order (${status})`;
      const errMeta: ShiprocketMeta = { error: errorMsg, updated_at: now };
      await supabaseAdmin
        .from('orders')
        .update({ shipping_address: { ...currentAddr, _shiprocket: errMeta } })
        .eq('order_number', orderNumber);
      return { ok: false, error: errorMsg, shiprocket: errMeta };
    }

    const srMeta: ShiprocketMeta = {
      sr_order_id: data.order_id,
      shipment_id: data.shipment_id,
      awb_code: data.awb_code || undefined,
      courier_name: data.courier_name || undefined,
      status: data.status || 'NEW',
      synced_at: now,
      updated_at: now,
    };

    const nextAddr: Record<string, unknown> = { ...currentAddr, _shiprocket: srMeta };
    if (data.awb_code) {
      nextAddr._tracking = {
        courier: data.courier_name || 'Shiprocket',
        tracking_number: data.awb_code,
        tracking_url: `https://shiprocket.co/tracking/${encodeURIComponent(data.awb_code)}`,
      };
    }

    await supabaseAdmin
      .from('orders')
      .update({ shipping_address: nextAddr })
      .eq('order_number', orderNumber);

    return { ok: true, shiprocket: srMeta };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    const errMeta: ShiprocketMeta = { error: errorMsg, updated_at: new Date().toISOString() };
    await supabaseAdmin
      .from('orders')
      .update({ shipping_address: { ...currentAddr, _shiprocket: errMeta } })
      .eq('order_number', orderNumber);
    console.error('[Shiprocket Sync Error]', orderNumber, errorMsg);
    return { ok: false, error: errorMsg, shiprocket: errMeta };
  }
}
