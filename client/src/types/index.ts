export interface Category {
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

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

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  origin: string;
  ingredients: string;
  certifications: string[];
  category_slug: string;
  price_inr: number;
  compare_at_price_inr: number | null;
  weight_label: string;
  stock_qty: number;
  is_available: boolean;
  is_featured: boolean;
  is_reel_featured: boolean;
  reel_url?: string | null;
  image_url: string;
  gallery_urls: string[];
  variants: ProductVariant[];
}

export interface SocialLinkItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  target_url: string;
  platform: string;
  product_slug?: string;
  image_url: string;
  sort_order: number;
}

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface UtmAttribution {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  landing_path: string;
  captured_at: string;
}

export interface IntegrationStatus {
  brand: string;
  database: {
    provider: string;
    connected: boolean;
    mode: 'live' | 'fallback_catalog';
  };
  payments: {
    cod_enabled: boolean;
    razorpay_configured: boolean;
    stripe_configured: boolean;
  };
  channels: {
    instagram_handle: string;
    whatsapp_number: string;
    meta_pixel_configured: boolean;
    meta_capi_configured: boolean;
  };
  feeds: {
    meta_catalog_csv: string;
    meta_catalog_json: string;
    google_merchant_xml: string;
  };
}
