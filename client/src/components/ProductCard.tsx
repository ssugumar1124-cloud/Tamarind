import { MapPin, MessageCircle, Plus, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { useCart } from '../context/CartContext';
import { buildProductWhatsAppUrl } from '../lib/whatsapp';
import type { Product } from '../types';

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  const discountPct =
    product.compare_at_price_inr && product.compare_at_price_inr > product.price_inr
      ? Math.round(((product.compare_at_price_inr - product.price_inr) / product.compare_at_price_inr) * 100)
      : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/product/${product.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-cream/50 p-2">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full rounded-xl object-contain transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_reel_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-tamarind/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-turmeric backdrop-blur">
              <Sparkles className="h-3 w-3" />
              Reel Pick
            </span>
          )}
          {discountPct && (
            <span className="rounded-full bg-terracotta px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cream">
              Save {discountPct}%
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-cardamom shadow-sm border border-cardamom/20">
          FSSAI: {BRAND_CONFIG.fssaiNumber}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1.5 flex items-center justify-between text-xs text-tamarind/60">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-terracotta" />
            {product.origin}
          </span>
          <span className="font-medium">{product.weight_label}</span>
        </div>

        <Link to={`/product/${product.slug}`} className="group-hover:text-terracotta transition-colors">
          <h3 className="font-display text-lg font-bold leading-snug text-tamarind">{product.name}</h3>
        </Link>
        <p className="mt-1 line-clamp-2 text-sm text-tamarind/70">{product.subtitle}</p>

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

        <div className="mt-auto flex items-center justify-between gap-2 pt-5 border-t border-sand/80 mt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-tamarind">₹{product.price_inr}</span>
              {product.compare_at_price_inr && (
                <span className="text-xs text-tamarind/45 line-through">
                  ₹{product.compare_at_price_inr}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={buildProductWhatsAppUrl(product)}
              target="_blank"
              rel="noreferrer"
              title="Ask on WhatsApp"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand text-cardamom transition hover:border-cardamom hover:bg-cardamom/10"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => addItem(product, undefined, 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-4 py-2 text-xs font-semibold text-cream transition hover:bg-terracotta cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
