import { ArrowUpRight, Instagram, MessageCircle, Plus, Sparkles, Store, Youtube } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import { buildWhatsAppLink } from '../lib/whatsapp';
import type { Product, SocialLinkItem } from '../types';

/**
 * Dedicated Mobile-First Link-in-Bio Shoppable Page (/links)
 * Put yourdomain.com/links in your Instagram Bio, YouTube Shorts, Threads & TikTok!
 */
export function BioLinksPage() {
  const { addItem, totalItems, openCart } = useCart();
  const [links, setLinks] = useState<SocialLinkItem[]>([]);
  const [reelProducts, setReelProducts] = useState<Product[]>([]);
  const [handle, setHandle] = useState(BRAND_CONFIG.instagramHandle);

  useEffect(() => {
    api
      .getSocialLinks()
      .then((res) => {
        setLinks(res.links);
        setReelProducts(res.reel_products);
        setHandle(res.instagram_handle);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-tamarind via-tamarind to-[#24120C] px-4 py-10 text-cream">
      <div className="mx-auto max-w-md space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-white/20"
          >
            <Store className="h-3.5 w-3.5 text-turmeric" />
            Full Storefront
          </Link>
          <button
            type="button"
            onClick={openCart}
            className="rounded-full bg-turmeric px-3.5 py-1.5 text-xs font-bold text-tamarind cursor-pointer"
          >
            Bag ({totalItems})
          </button>
        </div>

        {/* Profile Header */}
        <div className="text-center space-y-3 pt-2">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-turmeric bg-cream text-tamarind shadow-xl">
            <span className="font-display text-3xl font-bold">{BRAND_CONFIG.shortMark}</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-cream">{BRAND_CONFIG.name}</h1>
            <p className="text-xs font-medium text-turmeric">@{handle}</p>
          </div>
          <p className="text-xs text-cream/75 leading-relaxed">
            Small-batch aged tamarind, Erode heirloom turmeric &amp; wood-pressed oils.
            Prepaid online checkout • Free shipping ₹799+.
          </p>

          <div className="flex justify-center gap-2.5 pt-1">
            <a
              href={`https://instagram.com/${handle}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold hover:bg-white/20"
            >
              <Instagram className="h-3.5 w-3.5 text-turmeric" /> IG
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold hover:bg-white/20"
            >
              <Youtube className="h-3.5 w-3.5 text-turmeric" /> Shorts
            </a>
            <a
              href={buildWhatsAppLink('Hi Tamarind Organics! Found you from your Instagram Bio.')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-[#1E8E5A] px-3 py-1.5 text-[11px] font-semibold"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Us
            </a>
          </div>
        </div>

        {/* Featured Bio Links */}
        <div className="space-y-3">
          {links.map((item) => (
            <Link
              key={item.id}
              to={item.target_url}
              className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur transition hover:bg-white/15"
            >
              <img
                src={item.image_url}
                alt={item.title}
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-turmeric/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-turmeric">
                  {item.badge}
                </span>
                <p className="truncate text-sm font-bold text-cream mt-0.5">{item.title}</p>
                <p className="truncate text-xs text-cream/70">{item.subtitle}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-turmeric" />
            </Link>
          ))}
        </div>

        {/* Quick-Add Reel Picks */}
        <div className="space-y-3 pt-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-turmeric">
            <Sparkles className="h-3.5 w-3.5" />
            1-Tap Add From Recent Reels
          </p>
          <div className="grid grid-cols-2 gap-3">
            {reelProducts.slice(0, 4).map((product) => (
              <div
                key={product.slug}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-cream text-tamarind"
              >
                <Link to={`/product/${product.slug}?utm_source=instagram&utm_medium=bio_grid`}>
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="aspect-square w-full object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-3">
                  <p className="line-clamp-2 text-xs font-bold leading-snug">{product.name}</p>
                  <div className="mt-auto flex items-center justify-between pt-2.5">
                    <span className="text-xs font-bold">₹{product.price_inr}</span>
                    <button
                      type="button"
                      onClick={() => addItem(product, 1)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-tamarind text-cream hover:bg-terracotta cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
