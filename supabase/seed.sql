-- ==============================================================================
-- Sindhuja Fin Tamarind - Seed Data (250g, 500g, 1kg)
-- Run this in Supabase SQL Editor after running schema.sql
-- ==============================================================================

delete from public.social_links;
delete from public.product_variants;
delete from public.products;
delete from public.categories;

insert into public.categories (slug, name, description, sort_order) values
  ('tamarind', 'Sindhuja Fin Tamarind', 'Sun-dried, seedless heirloom tamarind in 250g, 500g, and 1kg packs', 1)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description;

insert into public.products (
  slug, sku, name, subtitle, description, origin, ingredients, certifications,
  category_slug, price_inr, compare_at_price_inr, weight_label, stock_qty,
  is_available, is_featured, is_reel_featured, image_url, gallery_urls, google_product_category
) values (
  'organic-seedless-tamarind',
  'TAM-500G',
  'Sindhuja Fin Seedless Tamarind',
  'Hand-deseeded dark heirloom imli • Available in 250g, 500g & 1kg',
  'Harvested from heirloom trees in Dharmapuri, naturally sun-cured and hand-deseeded with zero preservatives, zero added salt, and zero artificial color. Rich, tangy depth for sambar, rasam, puliyodarai, chutneys, and marinades.',
  'Dharmapuri, Tamil Nadu',
  '100% Organic Sun-Dried Seedless Tamarind (No Seeds, No Husk, No Preservatives)',
  array['100% Seedless', 'Zero Preservatives', 'Sun-Cured', 'FSSAI Certified'],
  'tamarind',
  299.00,
  360.00,
  '500g',
  150,
  true,
  true,
  true,
  '/images/tamarind/tamarind-pack-gold.jpg',
  array[
    '/images/tamarind/tamarind-pack-gold.jpg',
    '/images/tamarind/tamarind-label-green.jpg',
    '/images/tamarind/tamarind-art-terracotta.jpg',
    '/images/tamarind/tamarind-art-maroon.jpg',
    '/images/tamarind/tamarind-art-maroon-2.jpg'
  ],
  'Food, Beverages & Tobacco > Food Items > Seasonings & Spices'
);

insert into public.product_variants (product_id, sku, label, price_inr, compare_at_price_inr, stock_qty, is_default)
select id, 'TAM-250G', '250g', 169.00, 210.00, 120, false from public.products where slug = 'organic-seedless-tamarind'
union all
select id, 'TAM-500G', '500g', 299.00, 360.00, 150, true from public.products where slug = 'organic-seedless-tamarind'
union all
select id, 'TAM-1KG', '1kg', 549.00, 680.00, 90, false from public.products where slug = 'organic-seedless-tamarind';

insert into public.social_links (title, subtitle, badge, target_url, platform, image_url, sort_order, is_active) values
  (
    'Sindhuja Fin Tamarind 250g (₹169)',
    'Hand-deseeded starter pack • Fresh batch',
    '250G PACK',
    '/product/organic-seedless-tamarind?variant=TAM-250G&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_250g',
    'instagram',
    '/images/tamarind/tamarind-label-green.jpg',
    1,
    true
  ),
  (
    'Sindhuja Fin Tamarind 500g (₹299)',
    'Most popular pack for daily South Indian cooking',
    'MOST POPULAR',
    '/product/organic-seedless-tamarind?variant=TAM-500G&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_500g',
    'instagram',
    '/images/tamarind/tamarind-pack-gold.jpg',
    2,
    true
  ),
  (
    'Sindhuja Fin Tamarind 1kg (₹549)',
    'Save ₹131 • Family value pouch',
    'BEST VALUE',
    '/product/organic-seedless-tamarind?variant=TAM-1KG&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_1kg',
    'instagram',
    '/images/tamarind/tamarind-art-terracotta.jpg',
    3,
    true
  );
