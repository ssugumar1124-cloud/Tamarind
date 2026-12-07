import { ArrowRight, Instagram, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-sand bg-gradient-to-br from-cream via-sand/40 to-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-turmeric/35 bg-white/80 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-tamarind">
            <Sparkles className="h-3.5 w-3.5 text-turmeric" />
            Direct from Dharmapuri Farms • 250g | 500g | 1kg
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-tamarind sm:text-5xl lg:text-6xl leading-[1.08]">
            Pure Sun-Cured{' '}
            <span className="text-terracotta italic">Seedless Tamarind</span>
          </h1>

          <p className="max-w-xl text-base text-tamarind/75 sm:text-lg leading-relaxed">
            Hand-deseeded heirloom tamarind aged naturally for rich tangy depth — zero
            preservatives, zero added salt, and zero husks. Available in{' '}
            <strong className="text-tamarind">250g, 500g &amp; 1kg</strong> fresh-sealed packs.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <a
              href="#catalog"
              className="inline-flex items-center gap-2 rounded-full bg-tamarind px-7 py-3.5 text-sm font-semibold text-cream shadow-md transition hover:bg-terracotta"
            >
              Choose Your Pack (250g–1kg)
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              to="/links"
              className="inline-flex items-center gap-2 rounded-full border border-tamarind/20 bg-white px-6 py-3.5 text-sm font-semibold text-tamarind transition hover:border-terracotta hover:text-terracotta"
            >
              <Instagram className="h-4 w-4 text-terracotta" />
              Instagram Bio Shop
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-sand pt-6 max-w-lg">
            <div className="flex items-center gap-2 text-xs font-medium text-tamarind/80">
              <Leaf className="h-4 w-4 shrink-0 text-cardamom" />
              100% Seedless &amp; Pure
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-tamarind/80">
              <ShieldCheck className="h-4 w-4 shrink-0 text-cardamom" />
              Zero Preservatives
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-tamarind/80">
              <Sparkles className="h-4 w-4 shrink-0 text-turmeric" />
              250g • 500g • 1kg
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-md">
            <div className="overflow-hidden rounded-3xl border border-sand bg-white p-2.5 shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80"
                alt="Sun-Dried Organic Seedless Tamarind"
                className="aspect-[4/5] w-full rounded-2xl object-cover"
              />
            </div>

            <div className="absolute -bottom-5 -left-4 rounded-2xl border border-sand bg-white/95 p-4 shadow-lg backdrop-blur sm:-left-6">
              <p className="text-[11px] font-bold uppercase tracking-wider text-cardamom">
                Fresh Harvest • IG Viral
              </p>
              <p className="font-display text-base font-bold text-tamarind">
                Seedless Organic Tamarind
              </p>
              <p className="text-xs text-tamarind/70">250g (₹169) • 500g (₹299) • 1kg (₹549)</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
