import { ArrowUpRight, Instagram, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import type { Product } from '../types';

export function SocialProofSection({ product }: { product: Product }) {
  const handle = BRAND_CONFIG.instagramHandle;

  const reelCards = [
    {
      label: '250g Starter Pack',
      caption: 'Perfect for Everyday Rasam & Sambar',
      image: '/images/tamarind/tamarind-cooking-sambar.jpg',
      variant: product.variants?.[0],
    },
    {
      label: '500g Most Popular',
      caption: 'Our Bestselling Daily Kitchen Pouch',
      image: '/images/tamarind/tamarind-500g-pouch.jpg',
      variant: product.variants?.[1],
    },
    {
      label: '1kg Family Value',
      caption: 'Stock Up for Puliyodarai & Chutneys',
      image: '/images/tamarind/tamarind-1kg-pouch.jpg',
      variant: product.variants?.[2],
    },
    {
      label: 'Temple Puliyodarai',
      caption: 'Rich Tangy Tamarind Rice in Minutes',
      image: '/images/tamarind/tamarind-puliyodarai-rice.jpg',
      variant: product.variants?.[1],
    },
    {
      label: 'Dindigul Sun-Cured',
      caption: 'Hand-Deseeded & Naturally Dried',
      image: '/images/tamarind/tamarind-sun-drying.jpg',
      variant: product.variants?.[1],
    },
    {
      label: 'Tangy Imli Chutney',
      caption: 'Silky Pulp for Chaat & Marinades',
      image: '/images/tamarind/tamarind-chutney-dip.jpg',
      variant: product.variants?.[0],
    },
  ];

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

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {reelCards.map((card, idx) => (
            <Link
              key={card.label}
              to={`/product/${product.slug}?variant=${encodeURIComponent(card.variant?.sku ?? product.sku)}&utm_source=instagram&utm_medium=reel_showcase`}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="animate-fade-up group relative overflow-hidden rounded-2xl border border-sand bg-cream aspect-[3/4] transition active:scale-[0.99] hover:shadow-lg"
            >
              <img
                src={card.image}
                alt={`${product.name} ${card.label}`}
                className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-tamarind/90 via-tamarind/25 to-transparent" />

              <div className="absolute left-2.5 top-2.5 sm:left-3 sm:top-3 rounded-full bg-white/90 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-cardamom shadow">
                FSSAI: {BRAND_CONFIG.fssaiNumber}
              </div>

              <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/90 text-tamarind shadow">
                <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-tamarind" />
              </div>

              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5 text-cream">
                <p className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-turmeric">
                  Tap to Shop
                </p>
                <p className="font-display text-sm sm:text-xl font-bold leading-snug">
                  {card.label}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[10px] sm:text-xs text-cream/85">
                  {card.caption} • ₹{card.variant?.price_inr ?? product.price_inr}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
