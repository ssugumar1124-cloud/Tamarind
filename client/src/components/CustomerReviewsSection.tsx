import { CheckCircle2, Star } from 'lucide-react';

const REVIEWS = [
  {
    name: 'Lakshmi Narayanan',
    city: 'Chennai, TN',
    pack: '500g Pack',
    rating: 5,
    quote:
      'Suvai romba nalla irukku! Zero seeds, dissolves in 5 minutes for sambar and rasam. Packaging also airtight and clean.',
  },
  {
    name: 'Priya Venkatesh',
    city: 'Coimbatore, TN',
    pack: '1kg Family Pack',
    rating: 5,
    quote:
      'Ordered the 1kg family pack after seeing an Instagram Reel. Dark natural color without any sour chemical taste.',
  },
  {
    name: 'Karthik Subramanian',
    city: 'Bengaluru, KA',
    pack: '500g Pack',
    rating: 5,
    quote:
      'Used it for weekend puliyodarai — rich tangy depth and super clean pulp. Much better than supermarket packets.',
  },
  {
    name: 'Meenakshi Sundaram',
    city: 'Madurai, TN',
    pack: '250g Starter Pack',
    rating: 5,
    quote:
      'Started with 250g to test quality, immediately reordered 1kg for my parents. Delivered in 2 days!',
  },
  {
    name: 'Anitha Rajendran',
    city: 'Hyderabad, TS',
    pack: '500g Pack',
    rating: 5,
    quote:
      'Soft texture, no hard fibers or stones. Saves so much prep time during busy weekday morning cooking.',
  },
  {
    name: 'Suresh Babu',
    city: 'Salem, TN',
    pack: '1kg Family Pack',
    rating: 5,
    quote:
      'Pure Dharmapuri harvest quality. Resealable pouch keeps the tamarind fresh even after opening.',
  },
];

export function CustomerReviewsSection() {
  return (
    <section className="border-t border-sand bg-cream/60 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Verified Home Kitchens
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-tamarind sm:text-4xl">
              Loved by 2,500+ South Indian Homes
            </h2>
          </div>

          <div className="inline-flex items-center gap-3 rounded-2xl border border-sand bg-white px-4 py-2.5 shadow-2xs w-fit">
            <div className="flex items-center gap-0.5 text-turmeric">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-turmeric" />
              ))}
            </div>
            <div className="text-xs">
              <span className="font-bold text-tamarind">4.9 / 5</span>{' '}
              <span className="text-tamarind/65">Verified Rating</span>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {REVIEWS.map((review, idx) => (
            <article
              key={review.name}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="animate-fade-up flex flex-col justify-between rounded-2xl border border-sand bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-0.5 text-turmeric">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-turmeric" />
                    ))}
                  </div>
                  <span className="rounded-full bg-cardamom/10 px-2.5 py-0.5 text-[10px] font-bold text-cardamom">
                    {review.pack}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-tamarind/85">“{review.quote}”</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-sand/70 pt-3 text-xs">
                <div>
                  <p className="font-bold text-tamarind">{review.name}</p>
                  <p className="text-tamarind/60">{review.city}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cardamom">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified Buyer
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
