import { ArrowUpRight, Instagram, MessageCircle, Plus, Sparkles, Store, Youtube } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { FssaiBadge } from '../components/FssaiBadge';
import { useCart } from '../context/CartContext';
import { DEFAULT_PRODUCTS, DEFAULT_SOCIAL_LINKS } from '../data/defaultCatalog';
import { api } from '../lib/api';
import { resolveTamarindImage } from '../lib/images';
import { buildWhatsAppLink } from '../lib/whatsapp';
import type { Product, SocialLinkItem } from '../types';

/**
 * Dedicated Mobile-First Link-in-Bio Shoppable Page (/links)
 * Put yourdomain.com/links in your Instagram Bio, YouTube Shorts, Threads & TikTok!
 */
export function BioLinksPage() {
  const { addItem, expressOrder, totalItems, openCart } = useCart();
  const [links, setLinks] = useState<SocialLinkItem[]>(DEFAULT_SOCIAL_LINKS);
  const [reelProducts, setReelProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [handle, setHandle] = useState(BRAND_CONFIG.instagramHandle);

  useEffect(() => {
    const fetchBio = () => {
      api
        .getSocialLinks()
        .then((res) => {
          setLinks(res.links);
          setReelProducts(res.reel_products.length > 0 ? res.reel_products : DEFAULT_PRODUCTS);
          setHandle(res.instagram_handle);
        })
        .catch(() => {
          setLinks(DEFAULT_SOCIAL_LINKS);
          setReelProducts(DEFAULT_PRODUCTS);
        });
    };
    fetchBio();
    window.addEventListener('focus', fetchBio);
    return () => window.removeEventListener('focus', fetchBio);
  }, []);

  const formatLinkTitle = (title: string, targetUrl: string) => {
    const allVariants = reelProducts.flatMap((p) => p.variants ?? []);
    const matchedVariant = allVariants.find((v) => targetUrl.includes(`variant=${v.sku}`));
    if (!matchedVariant) return title;
    return title.replace(/\(₹[\d.]+\)/, `(₹${matchedVariant.price_inr})`);
  };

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
            Pure sun-cured seedless tamarind in <strong>250g, 500g &amp; 1kg</strong> packs.
            Prepaid online checkout • Live courier rates by PIN code at checkout.
          </p>
          <div className="pt-0.5">
            <FssaiBadge dark />
          </div>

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
              href={buildWhatsAppLink('Hi! Found your Tamarind packs from your Instagram Bio.')}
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
                src={resolveTamarindImage(item.image_url, item.target_url)}
                alt={item.title}
                className="h-20 w-[60px] shrink-0 rounded-xl bg-white/95 object-contain p-0.5 shadow-xs"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-turmeric/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-turmeric">
                  {item.badge}
                </span>
                <p className="truncate text-sm font-bold text-cream mt-0.5">
                  {formatLinkTitle(item.title, item.target_url)}
                </p>
                <p className="truncate text-xs text-cream/70">{item.subtitle}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-turmeric" />
            </Link>
          ))}
        </div>

        {/* 1-Tap Add Packs (Premium Seedless & Classic Box) */}
        {reelProducts.map((tamarindProduct) => (
          <div key={tamarindProduct.slug} className="space-y-3 pt-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-turmeric">
              <Sparkles className="h-3.5 w-3.5" />
              {tamarindProduct.slug.includes('classic') || tamarindProduct.slug.includes('box')
                ? 'Classic Tamarind Cover Packs'
                : 'Premium Seedless Pouches'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {tamarindProduct.variants.map((variant) => (
                <div
                  key={variant.sku}
                  className="flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 rounded-2xl border border-white/10 bg-cream p-3 text-tamarind"
                >
                  <div className="h-20 w-15 sm:h-auto sm:w-full shrink-0 sm:mb-2 overflow-hidden rounded-xl bg-white p-1">
                    <img
                      src={resolveTamarindImage(tamarindProduct.image_url, variant.sku)}
                      alt={`${tamarindProduct.name} ${variant.label}`}
                      className="h-full w-full sm:aspect-[3/4] rounded-lg object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold">{variant.label} Pack</p>
                        <button
                          type="button"
                          onClick={() => addItem(tamarindProduct, variant, 1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-tamarind/25 text-tamarind hover:bg-sand cursor-pointer"
                          title={`Add ${variant.label} to bag`}
                          aria-label={`Add ${variant.label} to bag`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-tamarind/65 sm:hidden truncate">
                        {variant.pack_subtitle}
                      </p>
                      <p className="text-sm font-bold text-terracotta mt-0.5">₹{variant.price_inr}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => expressOrder(tamarindProduct, variant, 1)}
                      className="mt-2 sm:mt-2.5 w-full rounded-full bg-tamarind py-2 sm:py-1.5 text-xs sm:text-[11px] font-bold text-cream transition active:scale-95 hover:bg-terracotta cursor-pointer"
                    >
                      Order Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
