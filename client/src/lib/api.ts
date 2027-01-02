import type { Category, Product, SocialLinkItem, UtmAttribution } from '../types';

const PRODUCTION_API_BASE = 'https://tamarind-1.onrender.com/api';

function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (!raw || (!isLocalHost && raw.includes('localhost'))) {
    return isLocalHost ? '/api' : PRODUCTION_API_BASE;
  }
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

const API_BASE = resolveApiBase();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { headers, ...rest } = init ?? {};
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(headers ?? {}),
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(errBody.error || `Request failed with ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getCategories: () => request<{ categories: Category[]; source: string }>('/categories'),

  getProducts: (params?: { category?: string; featured?: boolean; reel?: boolean; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.featured) qs.set('featured', 'true');
    if (params?.reel) qs.set('reel', 'true');
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ products: Product[]; count: number; source: string }>(`/products${suffix}`);
  },

  getProductBySlug: (slug: string) =>
    request<{ product: Product; source: string }>(`/products/${encodeURIComponent(slug)}`),

  getSocialLinks: () =>
    request<{
      brand: string;
      instagram_handle: string;
      whatsapp_number: string;
      links: SocialLinkItem[];
      reel_products: Product[];
    }>('/social/links'),

  trackUtm: (payload: {
    session_id: string;
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    utm_content: string | null;
    landing_path: string;
    referrer: string | null;
  }) => request<{ recorded: boolean }>('/tracking/utm', { method: 'POST', body: JSON.stringify(payload) }),

  sendMetaCapiEvent: (payload: {
    event_name: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';
    event_id: string;
    event_source_url?: string;
    email?: string;
    phone?: string;
    value_inr?: number;
    content_ids?: string[];
  }) => request<{ forwarded: boolean; mode: string }>('/tracking/meta-capi', { method: 'POST', body: JSON.stringify(payload) }),

  createCheckout: (payload: {
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: {
      line1: string;
      line2?: string;
      alternate_phone?: string;
      city: string;
      state: string;
      postal_code: string;
      country?: string;
    };
    items: Array<{ slug: string; variant_sku: string; quantity: number }>;
    payment_provider: 'razorpay' | 'stripe';
    utm?: Partial<UtmAttribution>;
  }) =>
    request<{
      order_number: string;
      payment_provider: 'razorpay' | 'stripe';
      payment_mode: 'live' | 'sandbox';
      payment_order_id: string;
      client_key: string | null;
      amount_inr: number;
      subtotal_inr: number;
      shipping_inr: number;
      currency: string;
      cod_enabled: boolean;
    }>('/orders/checkout', { method: 'POST', body: JSON.stringify(payload) }),

  verifyPayment: (payload: {
    order_number: string;
    payment_provider: 'razorpay' | 'stripe';
    payment_id: string;
    payment_order_id: string;
    signature?: string;
  }) =>
    request<{
      verified: boolean;
      order_number: string;
      payment_status: string;
      order_status: string;
      mode: string;
    }>('/orders/verify-payment', { method: 'POST', body: JSON.stringify(payload) }),

  lookupPincode: (pin: string) =>
    request<{
      found: boolean;
      pincode: string;
      state: string;
      district: string;
      places: Array<{
        name: string;
        block: string;
        branchType: string;
        district: string;
        state: string;
      }>;
    }>(`/pincode/${encodeURIComponent(pin)}`),

  getShippingQuote: (payload: {
    delivery_pincode: string;
    state?: string;
    items: Array<{ sku?: string; variant_label?: string; quantity: number }>;
  }) =>
    request<{
      shipping_inr: number;
      courier_name: string | null;
      courier_company_id: number | null;
      etd: string | null;
      estimated_delivery_days: string | null;
      weight_kg: number;
      pickup_pincode: string;
      delivery_pincode: string;
      source: 'shiprocket_live' | 'fallback';
    }>('/courier/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  trackOrder: (orderNumber: string) =>
    request<{
      order: {
        order_number: string;
        order_status: string;
        payment_status: string;
        payment_provider: string;
        subtotal_inr: number;
        shipping_inr: number;
        total_inr: number;
        city: string;
        state: string;
        area: string;
        tracking: {
          courier?: string;
          tracking_number?: string;
          tracking_url?: string;
        } | null;
        refund?: {
          refund_id?: string;
          amount_inr?: number;
          is_partial?: boolean;
          reason?: string;
          mode?: string;
          refunded_at?: string;
        } | null;
        cancel_request?: {
          reason?: string;
          requested_at?: string;
          status?: string;
        } | null;
        items: Array<{
          product_name: string;
          variant_label: string;
          quantity: number;
          line_total_inr: number;
        }>;
        created_at: string;
        updated_at: string;
      };
      source: string;
    }>(`/orders/track/${encodeURIComponent(orderNumber)}`),

  requestCancelOrder: (payload: { order_number: string; phone: string; reason?: string }) =>
    request<{
      requested: boolean;
      order_number: string;
      cancel_request: { reason: string; requested_at: string; status: string };
    }>('/orders/request-cancel', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
