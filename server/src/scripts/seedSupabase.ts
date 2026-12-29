import { isSupabaseConfigured, supabaseAdmin } from '../config/supabase.js';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  FALLBACK_SOCIAL_LINKS,
} from '../data/fallbackCatalog.js';

async function seedSupabase() {
  if (!isSupabaseConfigured || !supabaseAdmin) {
    console.error(
      '\n[Seed Error] Supabase credentials are not configured yet in server/.env.\n' +
        'Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in d:\\Tamarind\\server\\.env and re-run.\n',
    );
    process.exit(1);
  }

  const catalogOnly = process.argv.includes('--catalog-only');

  console.log('[Seed] Seeding categories...');
  const { error: catErr } = await supabaseAdmin
    .from('categories')
    .upsert(FALLBACK_CATEGORIES, { onConflict: 'slug' });
  if (catErr) throw catErr;

  const productIdBySlug = new Map<string, { id: string; name: string }>();
  for (const prod of FALLBACK_PRODUCTS) {
    console.log(`[Seed] Syncing product: ${prod.name}...`);
    const { data: existingProd } = await supabaseAdmin
      .from('products')
      .select('id, price_inr, compare_at_price_inr, stock_qty')
      .eq('slug', prod.slug)
      .maybeSingle();

    const prodPayload = {
      slug: prod.slug,
      sku: prod.sku,
      name: prod.name,
      subtitle: prod.subtitle,
      description: prod.description,
      origin: prod.origin,
      ingredients: prod.ingredients,
      certifications: prod.certifications,
      category_slug: prod.category_slug,
      price_inr: catalogOnly && existingProd ? existingProd.price_inr : prod.price_inr,
      compare_at_price_inr:
        catalogOnly && existingProd
          ? existingProd.compare_at_price_inr
          : prod.compare_at_price_inr,
      weight_label: prod.weight_label,
      stock_qty: catalogOnly && existingProd ? existingProd.stock_qty : prod.stock_qty,
      is_available: prod.is_available,
      is_featured: prod.is_featured,
      is_reel_featured: prod.is_reel_featured,
      image_url: prod.image_url,
      gallery_urls: prod.gallery_urls,
      google_product_category: prod.google_product_category,
    };

    const { data: upsertedProd, error: prodErr } = await supabaseAdmin
      .from('products')
      .upsert(prodPayload, { onConflict: 'slug' })
      .select('id, name')
      .single();
    if (prodErr || !upsertedProd) throw prodErr ?? new Error(`Failed to upsert ${prod.slug}`);
    productIdBySlug.set(prod.slug, upsertedProd);

    console.log(`[Seed] Syncing ${prod.variants.map((v) => v.label).join(', ')} variants for ${prod.slug}...`);
    const variantRows = prod.variants.map((v) => ({
      product_id: upsertedProd.id,
      sku: v.sku,
      label: v.label,
      price_inr: v.price_inr,
      compare_at_price_inr: v.compare_at_price_inr,
      stock_qty: v.stock_qty,
      is_default: v.is_default,
    }));
    const { error: varErr } = await supabaseAdmin
      .from('product_variants')
      .upsert(variantRows, { onConflict: 'sku', ignoreDuplicates: catalogOnly });
    if (varErr) throw varErr;
  }

  const upsertedProd = productIdBySlug.get(FALLBACK_PRODUCTS[0].slug)!;

  // Read live variant prices so social link titles always reflect current DB prices
  const { data: liveVariants } = await supabaseAdmin.from('product_variants').select('sku, price_inr');
  const livePriceBySku = new Map<string, number>(
    (liveVariants ?? []).map((v) => [String(v.sku), Number(v.price_inr)]),
  );

  console.log('[Seed] Seeding social bio links...');
  await supabaseAdmin.from('social_links').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  const { error: slErr } = await supabaseAdmin.from('social_links').insert(
    FALLBACK_SOCIAL_LINKS.map((l) => {
      const skuMatch = l.target_url.match(/variant=([^&]+)/);
      const skuPrice = skuMatch ? livePriceBySku.get(skuMatch[1]) : undefined;
      const syncedTitle =
        skuPrice !== undefined ? l.title.replace(/\(₹[\d.]+\)/, `(₹${skuPrice})`) : l.title;
      return {
        title: syncedTitle,
        subtitle: l.subtitle,
        badge: l.badge,
        target_url: l.target_url,
        platform: l.platform,
        product_id: (l.product_slug && productIdBySlug.get(l.product_slug)?.id) || upsertedProd.id,
        image_url: l.image_url,
        sort_order: l.sort_order,
        is_active: true,
      };
    }),
  );
  if (slErr) throw slErr;

  if (catalogOnly) {
    console.log('[Seed] Catalog-only sync complete! Existing prices preserved; Premium & Classic Box updated.');
    return;
  }

  console.log('[Seed] Seeding dummy UTM traffic events...');
  const { error: utmErr } = await supabaseAdmin.from('utm_events').insert([
    {
      session_id: 'demo_sess_ig_01',
      utm_source: 'instagram',
      utm_medium: 'reels',
      utm_campaign: 'tamarind_harvest_reel',
      landing_path: '/links',
      referrer: 'https://www.instagram.com/',
    },
    {
      session_id: 'demo_sess_yt_01',
      utm_source: 'youtube',
      utm_medium: 'shorts',
      utm_campaign: 'sambar_recipe_short',
      landing_path: '/product/organic-seedless-tamarind',
      referrer: 'https://www.youtube.com/',
    },
    {
      session_id: 'demo_sess_wa_01',
      utm_source: 'whatsapp',
      utm_medium: 'broadcast',
      utm_campaign: 'weekend_fresh_batch',
      landing_path: '/',
      referrer: 'https://wa.me/',
    },
  ]);
  if (utmErr) throw utmErr;

  console.log('[Seed] Seeding dummy prepaid order (TAM-20261207-DEMO1)...');
  const { data: orderRow, error: orderErr } = await supabaseAdmin
    .from('orders')
    .upsert(
      {
        order_number: 'TAM-20261207-DEMO1',
        customer_name: 'Priya Dharshini',
        customer_email: 'priya.demo@example.com',
        customer_phone: '+91 98401 11223',
        shipping_address: {
          line1: '14 Gandhi Nagar',
          city: 'Madurai',
          state: 'Tamil Nadu',
          postal_code: '625020',
          country: 'India',
        },
        subtotal_inr: 848,
        shipping_inr: 0,
        discount_inr: 0,
        total_inr: 848,
        payment_provider: 'razorpay',
        payment_status: 'paid',
        payment_order_id: 'order_demo_rzp_001',
        payment_id: 'pay_demo_rzp_001',
        order_status: 'confirmed',
        utm_source: 'instagram',
        utm_medium: 'reels',
        utm_campaign: 'tamarind_harvest_reel',
      },
      { onConflict: 'order_number' },
    )
    .select('id')
    .single();
  if (orderErr || !orderRow) throw orderErr ?? new Error('Failed to upsert demo order');

  const { data: variants } = await supabaseAdmin
    .from('product_variants')
    .select('id, sku, label, price_inr')
    .in('sku', ['TAM-500G', 'TAM-1KG']);

  if (variants && variants.length > 0) {
    await supabaseAdmin.from('order_items').delete().eq('order_id', orderRow.id);
    await supabaseAdmin.from('order_items').insert(
      variants.map((v) => ({
        order_id: orderRow.id,
        product_id: upsertedProd.id,
        variant_id: v.id,
        product_name: upsertedProd.name,
        variant_label: v.label,
        sku: v.sku,
        quantity: 1,
        unit_price_inr: v.price_inr,
        line_total_inr: v.price_inr,
      })),
    );
  }

  console.log('[Seed] Done! Supabase now has Tamarind (250g, 500g, 1kg) + dummy UTM & order data.');
}

seedSupabase().catch((err) => {
  console.error('[Seed Failed]', err);
  process.exit(1);
});
