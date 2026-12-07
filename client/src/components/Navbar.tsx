import { Instagram, Link2, Search, Settings2, ShoppingBag, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { useCart } from '../context/CartContext';

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export function Navbar({ searchQuery = '', onSearchChange }: NavbarProps) {
  const { totalItems, openCart } = useCart();
  const location = useLocation();

  const navLinkClass = (path: string) =>
    `text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'text-terracotta underline decoration-turmeric decoration-2 underline-offset-8'
        : 'text-tamarind/80 hover:text-tamarind'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-cream/90 backdrop-blur-md">
      {/* Top social announcement bar */}
      <div className="bg-tamarind px-4 py-1.5 text-center text-xs font-medium text-cream">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-turmeric" />
          Free Pan-India Shipping on prepaid orders above ₹799 • Fresh Harvest Batch Live
        </span>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tamarind text-turmeric shadow-sm transition-transform group-hover:scale-105">
            <span className="font-display text-xl font-bold">{BRAND_CONFIG.shortMark}</span>
          </div>
          <div>
            <p className="font-display text-xl font-bold tracking-tight text-tamarind leading-none">
              {BRAND_CONFIG.name}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-tamarind/60">
              {BRAND_CONFIG.tagline}
            </p>
          </div>
        </Link>

        {/* Nav links */}
        <nav className="hidden items-center gap-7 md:flex">
          <Link to="/" className={navLinkClass('/')}>
            Shop Pantry
          </Link>
          <Link to="/links" className={`${navLinkClass('/links')} inline-flex items-center gap-1.5`}>
            <Instagram className="h-4 w-4 text-terracotta" />
            Link-in-Bio Shop
          </Link>
          <Link to="/integrations" className={`${navLinkClass('/integrations')} inline-flex items-center gap-1.5`}>
            <Settings2 className="h-4 w-4 text-cardamom" />
            Platform Hub
          </Link>
        </nav>

        {/* Search + Actions */}
        <div className="flex items-center gap-2.5">
          {onSearchChange && (
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tamarind/45" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search tamarind, turmeric..."
                className="w-48 rounded-full border border-sand bg-white/80 py-1.5 pl-9 pr-3 text-sm text-tamarind placeholder:text-tamarind/40 focus:border-turmeric focus:outline-none lg:w-60"
              />
            </div>
          )}

          <Link
            to="/links"
            title="Instagram Link-in-Bio"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-white text-tamarind transition hover:border-turmeric md:hidden"
          >
            <Link2 className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex items-center gap-2 rounded-full bg-tamarind px-4 py-2 text-sm font-semibold text-cream shadow-sm transition hover:bg-terracotta cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Bag</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-turmeric px-1.5 text-xs font-bold text-tamarind">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
