-- ==============================================================================
-- Tamarind E-Commerce Platform - Supabase PostgreSQL Schema
-- Food, Spices & Organic Products | Multi-Platform Social Commerce Ready
-- ==============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Categories
create table if not exists public.categories (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  description text,
  image_url text,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- 2. Products
create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  sku text unique not null,
  name text not null,
  subtitle text,
  description text not null,
  origin text, -- e.g. "Erode, Tamil Nadu" or "Idukki, Kerala"
  ingredients text,
  certifications text[] default '{}', -- e.g. {'USDA Organic', 'FSSAI', 'Single Origin'}
  category_id uuid references public.categories(id) on delete set null,
  category_slug text not null,
  price_inr numeric(10, 2) not null,
  compare_at_price_inr numeric(10, 2),
  weight_label text not null, -- e.g. "250g Glass Jar"
  stock_qty int not null default 0,
  is_available boolean default true,
  is_featured boolean default false,
  is_reel_featured boolean default false, -- Shown in Instagram Link-in-Bio & Reels section
  reel_url text,
  image_url text not null,
  gallery_urls text[] default '{}',
  google_product_category text default 'Food, Beverages & Tobacco > Food Items > Seasonings & Spices',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Product Variants (e.g. 250g, 500g, 1kg)
create table if not exists public.product_variants (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete cascade not null,
  sku text unique not null,
  label text not null, -- e.g. "250g", "500g", "1kg"
  price_inr numeric(10, 2) not null,
  compare_at_price_inr numeric(10, 2),
  stock_qty int not null default 0,
  is_default boolean default false
);

-- 4. Orders (Online Payment Only - Razorpay / Stripe)
create table if not exists public.orders (
  id uuid primary key default uuid_generate_v4(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null, -- { line1, line2, city, state, postal_code, country }
  subtotal_inr numeric(10, 2) not null,
  shipping_inr numeric(10, 2) not null default 0,
  discount_inr numeric(10, 2) not null default 0,
  total_inr numeric(10, 2) not null,
  payment_provider text not null check (payment_provider in ('razorpay', 'stripe')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_order_id text,
  payment_id text,
  order_status text not null default 'created' check (order_status in ('created', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 5. Order Items
create table if not exists public.order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text not null,
  sku text not null,
  quantity int not null check (quantity > 0),
  unit_price_inr numeric(10, 2) not null,
  line_total_inr numeric(10, 2) not null
);

-- 6. Multi-Platform UTM & Social Campaign Events
create table if not exists public.utm_events (
  id uuid primary key default uuid_generate_v4(),
  session_id text not null,
  utm_source text,   -- instagram, youtube, facebook, whatsapp, pinterest, google
  utm_medium text,   -- reels, bio_link, story, ad, broadcast
  utm_campaign text,
  utm_content text,
  landing_path text not null,
  referrer text,
  user_agent text,
  created_at timestamptz default now()
);

-- 7. Social Link-in-Bio Cards (Instagram / YouTube / Threads)
create table if not exists public.social_links (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  subtitle text,
  badge text,
  target_url text not null,
  platform text not null default 'instagram',
  product_id uuid references public.products(id) on delete set null,
  image_url text,
  sort_order int default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- Indexes for fast catalog & feed queries
create index if not exists idx_products_category_slug on public.products(category_slug);
create index if not exists idx_products_available on public.products(is_available);
create index if not exists idx_orders_order_number on public.orders(order_number);
create index if not exists idx_utm_events_source on public.utm_events(utm_source, created_at desc);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Row Level Security (RLS)
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.utm_events enable row level security;
alter table public.social_links enable row level security;

-- Public Read Policies for Storefront & Feeds
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories" on public.categories for select using (true);

drop policy if exists "Public can read available products" on public.products;
create policy "Public can read available products" on public.products for select using (is_available = true);

drop policy if exists "Public can read product variants" on public.product_variants;
create policy "Public can read product variants" on public.product_variants for select using (true);

drop policy if exists "Public can read active social links" on public.social_links;
create policy "Public can read active social links" on public.social_links for select using (is_active = true);

-- Authenticated users can read their own orders (backend uses service_role for checkout & webhooks)
drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders" on public.orders for select using (auth.uid() = user_id);

drop policy if exists "Users can view own order items" on public.order_items;
create policy "Users can view own order items" on public.order_items for select using (
  exists (
    select 1 from public.orders o where o.id = order_items.order_id and o.user_id = auth.uid()
  )
);
