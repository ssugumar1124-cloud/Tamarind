import { CheckCircle2, MapPin, MessageCircle, Plus, Sparkles, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { FaqSection } from '../components/FaqSection';
import { HarvestStorySection } from '../components/HarvestStorySection';
import { Hero } from '../components/Hero';
import { Navbar } from '../components/Navbar';
import { Pouch3DViewer } from '../components/Pouch3DViewer';
import { RecipeIdeasSection } from '../components/RecipeIdeasSection';
import { SocialProofSection } from '../components/SocialProofSection';
import { BRAND_CONFIG } from '../config/brand';
import { useCart } from '../context/CartContext';
import { DEFAULT_PRODUCTS } from '../data/defaultCatalog';
import { api } from '../lib/api';
import { resolveTamarindImage } from '../lib/images';
import { buildProductWhatsAppUrl } from '../lib/whatsapp';
import type { Product, ProductVariant } from '../types';

export function HomePage() {
  const { addItem, expressOrder } = useCart();
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);

  useEffect(() => {
    const fetchCatalog = () => {
      api
        .getProducts()
        .then((res) => {
          if (res.products.length > 0) {
            setProducts(res.products);
          }
        })
        .catch(() => {
          // keep default catalog when offline
        });
    };

    fetchCatalog();
    window.addEventListener('focus', fetchCatalog);
    return () => window.removeEventListener('focus', fetchCatalog);
  }, []);

  const primaryProduct = products[0] ?? DEFAULT_PRODUCTS[0];
  const heroVariants: ProductVariant[] = primaryProduct?.variants ?? [];

  const renderProductSection = (product: Product, sectionIdx: number) => {
    const isClassicBox =
      product.slug.includes('classic') || product.slug.includes('box');
    const variants: ProductVariant[] = product.variants ?? [];

    return (
      <section key={product.slug} className={sectionIdx > 0 ? 'mt-16 pt-12 border-t border-sand' : ''}>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              {isClassicBox ? 'New • Sealed Cover Pack With FSSAI Label' : 'Premium Range • Seedless Pouches'}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-tamarind sm:text-4xl">
              {isClassicBox
                ? 'Classic Tamarind (Cover Pack) — 250g, 500g & 1kg'
                : 'Premium Seedless Tamarind — 250g, 500g & 1kg'}
            </h2>
            <p className="mt-1.5 text-sm text-tamarind/70">
              {isClassicBox
                ? 'Fresh natural Dindigul tamarind packed in a sealed clear cover with FSSAI Lic. 22426050000330 & address label.'
                : 'Premium hand-cleaned, sun-cured Dindigul seedless tamarind packed fresh for everyday cooking.'}
            </p>
          </div>
          {isClassicBox && (
            <span className="inline-flex self-start md:self-auto items-center gap-1.5 rounded-full bg-cardamom/15 px-3.5 py-1.5 text-xs font-bold text-cardamom">
              <Sparkles className="h-3.5 w-3.5" />
              Value Cover Packs
            </span>
          )}
        </div>

        {/* 3 Pack Size Cards: 250g, 500g, 1kg */}
        <div className="grid gap-5 sm:gap-6 md:grid-cols-3">
          {variants.map((variant, idx) => {
            const discountPct =
              variant.compare_at_price_inr && variant.compare_at_price_inr > variant.price_inr
                ? Math.round(
                    ((variant.compare_at_price_inr - variant.price_inr) /
                      variant.compare_at_price_inr) *
                      100,
                  )
                : null;

            const badgeText = isClassicBox
              ? variant.label === '500g'
                ? 'POPULAR COVER'
                : variant.label === '1kg'
                  ? 'FAMILY COVER'
                  : 'STARTER COVER'
              : variant.label === '500g'
                ? 'PREMIUM POPULAR'
                : variant.label === '1kg'
                  ? 'PREMIUM VALUE'
                  : 'PREMIUM TRIAL';

            const packImage = resolveTamarindImage(product.image_url, variant.sku);
            const cardTitle = isClassicBox
              ? `Classic Tamarind Cover — ${variant.label}`
              : `Premium Seedless Tamarind — ${variant.label}`;

            return (
              <article
                key={variant.sku}
                style={{ animationDelay: `${idx * 90}ms` }}
                className={`animate-fade-up group flex flex-col overflow-hidden rounded-3xl border bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  variant.is_default ? 'border-terracotta ring-2 ring-turmeric/35' : 'border-sand'
                }`}
              >
                <div className="relative bg-cream/50 p-2.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-tamarind/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-turmeric">
                        <Sparkles className="h-3 w-3" />
                        {badgeText}
                      </span>
                      {discountPct && (
                        <span className="rounded-full bg-terracotta px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cream">
                          Save {discountPct}%
                        </span>
                      )}
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-tamarind shadow-2xs">
                      {variant.label}
                    </span>
                  </div>

                  <Pouch3DViewer
                    imageSrc={packImage}
                    backImageSrc={
                      isClassicBox ? '/images/tamarind/tamarind-classic-block.jpg' : undefined
                    }
                    backLabel={isClassicBox ? 'Inside' : 'Back'}
                    alt={`${product.name} ${variant.label}`}
                    weightLabel={variant.label}
                    ingredients={product.ingredients}
                    compact
                  />
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-tamarind/60">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-terracotta" />
                      {product.origin}
                    </span>
                    <span
                      className={`font-semibold ${
                        variant.stock_qty > 0 ? 'text-cardamom' : 'text-terracotta'
                      }`}
                    >
                      {variant.stock_qty > 0 ? `In Stock (${variant.stock_qty})` : 'Out of Stock'}
                    </span>
                  </div>

                  <Link
                    to={`/product/${product.slug}?variant=${encodeURIComponent(variant.sku)}`}
                    className="hover:text-terracotta transition-colors"
                  >
                    <h3 className="font-display text-xl font-bold text-tamarind">{cardTitle}</h3>
                  </Link>
                  <p className="mt-1 text-sm text-tamarind/70">{variant.pack_subtitle}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {product.certifications.slice(0, 4).map((cert) => {
                      const label =
                        cert === 'FSSAI Certified'
                          ? `FSSAI Lic. ${BRAND_CONFIG.fssaiNumber}`
                          : cert;
                      return (
                        <span
                          key={cert}
                          className="rounded-md bg-cardamom/10 px-2 py-0.5 text-[11px] font-semibold text-cardamom"
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-sand/80 pt-4 mt-5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-tamarind">₹{variant.price_inr}</span>
                      {variant.compare_at_price_inr && (
                        <span className="text-xs text-tamarind/45 line-through">
                          ₹{variant.compare_at_price_inr}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 sm:flex-initial items-center justify-end gap-1.5">
                      <a
                        href={buildProductWhatsAppUrl(product, variant.label, variant.price_inr)}
                        target="_blank"
                        rel="noreferrer"
                        title="Ask on WhatsApp"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand text-cardamom transition active:scale-95 hover:border-cardamom hover:bg-cardamom/10"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        disabled={variant.stock_qty <= 0}
                        onClick={() => addItem(product, variant, 1)}
                        title="Add to Bag"
                        className="inline-flex items-center gap-1 rounded-full border border-tamarind/25 bg-white px-3.5 py-2.5 text-xs font-semibold text-tamarind transition active:scale-95 hover:border-tamarind cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Bag
                      </button>
                      <button
                        type="button"
                        disabled={variant.stock_qty <= 0}
                        onClick={() => expressOrder(product, variant, 1)}
                        className="inline-flex items-center justify-center gap-1 rounded-full bg-tamarind px-4 py-2.5 text-xs font-semibold text-cream transition active:scale-95 hover:bg-terracotta cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {variant.stock_qty > 0 ? 'Order Now' : 'Sold Out'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <Hero variants={heroVariants} />

      <main id="catalog" className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        {products.map((prod, idx) => renderProductSection(prod, idx))}

        {/* Quality Promise Strip */}
        <section className="mt-14 grid gap-6 rounded-3xl border border-sand bg-white p-6 sm:grid-cols-3 sm:p-8">
          <div className="space-y-1.5">
            <Sun className="h-5 w-5 text-turmeric" />
            <h3 className="font-display text-lg font-bold text-tamarind">Naturally Sun-Cured</h3>
            <p className="text-xs leading-relaxed text-tamarind/70">
              Slow-aged without chemical ripening or sulfur bleaching, preserving rich dark color and
              deep tanginess.
            </p>
          </div>
          <div className="space-y-1.5">
            <CheckCircle2 className="h-5 w-5 text-cardamom" />
            <h3 className="font-display text-lg font-bold text-tamarind">Premium &amp; Classic Choice</h3>
            <p className="text-xs leading-relaxed text-tamarind/70">
              Pick hand-deseeded Premium Seedless pouches or value Classic Natural sealed cover packs
              in 250g, 500g, and 1kg.
            </p>
          </div>
          <div className="space-y-1.5">
            <Sparkles className="h-5 w-5 text-terracotta" />
            <h3 className="font-display text-lg font-bold text-tamarind">Hygienically Packed Fresh</h3>
            <p className="text-xs leading-relaxed text-tamarind/70">
              Sealed in airtight pouches and clear cover packs with FSSAI &amp; address label to stay
              fresh for up to 12 months. FSSAI Lic. No: <strong className="text-tamarind">{BRAND_CONFIG.fssaiNumber}</strong>.
            </p>
          </div>
        </section>
      </main>

      <HarvestStorySection />
      <RecipeIdeasSection />
      <SocialProofSection product={primaryProduct} />
      <CustomerReviewsSection />
      <FaqSection />
    </div>
  );
}
