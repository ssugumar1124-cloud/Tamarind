import { supabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  FALLBACK_SOCIAL_LINKS,
  type CategoryRecord,
  type ProductRecord,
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

export async function listProducts(
  filter: ProductFilter = {},
): Promise<{ data: ProductRecord[]; source: 'supabase' | 'fallback' }> {
  if (supabaseAdmin) {
    let q = supabaseAdmin
      .from('products')
      .select('*')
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
      const normalized = (data as ProductRecord[]).map((p) => ({
        ...p,
        price_inr: Number(p.price_inr),
        compare_at_price_inr: p.compare_at_price_inr ? Number(p.compare_at_price_inr) : null,
      }));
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
  return { data: applyTextFilter(items, filter.query), source: isSupabaseConfigured ? 'fallback' : 'fallback' };
}

export async function getProductBySlug(
  slug: string,
): Promise<{ data: ProductRecord | null; source: 'supabase' | 'fallback' }> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('slug', slug)
      .eq('is_available', true)
      .maybeSingle();

    if (!error && data) {
      return {
        data: {
          ...(data as ProductRecord),
          price_inr: Number(data.price_inr),
          compare_at_price_inr: data.compare_at_price_inr ? Number(data.compare_at_price_inr) : null,
        },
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
      p.description.toLowerCase().includes(term),
  );
}
