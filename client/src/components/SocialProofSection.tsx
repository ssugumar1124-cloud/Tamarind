import { ArrowUpRight, Instagram, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';

export function SocialProofSection({ reelProducts }: { reelProducts: Product[] }) {
  const handle = (import.meta.env.VITE_INSTAGRAM_HANDLE as string | undefined) || 'tamarind.organics';

  return (
    <section className="border-t border-sand bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-terracotta">
              <Instagram className="h-4 w-4" />
              @{handle} • Shoppable Reels
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-tamarind sm:text-4xl">
              As Seen on Instagram &amp; YouTube Shorts
            </h2>
          </div>

          <Link
            to="/links"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-tamarind hover:text-terracotta"
          >
            Open Full Link-in-Bio Storefront
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {reelProducts.slice(0, 4).map((product) => (
            <Link
              key={product.slug}
              to={`/product/${product.slug}?utm_source=instagram&utm_medium=reel_showcase`}
              className="group relative overflow-hidden rounded-2xl border border-sand bg-cream aspect-[3/4]"
            >
              <img
                src={product.image_url}
                alt={product.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-tamarind/90 via-tamarind/20 to-transparent" />

              <div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-tamarind shadow">
                <Play className="h-4 w-4 fill-tamarind" />
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4 text-cream">
                <p className="text-[11px] font-bold uppercase tracking-wider text-turmeric">
                  Tap to Shop Reel
                </p>
                <p className="font-display text-lg font-bold leading-snug">{product.name}</p>
                <p className="mt-0.5 text-xs text-cream/85">₹{product.price_inr} • {product.weight_label}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
