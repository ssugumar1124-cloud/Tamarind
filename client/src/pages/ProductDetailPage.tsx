import { ArrowLeft, Check, Leaf, MapPin, MessageCircle, Share2, ShoppingBag, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { FaqSection } from '../components/FaqSection';
import { FssaiBadge } from '../components/FssaiBadge';
import { Navbar } from '../components/Navbar';
import { Pouch3DViewer } from '../components/Pouch3DViewer';
import { BRAND_CONFIG } from '../config/brand';
import { useCart } from '../context/CartContext';
import { DEFAULT_PRODUCTS } from '../data/defaultCatalog';
import { trackCommerceEvent } from '../lib/analytics';
import { api } from '../lib/api';
import { getDeliveryEstimate } from '../lib/delivery';
import { resolveTamarindImage } from '../lib/images';
import { buildProductWhatsAppUrl } from '../lib/whatsapp';
import type { Product, ProductVariant } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem, expressOrder } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [copiedShare, setCopiedShare] = useState(false);
  const [checkPin, setCheckPin] = useState('');
  const [pinEstimate, setPinEstimate] = useState<{
    place: string;
    daysText: string;
    dateRangeText: string;
  } | null>(null);
  const [pinCheckError, setPinCheckError] = useState<string | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const requestedVariantSku = searchParams.get('variant');

  const packImageForSku = (sku?: string, fallback?: string) => resolveTamarindImage(fallback, sku);

  useEffect(() => {
    const targetSlug = slug || 'organic-seedless-tamarind';
    setLoading(true);
    api
      .getProductBySlug(targetSlug)
      .then((res) => {
        setProduct(res.product);
        const variants = res.product.variants ?? [];
        const matched =
          (requestedVariantSku && variants.find((v) => v.sku === requestedVariantSku)) ||
          variants.find((v) => v.is_default) ||
          variants[0] ||
          null;
        setSelectedVariant(matched);
        setActiveImage(packImageForSku(matched?.sku, res.product.image_url));

        trackCommerceEvent('ViewContent', {
          valueInr: matched ? matched.price_inr : res.product.price_inr,
          contentIds: [matched ? matched.sku : res.product.sku],
        });
      })
      .catch(() => {
        const fallbackProd = DEFAULT_PRODUCTS.find((p) => p.slug === targetSlug);
        if (fallbackProd) {
          setProduct(fallbackProd);
          const variants = fallbackProd.variants;
          const matched =
            (requestedVariantSku && variants.find((v) => v.sku === requestedVariantSku)) ||
            variants.find((v) => v.is_default) ||
            variants[0];
          setSelectedVariant(matched);
          setActiveImage(packImageForSku(matched?.sku, fallbackProd.image_url));
        } else {
          setProduct(null);
        }
      })
      .finally(() => setLoading(false));
  }, [slug, requestedVariantSku]);

  const activePrice = selectedVariant ? selectedVariant.price_inr : (product?.price_inr ?? 0);
  const activeCompare = selectedVariant
    ? selectedVariant.compare_at_price_inr
    : (product?.compare_at_price_inr ?? null);
  const activeWeight = selectedVariant ? selectedVariant.label : (product?.weight_label ?? '');
  const activeStock = selectedVariant ? selectedVariant.stock_qty : (product?.stock_qty ?? 10);

  const handleSelectVariant = (v: ProductVariant) => {
    setSelectedVariant(v);
    setActiveImage(packImageForSku(v.sku, product?.image_url));
    const next = new URLSearchParams(searchParams);
    next.set('variant', v.sku);
    setSearchParams(next, { replace: true });
  };

  const handleCopyInstagramShareUrl = () => {
    if (!product) return;
    const variantParam = selectedVariant ? `variant=${encodeURIComponent(selectedVariant.sku)}&` : '';
    const shareUrl = `${window.location.origin}/product/${product.slug}?${variantParam}utm_source=instagram&utm_medium=story_link&utm_campaign=product_share`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const handleCheckPinDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = checkPin.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPinCheckError('Enter a valid 6-digit PIN code');
      setPinEstimate(null);
      return;
    }
    setCheckingPin(true);
    setPinCheckError(null);
    try {
      const res = await api.lookupPincode(clean);
      if (!res.found) {
        setPinCheckError('PIN code not found. Standard pan-India delivery: 4–7 business days.');
        setPinEstimate(null);
      } else {
        const est = getDeliveryEstimate(res.state, res.district);
        const area = res.places[0]?.name || res.district;
        setPinEstimate({
          place: `${area}, ${res.district}, ${res.state}`,
          daysText: est.daysText,
          dateRangeText: est.dateRangeText,
        });
      }
    } catch {
      setPinCheckError('Could not check PIN right now. Standard delivery: 3–7 business days.');
    } finally {
      setCheckingPin(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tamarind/70 hover:text-terracotta mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Packs
        </Link>

        {loading ? (
          <div className="h-96 animate-pulse rounded-3xl bg-sand/50" />
        ) : !product ? (
          <div className="rounded-3xl border border-sand bg-white p-12 text-center">
            <h1 className="font-display text-2xl font-bold text-tamarind">Product not found</h1>
            <Link to="/" className="mt-4 inline-block text-sm font-semibold text-terracotta underline">
              Return to Store
            </Link>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-3">
              <div className="mx-auto max-w-[340px] lg:max-w-none rounded-3xl border border-sand bg-white p-2.5 shadow-sm">
                <Pouch3DViewer
                  imageSrc={activeImage || product.image_url}
                  backImageSrc={
                    product.slug.includes('classic') || product.slug.includes('box')
                      ? '/images/tamarind/tamarind-classic-block.jpg'
                      : undefined
                  }
                  backLabel={
                    product.slug.includes('classic') || product.slug.includes('box')
                      ? 'Inside'
                      : 'Back'
                  }
                  alt={product.name}
                  weightLabel={activeWeight}
                  ingredients={product.ingredients}
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta">
                  <MapPin className="h-3.5 w-3.5" />
                  Harvested in {product.origin}
                </div>
                <h1 className="mt-2 font-display text-3xl font-bold text-tamarind sm:text-4xl">
                  {product.name}
                </h1>
                <p className="mt-2 text-base text-tamarind/70">{product.subtitle}</p>
              </div>

              {/* Weight Selector: 250g | 500g | 1kg */}
              {product.variants?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-tamarind">
                    Select Pack Weight
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {product.variants.map((v) => {
                      const active = selectedVariant?.sku === v.sku;
                      return (
                        <button
                          key={v.sku}
                          type="button"
                          onClick={() => handleSelectVariant(v)}
                          className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                            active
                              ? 'border-tamarind bg-tamarind text-cream shadow-sm'
                              : 'border-sand bg-white text-tamarind hover:border-turmeric'
                          }`}
                        >
                          <p className="text-sm font-bold">{v.label}</p>
                          <p className={`text-xs ${active ? 'text-turmeric' : 'text-tamarind/70'}`}>
                            ₹{v.price_inr}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold text-tamarind">₹{activePrice}</span>
                {activeCompare && (
                  <span className="text-base text-tamarind/45 line-through">₹{activeCompare}</span>
                )}
                <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-tamarind">
                  {activeWeight} Pack
                </span>
              </div>

              <p className="text-sm leading-relaxed text-tamarind/80">{product.description}</p>

              <div className="rounded-2xl border border-sand bg-white p-4 space-y-2 text-sm">
                <p className="font-semibold text-tamarind inline-flex items-center gap-1.5">
                  <Leaf className="h-4 w-4 text-cardamom" />
                  Ingredients
                </p>
                <p className="text-tamarind/75">{product.ingredients}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {product.certifications.map((c) => (
                    <span
                      key={c}
                      className="rounded-md bg-cardamom/10 px-2.5 py-1 text-xs font-semibold text-cardamom"
                    >
                      {c === 'FSSAI Certified' ? `FSSAI Lic. ${BRAND_CONFIG.fssaiNumber}` : c}
                    </span>
                  ))}
                </div>
              </div>

              {/* Quantity + Add to bag */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-full border border-sand bg-white px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-1 text-base font-bold text-tamarind cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-3 text-sm font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(activeStock, q + 1))}
                      className="px-3 py-1 text-base font-bold text-tamarind cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={activeStock <= 0}
                    onClick={() => addItem(product, selectedVariant ?? undefined, qty)}
                    className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-full border border-tamarind/25 bg-white px-5 py-3.5 text-sm font-semibold text-tamarind transition active:scale-95 hover:border-terracotta hover:text-terracotta cursor-pointer disabled:opacity-45"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Add to Bag
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => expressOrder(product, selectedVariant ?? undefined, qty)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-tamarind px-6 py-4 text-sm font-semibold text-cream shadow-md transition active:scale-[0.99] hover:bg-terracotta cursor-pointer disabled:opacity-45"
                >
                  {activeStock > 0 ? `Order Now • ₹${activePrice * qty}` : 'Out of Stock'}
                </button>
              </div>

              {/* Delivery PIN Checker */}
              <div className="rounded-2xl border border-sand bg-white p-4 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-tamarind">
                  <Truck className="h-4 w-4 text-cardamom" />
                  Check Delivery Time &amp; Expected Date
                </p>
                <form onSubmit={handleCheckPinDelivery} className="flex gap-2">
                  <input
                    value={checkPin}
                    onChange={(e) => setCheckPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit PIN (e.g. 600001)"
                    inputMode="numeric"
                    className="flex-1 rounded-xl border border-sand bg-cream px-3.5 py-2 text-xs font-semibold focus:border-turmeric focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={checkingPin}
                    className="rounded-xl bg-tamarind px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer disabled:opacity-55"
                  >
                    {checkingPin ? 'Checking...' : 'Check'}
                  </button>
                </form>
                {pinEstimate && (
                  <p className="text-xs text-cardamom font-medium">
                    ✓ Delivery to <strong>{pinEstimate.place}</strong>: {pinEstimate.daysText}{' '}
                    (Expected <strong>{pinEstimate.dateRangeText}</strong>)
                  </p>
                )}
                {pinCheckError && <p className="text-xs text-terracotta">{pinCheckError}</p>}
              </div>

              {/* Multi-platform Share / WhatsApp */}
              <div className="grid gap-3 sm:grid-cols-2 pt-2">
                <a
                  href={buildProductWhatsAppUrl(product, activeWeight, activePrice)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-cardamom/35 bg-white px-4 py-2.5 text-xs font-semibold text-cardamom hover:bg-cardamom/5"
                >
                  <MessageCircle className="h-4 w-4" />
                  Ask on WhatsApp Business
                </a>
                <button
                  type="button"
                  onClick={handleCopyInstagramShareUrl}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-sand bg-white px-4 py-2.5 text-xs font-semibold text-tamarind hover:border-turmeric cursor-pointer"
                >
                  {copiedShare ? (
                    <>
                      <Check className="h-4 w-4 text-cardamom" />
                      Copied Story UTM Link!
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4 text-terracotta" />
                      Copy Instagram Story Link
                    </>
                  )}
                </button>
              </div>

              <div className="rounded-2xl border border-sand bg-white p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-tamarind/55 font-semibold uppercase tracking-wider text-[10px]">
                    Shelf Life
                  </p>
                  <p className="mt-0.5 font-bold text-tamarind">12 Months (Cool &amp; Dry)</p>
                </div>
                <div>
                  <p className="text-tamarind/55 font-semibold uppercase tracking-wider text-[10px]">
                    Packaging
                  </p>
                  <p className="mt-0.5 font-bold text-tamarind">
                    {product.slug.includes('classic') || product.slug.includes('box')
                      ? 'Sealed Clear Cover + FSSAI Label'
                      : 'Resealable Airtight Pouch'}
                  </p>
                </div>
                <div>
                  <p className="text-tamarind/55 font-semibold uppercase tracking-wider text-[10px]">
                    Processing
                  </p>
                  <p className="mt-0.5 font-bold text-tamarind">
                    {product.slug.includes('classic') || product.slug.includes('box')
                      ? 'Sun-Cured Natural Block'
                      : 'Sun-Cured & Hand-Deseeded'}
                  </p>
                </div>
                <div>
                  <p className="text-tamarind/55 font-semibold uppercase tracking-wider text-[10px]">
                    Dispatch Hub
                  </p>
                  <p className="mt-0.5 font-bold text-tamarind">Dindigul, Tamil Nadu</p>
                </div>
                <div className="col-span-2 border-t border-sand/70 pt-2.5 flex items-center justify-between gap-2">
                  <p className="text-tamarind/55 font-semibold uppercase tracking-wider text-[10px]">
                    FSSAI Certified
                  </p>
                  <FssaiBadge compact />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <CustomerReviewsSection />
      <FaqSection />

      {/* Mobile Sticky Bottom Quick-Order Bar */}
      {!loading && product && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-sand bg-white/95 px-4 py-3 shadow-[0_-6px_20px_rgba(59,31,22,0.08)] backdrop-blur md:hidden">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
              {activeWeight} Pack × {qty}
            </p>
            <p className="font-display text-lg font-bold text-tamarind leading-tight">
              ₹{activePrice * qty}
            </p>
          </div>
          <button
            type="button"
            disabled={activeStock <= 0}
            onClick={() => expressOrder(product, selectedVariant ?? undefined, qty)}
            className="rounded-full bg-tamarind px-6 py-3 text-xs font-bold text-cream shadow transition active:scale-95 hover:bg-terracotta cursor-pointer disabled:opacity-45"
          >
            {activeStock > 0 ? 'Order Now →' : 'Sold Out'}
          </button>
        </div>
      )}
    </div>
  );
}
