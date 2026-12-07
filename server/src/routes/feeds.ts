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

/**
 * Instagram Shopping & Facebook Commerce Manager Product Feed (CSV)
 * Connect this endpoint URL inside Meta Commerce Manager -> Data Sources -> Scheduled Feed.
 */
feedsRouter.get('/meta-catalog.csv', async (_req, res, next) => {
  try {
    const { data: products } = await listProducts();
    const headers = [
      'id',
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

    const rows = products.map((p) => {
      const availability = p.stock_qty > 0 ? 'in stock' : 'out of stock';
      const basePrice = p.compare_at_price_inr ?? p.price_inr;
      const salePrice = p.compare_at_price_inr ? `${p.price_inr.toFixed(2)} INR` : '';
      const productUrl = `${env.STORE_URL}/product/${p.slug}?utm_source=instagram&utm_medium=shop_tag&utm_campaign=meta_catalog`;

      return [
        p.sku,
        p.name,
        `${p.subtitle}. ${p.description}`,
        availability,
        'new',
        `${basePrice.toFixed(2)} INR`,
        salePrice,
        productUrl,
        p.image_url,
        env.BRAND_NAME,
        p.google_product_category,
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

/**
 * JSON version of Meta Catalog for previewing inside the Admin Integrations dashboard
 */
feedsRouter.get('/meta-catalog.json', async (_req, res, next) => {
  try {
    const { data: products, source } = await listProducts();
    const items = products.map((p) => ({
      id: p.sku,
      title: p.name,
      availability: p.stock_qty > 0 ? 'in stock' : 'out of stock',
      price: `${p.price_inr.toFixed(2)} INR`,
      link: `${env.STORE_URL}/product/${p.slug}?utm_source=instagram&utm_medium=shop_tag`,
      image_link: p.image_url,
      brand: env.BRAND_NAME,
      category: p.google_product_category,
    }));
    res.json({ brand: env.BRAND_NAME, count: items.length, source, items });
  } catch (err) {
    next(err);
  }
});

/**
 * Google Merchant Center RSS 2.0 XML Product Feed
 * Connect this URL inside Google Merchant Center -> Products -> Feeds -> Scheduled Fetch.
 */
feedsRouter.get('/google-merchant.xml', async (_req, res, next) => {
  try {
    const { data: products } = await listProducts();
    const itemsXml = products
      .map((p) => {
        const productUrl = `${env.STORE_URL}/product/${p.slug}?utm_source=google&utm_medium=shopping&utm_campaign=merchant_feed`;
        const availability = p.stock_qty > 0 ? 'in_stock' : 'out_of_stock';
        const priceTag = p.compare_at_price_inr
          ? `<g:price>${p.compare_at_price_inr.toFixed(2)} INR</g:price>\n      <g:sale_price>${p.price_inr.toFixed(2)} INR</g:sale_price>`
          : `<g:price>${p.price_inr.toFixed(2)} INR</g:price>`;

        return `    <item>
      <g:id>${escapeXml(p.sku)}</g:id>
      <g:title>${escapeXml(p.name)}</g:title>
      <g:description>${escapeXml(`${p.subtitle}. ${p.description}`)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(p.image_url)}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      ${priceTag}
      <g:brand>${escapeXml(env.BRAND_NAME)}</g:brand>
      <g:google_product_category>${escapeXml(p.google_product_category)}</g:google_product_category>
    </item>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(env.BRAND_NAME)} Product Feed</title>
    <link>${escapeXml(env.STORE_URL)}</link>
    <description>Organic Tamarind, Single-Origin Spices &amp; Cold-Pressed Oils</description>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (err) {
    next(err);
  }
});
