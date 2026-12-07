import { Router } from 'express';
import { env } from '../config/env.js';
import { isSupabaseConfigured } from '../config/supabase.js';
import { listProducts, listSocialLinks } from '../services/catalogService.js';

export const socialRouter = Router();

socialRouter.get('/links', async (_req, res, next) => {
  try {
    const [linksResult, reelProductsResult] = await Promise.all([
      listSocialLinks(),
      listProducts({ reel: true }),
    ]);

    res.json({
      brand: env.BRAND_NAME,
      instagram_handle: env.INSTAGRAM_HANDLE,
      whatsapp_number: env.WHATSAPP_BUSINESS_NUMBER,
      links: linksResult.data,
      reel_products: reelProductsResult.data,
      source: linksResult.source,
    });
  } catch (err) {
    next(err);
  }
});

socialRouter.get('/status', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.json({
    brand: env.BRAND_NAME,
    database: {
      provider: 'Supabase (PostgreSQL)',
      connected: isSupabaseConfigured,
      mode: isSupabaseConfigured ? 'live' : 'fallback_catalog',
    },
    payments: {
      cod_enabled: false,
      razorpay_configured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
      stripe_configured: Boolean(env.STRIPE_SECRET_KEY),
    },
    channels: {
      instagram_handle: env.INSTAGRAM_HANDLE,
      whatsapp_number: env.WHATSAPP_BUSINESS_NUMBER,
      meta_pixel_configured: Boolean(env.META_PIXEL_ID),
      meta_capi_configured: Boolean(env.META_PIXEL_ID && env.META_CONVERSIONS_API_TOKEN),
    },
    feeds: {
      meta_catalog_csv: `${baseUrl}/api/feeds/meta-catalog.csv`,
      meta_catalog_json: `${baseUrl}/api/feeds/meta-catalog.json`,
      google_merchant_xml: `${baseUrl}/api/feeds/google-merchant.xml`,
    },
  });
});
