-- ==============================================================================
-- Tamarind Organic Food & Spices - Seed Data
-- Run this in Supabase SQL Editor after running schema.sql
-- ==============================================================================

insert into public.categories (slug, name, description, sort_order) values
  ('tamarind-specials', 'Tamarind Heritage', 'Sun-dried, seedless & artisanal tamarind pastes and chutneys', 1),
  ('single-origin-spices', 'Single-Origin Spices', 'Heirloom spices harvested directly from South Indian farms', 2),
  ('cold-pressed-oils', 'Cold-Pressed Oils', 'Wood-pressed unrefined oils rich in natural aroma', 3),
  ('gift-boxes', 'Curated Gift Boxes', 'Festive & tasting hampers crafted for gifting', 4)
on conflict (slug) do nothing;

insert into public.products (
  slug, sku, name, subtitle, description, origin, ingredients, certifications,
  category_slug, price_inr, compare_at_price_inr, weight_label, stock_qty,
  is_available, is_featured, is_reel_featured, image_url
) values
  (
    'aged-seedless-tamarind-paste',
    'TAM-PAS-250',
    'Aged Seedless Tamarind Paste',
    'Slow-simmered dark heirloom imli concentrate',
    'Hand-deseeded heirloom tamarind aged for 6 months and slow-reduced in small batches. Zero preservatives, zero added sugar, pure tangy umami depth for sambar, rasam, pad thai, and marinades.',
    'Dharmapuri, Tamil Nadu',
    '100% Organic Sun-Dried Seedless Tamarind, RO Filtered Water',
    array['100% Organic', 'Zero Preservatives', 'Small Batch'],
    'tamarind-specials',
    349.00,
    420.00,
    '250g Glass Jar',
    85,
    true,
    true,
    true,
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80'
  ),
  (
    'erode-heirloom-turmeric',
    'TAM-TUR-200',
    'Erode Heirloom Turmeric Powder',
    'High-curcumin (5.4%) sun-cured golden haldi',
    'Single-harvest heirloom turmeric from Erode farms, cold-ground at low RPM to preserve volatile essential oils and vibrant earthy aroma.',
    'Erode, Tamil Nadu',
    '100% Single-Origin Heirloom Curcuma Longa',
    array['5.4% Curcumin', 'Lab Tested', 'FSSAI Certified'],
    'single-origin-spices',
    295.00,
    350.00,
    '200g Amber Tin',
    120,
    true,
    true,
    true,
    'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=900&q=80'
  ),
  (
    'malabar-tellicherry-pepper',
    'TAM-PEP-150',
    'Tellicherry Extra Bold Black Pepper',
    'Late-harvest aromatic whole peppercorns',
    'Hand-picked from shade-grown vines in Wayanad & Malabar. Bold, floral heat with citrusy pine notes perfect for freshly cracked table finishing.',
    'Wayanad, Kerala',
    '100% Shade-Grown Black Peppercorns (TGSEB Grade)',
    array['Single Estate', 'Pesticide Free', 'Export Grade'],
    'single-origin-spices',
    449.00,
    525.00,
    '150g Glass Jar',
    64,
    true,
    true,
    false,
    'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=900&q=80'
  ),
  (
    'wood-pressed-groundnut-oil',
    'TAM-OIL-1000',
    'Vaagai Wood-Pressed Groundnut Oil',
    'Cold-extracted in traditional Chekku wooden press',
    'Extracted below 42°C from sun-dried Pollachi peanuts without hexane or chemical refining. Naturally sweet, nutty aroma and high smoke point.',
    'Pollachi, Tamil Nadu',
    '100% Cold-Pressed Heirloom Groundnuts',
    array['Wood Pressed', 'Unrefined', 'Hexane Free'],
    'cold-pressed-oils',
    580.00,
    650.00,
    '1 Litre Glass Bottle',
    48,
    true,
    true,
    true,
    'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80'
  ),
  (
    'tamarind-jaggery-chilli-chutney',
    'TAM-CHU-300',
    'Spiced Tamarind & Palm Jaggery Chutney',
    'Tangy, smoky sweet-heat glaze for bowls & chaat',
    'Crafted with wild tamarind pulp, organic karupatti (palm jaggery), roasted cumin, and Kashmiri chilli. Ready to drizzle over snacks, grills, or cheese boards.',
    'Madurai, Tamil Nadu',
    'Tamarind Pulp, Organic Palm Jaggery, Roasted Cumin, Rock Salt, Red Chilli',
    array['Refined Sugar Free', 'Vegan', 'Artisanal'],
    'tamarind-specials',
    399.00,
    460.00,
    '300g Glass Jar',
    72,
    true,
    false,
    true,
    'https://images.unsplash.com/photo-1589135233689-d538a4c51247?auto=format&fit=crop&w=900&q=80'
  ),
  (
    'tamarind-pantry-tasting-box',
    'TAM-BOX-001',
    'The Tamarind Pantry Signature Box',
    '4-jar curated organic spice & condiment hamper',
    'Includes Aged Tamarind Paste (250g), Erode Turmeric (200g), Tellicherry Pepper (150g), and Spiced Tamarind Chutney (300g) in a reusable linen-wrapped keepsake box.',
    'South India Collective',
    'Curated 4-Jar Organic Pantry Collection',
    array['Gift Ready', 'Plastic Free Packaging', 'Best Seller'],
    'gift-boxes',
    1399.00,
    1699.00,
    '900g Gift Hamper',
    30,
    true,
    true,
    true,
    'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=900&q=80'
  )
on conflict (slug) do nothing;
