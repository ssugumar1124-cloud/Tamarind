import { supabaseAdmin } from '../config/supabase.js';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  FALLBACK_SOCIAL_LINKS,
  type CategoryRecord,
  type ProductRecord,
  type ProductVariantRecord,
  type SocialLinkRecord,
} from '../data/fallbackCatalog.js';

export async function listCategories(): Promise<{ data: CategoryRecord[]; source: 'supabase' | 'fallback' }> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('categories')
      .select('slug, name, description, sort_order')
      .order('sort_order', { ascending: true });

    if (!error && data && data.length > 0) {
      return { data: data as CategoryRecord[], source: 'supabase' };
    }
  }
  return { data: FALLBACK_CATEGORIES, source: 'fallback' };
}

export interface ProductFilter {
  category?: string;
  featured?: boolean;
  reel?: boolean;
  query?: string;
}

const WEIGHT_ORDER: Record<string, number> = {
  '250g': 1,
  '500g': 2,
  '1kg': 3,
};

const PRODUCT_ORDER: Record<string, number> = {
  'organic-seedless-tamarind': 1,
  'classic-box-tamarind': 2,
};

function sortProducts(items: ProductRecord[]): ProductRecord[] {
  return [...items].sort(
    (a, b) => (PRODUCT_ORDER[a.slug] ?? 99) - (PRODUCT_ORDER[b.slug] ?? 99),
  );
}

function getFallbackSubtitle(productSlug: string, sku: string, label: string): string {
  const prod = FALLBACK_PRODUCTS.find((p) => p.slug === productSlug);
  const v = prod?.variants.find((item) => item.sku === sku);
  return v?.pack_subtitle || `${label} Pack`;
}

function normalizeProduct(raw: Record<string, unknown>, variants: ProductVariantRecord[]): ProductRecord {
  const sortedVariants = [...variants].sort(
    (a, b) => (WEIGHT_ORDER[a.label.toLowerCase()] ?? 99) - (WEIGHT_ORDER[b.label.toLowerCase()] ?? 99),
  );
  return {
    ...(raw as unknown as ProductRecord),
    price_inr: Number(raw.price_inr),
    compare_at_price_inr: raw.compare_at_price_inr ? Number(raw.compare_at_price_inr) : null,
    variants: sortedVariants,
  };
}

export async function listProducts(
  filter: ProductFilter = {},
): Promise<{ data: ProductRecord[]; source: 'supabase' | 'fallback' }> {
  if (supabaseAdmin) {
    let q = supabaseAdmin
      .from('products')
      .select('*, product_variants(*)')
      .eq('is_available', true)
      .order('is_featured', { ascending: false });

    if (filter.category && filter.category !== 'all') {
      q = q.eq('category_slug', filter.category);
    }
    if (filter.featured) {
      q = q.eq('is_featured', true);
    }
    if (filter.reel) {
      q = q.eq('is_reel_featured', true);
    }

    const { data, error } = await q;
    if (!error && data && data.length > 0) {
      const normalized = sortProducts(
        data.map((row) => {
          const rawVariants = Array.isArray(row.product_variants) ? row.product_variants : [];
          const rowSlug = String(row.slug);
          const variants: ProductVariantRecord[] = rawVariants.map((v: Record<string, unknown>) => ({
            id: String(v.id),
            sku: String(v.sku),
            label: String(v.label),
            pack_subtitle: getFallbackSubtitle(rowSlug, String(v.sku), String(v.label)),
            price_inr: Number(v.price_inr),
            compare_at_price_inr: v.compare_at_price_inr ? Number(v.compare_at_price_inr) : null,
            stock_qty: Number(v.stock_qty ?? 0),
            is_default: Boolean(v.is_default),
          }));
          return normalizeProduct(row, variants);
        }),
      );
      return { data: applyTextFilter(normalized, filter.query), source: 'supabase' };
    }
  }

  let items = FALLBACK_PRODUCTS.filter((p) => p.is_available);
  if (filter.category && filter.category !== 'all') {
    items = items.filter((p) => p.category_slug === filter.category);
  }
  if (filter.featured) {
    items = items.filter((p) => p.is_featured);
  }
  if (filter.reel) {
    items = items.filter((p) => p.is_reel_featured);
  }
  return { data: applyTextFilter(items, filter.query), source: 'fallback' };
}

export async function getProductBySlug(
  slug: string,
): Promise<{ data: ProductRecord | null; source: 'supabase' | 'fallback' }> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*, product_variants(*)')
      .eq('slug', slug)
      .eq('is_available', true)
      .maybeSingle();

    if (!error && data) {
      const rawVariants = Array.isArray(data.product_variants) ? data.product_variants : [];
      const rowSlug = String(data.slug);
      const variants: ProductVariantRecord[] = rawVariants.map((v: Record<string, unknown>) => ({
        id: String(v.id),
        sku: String(v.sku),
        label: String(v.label),
        pack_subtitle: getFallbackSubtitle(rowSlug, String(v.sku), String(v.label)),
        price_inr: Number(v.price_inr),
        compare_at_price_inr: v.compare_at_price_inr ? Number(v.compare_at_price_inr) : null,
        stock_qty: Number(v.stock_qty ?? 0),
        is_default: Boolean(v.is_default),
      }));
      return {
        data: normalizeProduct(data, variants),
        source: 'supabase',
      };
    }
  }

  const found = FALLBACK_PRODUCTS.find((p) => p.slug === slug && p.is_available) ?? null;
  return { data: found, source: 'fallback' };
}

export async function listSocialLinks(): Promise<{ data: SocialLinkRecord[]; source: 'supabase' | 'fallback' }> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('social_links')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (!error && data && data.length > 0) {
      return { data: data as SocialLinkRecord[], source: 'supabase' };
    }
  }
  return { data: FALLBACK_SOCIAL_LINKS, source: 'fallback' };
}

function applyTextFilter(items: ProductRecord[], query?: string): ProductRecord[] {
  if (!query || !query.trim()) return items;
  const term = query.trim().toLowerCase();
  return items.filter(
    (p) =>
      p.name.toLowerCase().includes(term) ||
      p.subtitle.toLowerCase().includes(term) ||
      p.origin.toLowerCase().includes(term) ||
      p.description.toLowerCase().includes(term) ||
      p.variants.some((v) => v.label.toLowerCase().includes(term)),
  );
}
