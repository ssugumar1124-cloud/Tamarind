# Tamarind Organics — Multi-Platform D2C E-Commerce Platform

A production-ready full-stack e-commerce platform for **Tamarind Organics** (Food, Spices & Organic Products), built with **React 19 + Vite + Tailwind CSS v4**, **Node.js + Express + TypeScript**, **Supabase (PostgreSQL)**, and full **Multi-Platform Social Commerce** integrations.

## Architecture Overview

- **`client/`**: Pure customer-facing React + Vite + Tailwind CSS storefront (`http://localhost:5173`)
  - `/` — Editorial Tamarind storefront (`250g`, `500g`, `1kg`) & Shoppable Reels showcase
  - `/product/:slug` — Product detail page with `250g | 500g | 1kg` weight selector, WhatsApp inquiry, and Instagram Story UTM link copier
  - `/links` — Mobile-first **Instagram / YouTube / TikTok Link-in-Bio Shop** with 1-tap add-to-bag
- **`admin/`**: Standalone Admin Control System (`http://localhost:5174`)
  - Passcode-locked dashboard for Orders, `250g / 500g / 1kg` pricing & stock, Instagram/YouTube/WhatsApp UTM analytics, Bio link toggles, and Meta/Google feed URLs
- **`server/`**: Node.js + Express + TypeScript REST API
  - `GET /api/products`, `GET /api/products/:slug`, `GET /api/categories`
  - `GET /api/feeds/meta-catalog.csv` & `.json` — Instagram Shopping & Facebook Commerce Manager product feed
  - `GET /api/feeds/google-merchant.xml` — Google Merchant Center RSS 2.0 XML product feed
  - `POST /api/tracking/utm`, `GET /api/tracking/utm/summary` — Cross-platform UTM attribution
  - `POST /api/tracking/meta-capi` — Server-side Meta Conversions API forwarder
  - `POST /api/orders/checkout` & `POST /api/orders/verify-payment` — Prepaid **online-only** checkout (Razorpay + Stripe ready; COD intentionally disabled)
- **`supabase/`**:
  - `schema.sql` — PostgreSQL tables (`categories`, `products`, `product_variants`, `orders`, `order_items`, `utm_events`, `social_links`) with RLS policies
  - `seed.sql` — Initial Tamarind heritage & single-origin spice catalog

## Quick Start

1. **Configure Environment Variables**
   - Copy `server/.env.example` to `server/.env`
   - Copy `client/.env.example` to `client/.env`
   - (Optional for immediate preview: the backend automatically serves the Tamarind catalog in fallback mode until you add your Supabase credentials.)

2. **Set Up Supabase Database**
   - Open your Supabase project SQL Editor
   - Run `supabase/schema.sql`
   - Run `supabase/seed.sql`

3. **Run Both Frontend & Backend**
   ```bash
   npm run dev
   ```
   - Storefront: `http://localhost:5173`
   - Link-in-Bio Shop: `http://localhost:5173/links`
   - Standalone Admin System: `http://localhost:5174`
   - Backend API: `http://localhost:5000/api/health`

## Free ₹0 Live Deployment Guide (Vercel + Render + Supabase)

You can deploy the entire store and get a free HTTPS URL (e.g. `https://sindhuja-tamarind.vercel.app`) with **₹0 hosting cost**:

1. **Database (Supabase Free Tier)**
   - Create a free project at [supabase.com](https://supabase.com).
   - Run `supabase/schema.sql` and `supabase/seed.sql` in the SQL Editor.
   - Copy your Project URL, `anon` key, and `service_role` key.

2. **Backend API (Render Free Web Service)**
   - Push this repository to GitHub.
   - On [render.com](https://render.com), select **New → Blueprint** (uses `render.yaml`) or **New Web Service** with root directory `server`.
   - Name your service (e.g. `sindhuja-tamarind-api`) → gives you `https://sindhuja-tamarind-api.onrender.com`.
   - Set environment variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `BRAND_NAME`, `STORE_URL`, and `CLIENT_ORIGIN`.

3. **Frontend Storefront (Vercel Free Hobby Tier)**
   - On [vercel.com](https://vercel.com), import the GitHub repo and set **Root Directory** to `client` (SPA routing is preconfigured in `client/vercel.json`).
   - Set **Project Name** to `sindhuja-tamarind` → your free live HTTPS URL becomes `https://sindhuja-tamarind.vercel.app`.
   - Add Vercel Environment Variables:
     - `VITE_API_BASE_URL=https://sindhuja-tamarind-api.onrender.com/api`
     - `VITE_BRAND_NAME=Sindhuja Tamarind` (or your preferred brand name)
     - `VITE_INSTAGRAM_HANDLE`, `VITE_WHATSAPP_NUMBER` (Supabase keys stay safely on Render `server/.env` only!)

## Connecting Instagram, Facebook & Google

1. **Instagram & Facebook Shop**: In Meta Commerce Manager, add a Scheduled Data Feed pointing to `https://your-api-domain/api/feeds/meta-catalog.csv`.
2. **Meta Pixel & Conversions API**: Set `VITE_META_PIXEL_ID` in `client/.env` and `META_PIXEL_ID` + `META_CONVERSIONS_API_TOKEN` in `server/.env`.
3. **Google Shopping**: In Google Merchant Center, add a Scheduled Fetch feed pointing to `https://your-api-domain/api/feeds/google-merchant.xml`.
4. **Instagram Bio / Reels**: Put `https://your-store-domain/links?utm_source=instagram&utm_medium=bio_link` in your bio!
