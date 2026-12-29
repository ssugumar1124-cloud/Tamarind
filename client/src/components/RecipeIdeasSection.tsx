import { Clock, Utensils } from 'lucide-react';

const RECIPES = [
  {
    title: 'Everyday Sambar & Rasam',
    prepTime: '5 min soak',
    tip: 'Soak a small lemon-sized ball of seedless tamarind in warm water for 5 minutes and squeeze — zero seeds or husk to strain.',
    image: '/images/tamarind/tamarind-cooking-sambar.jpg',
    tag: 'Daily Essential',
  },
  {
    title: 'Temple-Style Puliyodarai',
    prepTime: 'Rich tangy paste',
    tip: 'Simmer thick tamarind extract with gingelly oil, curry leaves, roasted peanuts, and mustard for authentic kovil puliyodarai.',
    image: '/images/tamarind/tamarind-puliyodarai-rice.jpg',
    tag: 'Festive Favorite',
  },
  {
    title: 'Sweet & Tangy Imli Chutney',
    prepTime: '10 min simmer',
    tip: 'Blend soaked pulp with organic jaggery, roasted cumin, and dry ginger for silky chaat chutney and samosa dips.',
    image: '/images/tamarind/tamarind-chutney-dip.jpg',
    tag: 'Snack Time',
  },
];

export function RecipeIdeasSection() {
  return (
    <section className="border-t border-sand bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-terracotta">
              <Utensils className="h-3.5 w-3.5" />
              Kitchen Inspiration
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-tamarind sm:text-4xl">
              Made for Authentic South Indian Cooking
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-tamarind/70 max-w-md">
            Soft, moist, seedless pulp dissolves faster and gives richer color than hard, seeded
            market tamarind.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {RECIPES.map((recipe, idx) => (
            <article
              key={recipe.title}
              style={{ animationDelay: `${idx * 80}ms` }}
              className="animate-fade-up flex flex-col overflow-hidden rounded-3xl border border-sand bg-cream/40 shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-white p-2">
                <img
                  src={recipe.image}
                  alt={recipe.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full rounded-2xl object-contain"
                />
                <span className="absolute left-4 top-4 rounded-full bg-cardamom px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  {recipe.tag}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-tamarind">{recipe.title}</h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-terracotta border border-sand">
                    <Clock className="h-3 w-3" />
                    {recipe.prepTime}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-tamarind/75">{recipe.tip}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
