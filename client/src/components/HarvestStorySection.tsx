import { CheckCircle2, Leaf, Sun, Sparkles } from 'lucide-react';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Heirloom Dindigul Orchards',
    desc: 'Harvested from mature, naturally grown tamarind trees in Dindigul without chemical ripening sprays.',
    image: '/images/tamarind/tamarind-tree-orchard.jpg',
    icon: Leaf,
  },
  {
    step: '02',
    title: 'Traditional Sun-Curing',
    desc: 'Slowly sun-cured on clean woven bamboo mats to lock in deep mahogany color and rich tangy aroma.',
    image: '/images/tamarind/tamarind-sun-drying.jpg',
    icon: Sun,
  },
  {
    step: '03',
    title: 'Hand-Deseeded & Sorted',
    desc: 'Every pod is carefully hand-deseeded and fiber-sorted so you get pure, soft tamarind pulp.',
    image: '/images/tamarind/tamarind-hand-deseeding.jpg',
    icon: CheckCircle2,
  },
  {
    step: '04',
    title: 'Freshness-Sealed Pouches',
    desc: 'Hygienically packed in food-grade resealable pouches with zero preservatives and zero added salt.',
    image: '/images/tamarind/tamarind-harvest-closeup.jpg',
    icon: Sparkles,
  },
];

export function HarvestStorySection() {
  return (
    <section className="border-t border-sand bg-cream/70 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Farm to Kitchen
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold text-tamarind sm:text-4xl">
            How Our Seedless Tamarind Is Crafted
          </h2>
          <p className="mt-2 text-sm text-tamarind/70 leading-relaxed">
            From Dindigul orchards to your kitchen pantry — 4 careful steps with zero shortcuts,
            zero sulfur bleaching, and zero artificial color.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEY_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                style={{ animationDelay: `${idx * 80}ms` }}
                className="animate-fade-up flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-cream/50 p-2">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full rounded-2xl object-contain"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-tamarind/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-turmeric">
                    Step {item.step}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-1.5 flex items-center gap-2 text-cardamom">
                    <Icon className="h-4 w-4 shrink-0" />
                    <h3 className="font-display text-lg font-bold text-tamarind">{item.title}</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-tamarind/70">{item.desc}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
