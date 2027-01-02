import { ChevronDown, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { BRAND_CONFIG } from '../config/brand';
import { buildWhatsAppLink } from '../lib/whatsapp';

const FAQS = [
  {
    q: 'Is Sindhuja Fin Tamarind 100% seedless and chemical-free?',
    a: 'Yes. Every batch is harvested from heirloom Dindigul trees, naturally sun-cured without sulfur bleaching or chemical ripening, and hand-deseeded with zero added salt or preservatives.',
  },
  {
    q: 'How long does it stay fresh and how should I store it?',
    a: 'Our tamarind stays fresh and soft for up to 12 months. Keep it sealed in the resealable airtight pouch (or an airtight glass/steel jar) in a cool, dry pantry away from moisture.',
  },
  {
    q: 'How many days does delivery take & how are courier charges calculated?',
    a: 'Dindigul & nearby districts arrive in 1–2 business days, Rest of Tamil Nadu & Puducherry in 2–4 days, South India in 3–5 days, and Rest of India in 5–7 days. Live courier charges are automatically calculated at checkout from our Dindigul hub (624306) based on your PIN code and pack weight via Shiprocket.',
  },
  {
    q: 'Why do you only accept Prepaid Online Payments (No COD)?',
    a: 'As an artisanal organic food brand, prepaid checkout helps us dispatch fresh batches directly from Dindigul without courier return delays or extra COD handling fees.',
  },
  {
    q: 'Can I track my order after paying?',
    a: 'Yes! Right after checkout you get your Order ID (e.g. TAM-...), and you can check live Order Status, Delivery Status, and courier tracking anytime on our Track Order page.',
  },
  {
    q: 'Do you take bulk orders for weddings, temples, or restaurants?',
    a: 'Yes, we supply fresh 5kg and bulk packs for functions, catering, and restaurants. Tap the WhatsApp button below for wholesale pricing.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="border-t border-sand bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Common Questions
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold text-tamarind sm:text-4xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-sand bg-cream/40 transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="font-display text-base font-bold text-tamarind sm:text-lg">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-terracotta transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-sand/70 bg-white px-5 py-4 text-sm leading-relaxed text-tamarind/80">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <a
            href={buildWhatsAppLink(
              `Hi ${BRAND_CONFIG.name}! I have a question before placing my order.`,
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-cardamom/35 bg-cardamom/5 px-5 py-2.5 text-xs font-bold text-cardamom hover:bg-cardamom/10"
          >
            <MessageCircle className="h-4 w-4" />
            Still have a question? Chat on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
