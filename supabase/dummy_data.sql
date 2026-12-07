-- ==============================================================================
-- Tamarind Store - Example Dummy Data (Orders, Order Items & UTM Traffic)
-- Run this in Supabase SQL Editor AFTER schema.sql and seed.sql
-- ==============================================================================

-- 1. Sample Multi-Platform UTM Visits (Instagram, YouTube, WhatsApp, Facebook)
insert into public.utm_events (session_id, utm_source, utm_medium, utm_campaign, utm_content, landing_path, referrer) values
  ('demo_sess_ig_01', 'instagram', 'reels', 'tamarind_harvest_reel', 'reel_seedless_500g', '/links', 'https://www.instagram.com/'),
  ('demo_sess_ig_02', 'instagram', 'bio_link', 'profile_bio', 'link_1kg_pack', '/product/organic-seedless-tamarind', 'https://l.instagram.com/'),
  ('demo_sess_yt_01', 'youtube', 'shorts', 'sambar_recipe_short', 'pinned_comment', '/product/organic-seedless-tamarind', 'https://www.youtube.com/'),
  ('demo_sess_wa_01', 'whatsapp', 'broadcast', 'weekend_fresh_batch', 'wa_cta_1', '/', 'https://wa.me/'),
  ('demo_sess_fb_01', 'facebook', 'shop_tag', 'meta_catalog_sync', 'ad_set_tn', '/product/organic-seedless-tamarind', 'https://www.facebook.com/');

-- 2. Sample Confirmed Prepaid Orders (Online Payment Only - No COD)
with new_order_1 as (
  insert into public.orders (
    order_number, customer_name, customer_email, customer_phone,
    shipping_address, subtotal_inr, shipping_inr, discount_inr, total_inr,
    payment_provider, payment_status, payment_order_id, payment_id, order_status,
    utm_source, utm_medium, utm_campaign
  ) values (
    'TAM-20261207-DEMO1',
    'Priya Dharshini',
    'priya.demo@example.com',
    '+91 98401 11223',
    '{"line1": "14 Gandhi Nagar", "city": "Madurai", "state": "Tamil Nadu", "postal_code": "625020", "country": "India"}'::jsonb,
    848.00,
    0.00,
    0.00,
    848.00,
    'razorpay',
    'paid',
    'order_demo_rzp_001',
    'pay_demo_rzp_001',
    'confirmed',
    'instagram',
    'reels',
    'tamarind_harvest_reel'
  )
  on conflict (order_number) do nothing
  returning id
),
prod as (
  select id, name from public.products where slug = 'organic-seedless-tamarind' limit 1
)
insert into public.order_items (
  order_id, product_id, variant_id, product_name, variant_label, sku, quantity, unit_price_inr, line_total_inr
)
select
  o.id,
  p.id,
  v.id,
  p.name,
  v.label,
  v.sku,
  1,
  v.price_inr,
  v.price_inr
from new_order_1 o
cross join prod p
join public.product_variants v on v.product_id = p.id and v.sku in ('TAM-500G', 'TAM-1KG');

with new_order_2 as (
  insert into public.orders (
    order_number, customer_name, customer_email, customer_phone,
    shipping_address, subtotal_inr, shipping_inr, discount_inr, total_inr,
    payment_provider, payment_status, payment_order_id, payment_id, order_status,
    utm_source, utm_medium, utm_campaign
  ) values (
    'TAM-20261207-DEMO2',
    'Arjun Kumar',
    'arjun.demo@example.com',
    '+91 98402 33445',
    '{"line1": "22 RS Puram", "city": "Coimbatore", "state": "Tamil Nadu", "postal_code": "641002", "country": "India"}'::jsonb,
    338.00,
    69.00,
    0.00,
    407.00,
    'stripe',
    'paid',
    'pi_demo_stripe_002',
    'ch_demo_stripe_002',
    'packed',
    'whatsapp',
    'broadcast',
    'weekend_fresh_batch'
  )
  on conflict (order_number) do nothing
  returning id
),
prod as (
  select id, name from public.products where slug = 'organic-seedless-tamarind' limit 1
)
insert into public.order_items (
  order_id, product_id, variant_id, product_name, variant_label, sku, quantity, unit_price_inr, line_total_inr
)
select
  o.id,
  p.id,
  v.id,
  p.name,
  v.label,
  v.sku,
  2,
  v.price_inr,
  v.price_inr * 2
from new_order_2 o
cross join prod p
join public.product_variants v on v.product_id = p.id and v.sku = 'TAM-250G';

-- Quick verification select
select order_number, customer_name, total_inr, payment_provider, payment_status, utm_source
from public.orders
order by created_at desc
limit 5;
