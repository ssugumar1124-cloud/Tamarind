import { Router } from 'express';
import { env } from '../config/env.js';
import { listProducts } from '../services/catalogService.js';

export const feedsRouter = Router();

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/\r?\n/g, ' ');
  if (cleaned.includes(',') || cleaned.includes('"')) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveVariantImagePath(sku: string, fallbackUrl: string): string {
  const upper = sku.toUpperCase();
  if (upper === 'TAM-CLS-250G') return '/images/tamarind/tamarind-classic-250g-cover.jpg';
  if (upper === 'TAM-CLS-500G') return '/images/tamarind/tamarind-classic-500g-cover.jpg';
  if (upper === 'TAM-CLS-1KG') return '/images/tamarind/tamarind-classic-1kg-cover.jpg';
  if (upper === 'TAM-250G') return '/images/tamarind/tamarind-250g-pouch.jpg';
  if (upper === 'TAM-500G') return '/images/tamarind/tamarind-500g-pouch.jpg';
  if (upper === 'TAM-1KG') return '/images/tamarind/tamarind-1kg-pouch.jpg';
  return fallbackUrl;
}

function expandFeedEntries(products: Awaited<ReturnType<typeof listProducts>>['data']) {
  return products.flatMap((p) => {
    const variants =
      p.variants && p.variants.length > 0
        ? p.variants
        : [
            {
              id: p.id,
              sku: p.sku,
              label: p.weight_label,
              pack_subtitle: p.subtitle,
              price_inr: p.price_inr,
              compare_at_price_inr: p.compare_at_price_inr,
              stock_qty: p.stock_qty,
              is_default: true,
            },
          ];

    return variants.map((v) => {
      const imgPath = resolveVariantImagePath(v.sku, p.image_url);
      const absImage = imgPath.startsWith('http')
        ? imgPath
        : `${env.STORE_URL.replace(/\/+$/, '')}${imgPath}`;
      return {
        sku: v.sku,
        item_group_id: p.slug,
        title: `${p.name} (${v.label})`,
        description: `${v.pack_subtitle}. ${p.description}`,
        stock_qty: v.stock_qty,
        price_inr: v.price_inr,
        compare_at_price_inr: v.compare_at_price_inr,
        slug: p.slug,
        variant_sku: v.sku,
        image_url: absImage,
        google_product_category: p.google_product_category,
      };
    });
  });
}

/**
 * Instagram Shopping & Facebook Commerce Manager Product Feed (CSV)
 * Lists each Tamarind pack size (250g, 500g, 1kg) under item_group_id.
 */
feedsRouter.get('/meta-catalog.csv', async (_req, res, next) => {
  try {
    const { data: products } = await listProducts();
    const entries = expandFeedEntries(products);
    const headers = [
      'id',
      'item_group_id',
      'title',
      'description',
      'availability',
      'condition',
      'price',
      'sale_price',
      'link',
      'image_link',
      'brand',
      'google_product_category',
    ];

    const rows = entries.map((e) => {
      const availability = e.stock_qty > 0 ? 'in stock' : 'out of stock';
      const basePrice = e.compare_at_price_inr ?? e.price_inr;
      const salePrice = e.compare_at_price_inr ? `${e.price_inr.toFixed(2)} INR` : '';
      const productUrl = `${env.STORE_URL}/product/${e.slug}?variant=${encodeURIComponent(e.variant_sku)}&utm_source=instagram&utm_medium=shop_tag&utm_campaign=meta_catalog`;

      return [
        e.sku,
        e.item_group_id,
        e.title,
        e.description,
        availability,
        'new',
        `${basePrice.toFixed(2)} INR`,
        salePrice,
        productUrl,
        e.image_url,
        env.BRAND_NAME,
        e.google_product_category,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="tamarind-meta-catalog.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

feedsRouter.get('/meta-catalog.json', async (_req, res, next) => {
  try {
    const { data: products, source } = await listProducts();
    const entries = expandFeedEntries(products);
    const items = entries.map((e) => ({
      id: e.sku,
      item_group_id: e.item_group_id,
      title: e.title,
      availability: e.stock_qty > 0 ? 'in stock' : 'out of stock',
      price: `${e.price_inr.toFixed(2)} INR`,
      link: `${env.STORE_URL}/product/${e.slug}?variant=${encodeURIComponent(e.variant_sku)}&utm_source=instagram&utm_medium=shop_tag`,
      image_link: e.image_url,
      brand: env.BRAND_NAME,
      category: e.google_product_category,
    }));
    res.json({ brand: env.BRAND_NAME, count: items.length, source, items });
  } catch (err) {
    next(err);
  }
});

feedsRouter.get('/google-merchant.xml', async (_req, res, next) => {
  try {
    const { data: products } = await listProducts();
    const entries = expandFeedEntries(products);
    const itemsXml = entries
      .map((e) => {
        const productUrl = `${env.STORE_URL}/product/${e.slug}?variant=${encodeURIComponent(e.variant_sku)}&utm_source=google&utm_medium=shopping&utm_campaign=merchant_feed`;
        const availability = e.stock_qty > 0 ? 'in_stock' : 'out_of_stock';
        const priceTag = e.compare_at_price_inr
          ? `<g:price>${e.compare_at_price_inr.toFixed(2)} INR</g:price>\n      <g:sale_price>${e.price_inr.toFixed(2)} INR</g:sale_price>`
          : `<g:price>${e.price_inr.toFixed(2)} INR</g:price>`;

        return `    <item>
      <g:id>${escapeXml(e.sku)}</g:id>
      <g:item_group_id>${escapeXml(e.item_group_id)}</g:item_group_id>
      <g:title>${escapeXml(e.title)}</g:title>
      <g:description>${escapeXml(e.description)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(e.image_url)}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      ${priceTag}
      <g:brand>${escapeXml(env.BRAND_NAME)}</g:brand>
      <g:google_product_category>${escapeXml(e.google_product_category)}</g:google_product_category>
    </item>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(env.BRAND_NAME)} Product Feed</title>
    <link>${escapeXml(env.STORE_URL)}</link>
    <description>Premium Seedless Tamarind Pouches &amp; Classic Natural Tamarind Cover Packs (250g, 500g, 1kg)</description>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (err) {
    next(err);
  }
});
