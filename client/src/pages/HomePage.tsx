import { useEffect, useState } from 'react';
import { Hero } from '../components/Hero';
import { Navbar } from '../components/Navbar';
import { ProductCard } from '../components/ProductCard';
import { SocialProofSection } from '../components/SocialProofSection';
import { api } from '../lib/api';
import type { Category, Product } from '../types';

export function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reelProducts, setReelProducts] = useState<Product[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<string>('');

  useEffect(() => {
    api.getCategories().then((res) => setCategories(res.categories)).catch(() => {});
    api.getProducts({ reel: true }).then((res) => setReelProducts(res.products)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getProducts({
        category: activeCategory,
        q: searchQuery.trim() || undefined,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setDataSource(res.source);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeCategory, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <Hero />

      <main id="catalog" className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Small-Batch Collection
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-tamarind sm:text-4xl">
              Crafted for Everyday Nourishment
            </h2>
          </div>

          {dataSource && (
            <span className="inline-flex w-fit items-center rounded-full border border-sand bg-white px-3 py-1 text-[11px] font-medium text-tamarind/65">
              Catalog source: <strong className="ml-1 uppercase">{dataSource}</strong>
            </span>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-tamarind text-cream shadow-xs'
                : 'border border-sand bg-white text-tamarind hover:border-turmeric'
            }`}
          >
            All Pantry Essentials
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                activeCategory === cat.slug
                  ? 'bg-tamarind text-cream shadow-xs'
                  : 'border border-sand bg-white text-tamarind hover:border-turmeric'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 animate-pulse rounded-2xl border border-sand bg-sand/40" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-sand bg-white p-12 text-center">
            <p className="font-display text-xl font-semibold text-tamarind">No matching products found</p>
            <p className="mt-1 text-sm text-tamarind/60">
              Try clearing your search or switching categories.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
      </main>

      <SocialProofSection reelProducts={reelProducts} />
    </div>
  );
}
