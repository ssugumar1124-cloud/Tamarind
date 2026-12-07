import { ArrowLeft, Check, Leaf, MapPin, MessageCircle, Share2, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useCart } from '../context/CartContext';
import { trackCommerceEvent } from '../lib/analytics';
import { api } from '../lib/api';
import { buildProductWhatsAppUrl } from '../lib/whatsapp';
import type { Product } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getProductBySlug(slug)
      .then((res) => {
        setProduct(res.product);
        trackCommerceEvent('ViewContent', {
          valueInr: res.product.price_inr,
          contentIds: [res.product.sku],
        });
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleCopyInstagramShareUrl = () => {
    if (!product) return;
    const shareUrl = `${window.location.origin}/product/${product.slug}?utm_source=instagram&utm_medium=story_link&utm_campaign=product_share`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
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
          Back to Catalog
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
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-sand bg-white p-2 shadow-sm">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="aspect-square w-full rounded-2xl object-cover"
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

              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold text-tamarind">₹{product.price_inr}</span>
                {product.compare_at_price_inr && (
                  <span className="text-base text-tamarind/45 line-through">
                    ₹{product.compare_at_price_inr}
                  </span>
                )}
                <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-tamarind">
                  {product.weight_label}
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
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              {/* Quantity + Add to bag */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="inline-flex items-center rounded-full border border-sand bg-white px-2 py-1">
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
                    onClick={() => setQty((q) => Math.min(product.stock_qty, q + 1))}
                    className="px-3 py-1 text-base font-bold text-tamarind cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => addItem(product, qty)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-tamarind px-7 py-3.5 text-sm font-semibold text-cream shadow-md transition hover:bg-terracotta cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Bag • ₹{product.price_inr * qty}
                </button>
              </div>

              {/* Multi-platform Share / WhatsApp */}
              <div className="grid gap-3 sm:grid-cols-2 pt-2">
                <a
                  href={buildProductWhatsAppUrl(product)}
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
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
