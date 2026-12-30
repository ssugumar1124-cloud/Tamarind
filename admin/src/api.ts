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

export interface ProductVariant {
  id: string;
  sku: string;
  label: string;
  pack_subtitle: string;
  price_inr: number;
  compare_at_price_inr: number | null;
  stock_qty: number;
  is_default: boolean;
}

export interface AdminOverview {
  source: string;
  metrics: {
    total_revenue_inr: number;
    total_orders: number;
    paid_orders: number;
    pending_orders: number;
    total_utm_visits: number;
    total_stock_units: number;
  };
  channel_visits: Record<string, number>;
  channel_revenue: Record<string, number>;
  orders: Array<{
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: {
      line1?: string;
      line2?: string;
      alternate_phone?: string;
      city?: string;
      state?: string;
      postal_code?: string;
      _tracking?: {
        courier?: string;
        tracking_number?: string;
        tracking_url?: string;
      };
      _refund?: {
        refund_id?: string;
        amount_inr?: number;
        is_partial?: boolean;
        reason?: string;
        mode?: string;
        refunded_at?: string;
      };
      _cancel_request?: {
        reason?: string;
        requested_at?: string;
        status?: string;
      };
      _notifications?: {
        email_customer?: boolean;
        email_owner?: boolean;
        webhook?: boolean;
        sent_at?: string;
      };
      _shiprocket?: {
        sr_order_id?: number | string;
        shipment_id?: number | string;
        awb_code?: string;
        courier_name?: string;
        status?: string;
        edd?: string;
        synced_at?: string;
        updated_at?: string;
        error?: string;
      };
    };
    subtotal_inr: number;
    shipping_inr: number;
    total_inr: number;
    payment_provider: string;
    payment_status: string;
    payment_id?: string | null;
    order_status: string;
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    created_at: string;
    order_items?: Array<{
      id: string;
      product_name: string;
      variant_label: string;
      sku: string;
      quantity: number;
      line_total_inr: number;
    }>;
  }>;
  product: {
    id: string;
    name: string;
    slug: string;
    variants: ProductVariant[];
  };
  products?: Array<{
    id: string;
    name: string;
    slug: string;
    variants: ProductVariant[];
  }>;
  utm_events: Array<{
    id: string;
    session_id: string;
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    landing_path: string;
    created_at: string;
  }>;
  social_links: Array<{
    id: string;
    title: string;
    subtitle: string | null;
    badge: string | null;
    target_url: string;
    platform: string;
    is_active: boolean;
  }>;
  integrations: {
    supabase_connected: boolean;
    cod_enabled: boolean;
    razorpay_configured: boolean;
    stripe_configured: boolean;
    meta_pixel_configured: boolean;
    meta_capi_configured: boolean;
    instagram_handle: string;
    whatsapp_number: string;
    shiprocket_configured?: boolean;
    shiprocket_pickup_location?: string;
    shiprocket_webhook_configured?: boolean;
    shiprocket_webhook_url?: string;
    feeds: {
      meta_catalog_csv: string;
      google_merchant_xml: string;
    };
  };
}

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

export const adminApi = {
  login: (passcode: string) =>
    request<{ authenticated: boolean }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  getOverview: (adminKey: string) =>
    request<AdminOverview>('/admin/overview', {
      headers: { 'x-admin-key': adminKey },
    }),

  updateOrderStatus: (
    adminKey: string,
    orderNumber: string,
    order_status: string,
    tracking?: { courier?: string; tracking_number?: string; tracking_url?: string },
  ) =>
    request<{ updated: boolean; order: { order_number: string; order_status: string } }>(
      `/admin/orders/${encodeURIComponent(orderNumber)}/status`,
      {
        method: 'PATCH',
        headers: { 'x-admin-key': adminKey },
        body: JSON.stringify({ order_status, ...tracking }),
      },
    ),

  updateVariant: (
    adminKey: string,
    sku: string,
    payload: { price_inr: number; compare_at_price_inr: number | null; stock_qty: number },
  ) =>
    request<{ updated: boolean }>(`/admin/variants/${encodeURIComponent(sku)}`, {
      method: 'PATCH',
      headers: { 'x-admin-key': adminKey },
      body: JSON.stringify(payload),
    }),

  toggleSocialLink: (adminKey: string, id: string, is_active: boolean) =>
    request<{ updated: boolean }>(`/admin/social-links/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'x-admin-key': adminKey },
      body: JSON.stringify({ is_active }),
    }),

  refundOrder: (
    adminKey: string,
    orderNumber: string,
    payload: { amount_inr?: number; reason?: string },
  ) =>
    request<{
      refunded: boolean;
      order_number: string;
      payment_status: string;
      order_status: string;
      refund: {
        refund_id: string;
        amount_inr: number;
        is_partial: boolean;
        reason: string;
        mode: string;
        refunded_at: string;
      };
    }>(`/admin/orders/${encodeURIComponent(orderNumber)}/refund`, {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
      body: JSON.stringify(payload),
    }),

  resendOrderEmail: (adminKey: string, orderNumber: string) =>
    request<{
      order_number: string;
      customer_email: string;
      notifications: {
        email_customer: boolean;
        email_owner: boolean;
        webhook: boolean;
        sent_at: string;
      };
    }>(`/admin/orders/${encodeURIComponent(orderNumber)}/notify`, {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    }),

  pushOrderToShiprocket: (adminKey: string, orderNumber: string) =>
    request<{
      synced: boolean;
      skipped?: boolean;
      reason?: string;
      order_number: string;
      shiprocket: {
        sr_order_id?: number | string;
        shipment_id?: number | string;
        awb_code?: string;
        courier_name?: string;
        status?: string;
        edd?: string;
        synced_at?: string;
        updated_at?: string;
        error?: string;
      } | null;
    }>(`/admin/orders/${encodeURIComponent(orderNumber)}/shiprocket`, {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    }),
};
