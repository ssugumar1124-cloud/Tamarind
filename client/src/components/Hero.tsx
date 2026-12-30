import { ArrowRight, Instagram, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProductVariant } from '../types';
import { FssaiBadge } from './FssaiBadge';

export function Hero({ variants = [] }: { variants?: ProductVariant[] }) {
  const priceLine =
    variants.length > 0
      ? variants.map((v) => `${v.label} (₹${v.price_inr})`).join(' • ')
      : '250g (₹169) • 500g (₹299) • 1kg (₹549)';
  return (
    <section className="relative overflow-hidden border-b border-sand bg-gradient-to-br from-cream via-sand/40 to-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-7 sm:gap-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-6 lg:px-8 lg:py-20">
        <h1 className="lg:col-span-7 lg:row-start-1 lg:self-end font-display text-3xl font-bold tracking-tight text-tamarind sm:text-5xl lg:text-6xl leading-[1.1] animate-fade-up">
          Premium Sun-Cured{' '}
          <span className="text-terracotta italic">Seedless Tamarind</span>
        </h1>

        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2 pb-5 lg:pb-0 animate-fade-up [animation-delay:100ms]">
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[290px] sm:max-w-[340px] shrink-0 animate-float-slow">
              <div className="relative overflow-hidden rounded-3xl border border-sand bg-white p-2.5 shadow-xl">
                <img
                  src="/images/tamarind/tamarind-combo-packs.jpg?v=logo2"
                  alt="Sindhuja Fin Seedless Tamarind 250g, 500g and 1kg Pouches"
                  fetchPriority="high"
                  decoding="async"
                  className="aspect-[3/4] w-full rounded-2xl bg-cream/40 object-contain"
                />
                <FssaiBadge compact className="absolute right-4 top-4 backdrop-blur" />
              </div>

              <div className="absolute -bottom-5 left-2 right-2 sm:-left-4 sm:right-auto rounded-2xl border border-sand bg-white/95 p-3.5 shadow-lg backdrop-blur">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cardamom">
                  Fresh Harvest • IG Viral
                </p>
                <p className="font-display text-base font-bold text-tamarind">
                  Sindhuja Fin Tamarind
                </p>
                <p className="text-xs text-tamarind/70">{priceLine}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 lg:row-start-2 lg:self-start space-y-5 sm:space-y-6 animate-fade-up [animation-delay:140ms]">
          <p className="max-w-xl text-sm text-tamarind/75 sm:text-lg leading-relaxed">
            Hand-deseeded <strong className="text-tamarind">Premium Seedless</strong> pouches &amp;
            fresh <strong className="text-tamarind">Classic Natural</strong> cover packs — zero
            preservatives, zero added salt. Available in{' '}
            <strong className="text-tamarind">250g, 500g &amp; 1kg</strong>.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1">
            <a
              href="#catalog"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-tamarind px-7 py-3.5 text-sm font-semibold text-cream shadow-md transition active:scale-[0.98] hover:bg-terracotta"
            >
              Choose Your Pack (250g–1kg)
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              to="/links"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-tamarind/20 bg-white px-6 py-3.5 text-sm font-semibold text-tamarind transition active:scale-[0.98] hover:border-terracotta hover:text-terracotta"
            >
              <Instagram className="h-4 w-4 text-terracotta" />
              Instagram Bio Shop
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4 border-t border-sand pt-5 sm:pt-6 max-w-lg">
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-tamarind/80">
              <Leaf className="h-4 w-4 shrink-0 text-cardamom" />
              <span>100% Seedless</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-tamarind/80">
              <ShieldCheck className="h-4 w-4 shrink-0 text-cardamom" />
              <span>Zero Preservatives</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-tamarind/80">
              <Sparkles className="h-4 w-4 shrink-0 text-turmeric" />
              <span>250g • 500g • 1kg</span>
            </div>
          </div>

          <FssaiBadge />
        </div>
      </div>
    </section>
  );
}
