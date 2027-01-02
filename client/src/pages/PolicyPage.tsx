import { ArrowLeft, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { BRAND_CONFIG } from '../config/brand';
import { buildWhatsAppLink } from '../lib/whatsapp';

export type PolicySlug = 'privacy' | 'terms' | 'shipping' | 'refund' | 'contact';

interface PolicySection {
  heading: string;
  body: string;
}

const POLICIES: Record<Exclude<PolicySlug, 'contact'>, { title: string; updated: string; sections: PolicySection[] }> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: `When you place an order on ${BRAND_CONFIG.name}, we collect your name, email address, phone number (and optional alternative delivery number), shipping address, and PIN code solely to process and deliver your order.`,
      },
      {
        heading: '2. Payment Security (Razorpay)',
        body: 'All online payments are processed securely through Razorpay (PCI-DSS compliant). We never store your UPI PIN, debit/credit card numbers, or netbanking passwords on our servers.',
      },
      {
        heading: '3. Analytics & Social Channels',
        body: 'We use campaign attribution tags (UTM parameters) to understand which platform (such as Instagram, YouTube, or WhatsApp) referred your visit. We never sell or rent customer data to third parties.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Store & Product Information',
        body: `${BRAND_CONFIG.name} (FSSAI Lic. No: ${BRAND_CONFIG.fssaiNumber}) supplies sun-dried seedless tamarind in 250g, 500g, and 1kg packs. All prices are listed in Indian Rupees (INR) inclusive of applicable packaging charges.`,
      },
      {
        heading: '2. Prepaid Online Orders',
        body: 'We currently accept prepaid online payments via Razorpay (UPI, Cards, Netbanking). Orders are confirmed once payment verification succeeds.',
      },
      {
        heading: '3. Governing Law',
        body: 'All transactions and disputes are subject to the jurisdiction of courts in Tamil Nadu, India.',
      },
    ],
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Dispatch Timeline',
        body: 'Confirmed orders are hygienically packed and dispatched within 24 to 48 business hours (Monday to Saturday).',
      },
      {
        heading: '2. Shipping Charges',
        body: 'Courier charges are calculated live at checkout based on your delivery PIN code and total pack weight via our Shiprocket courier partners (with transparent zone/weight fallback rates if live lookup is temporarily unavailable).',
      },
      {
        heading: '3. Delivery Duration by Region',
        body: 'Dindigul, Madurai, Theni, Karur, Tiruchirappalli & Coimbatore: 1–2 business days • Rest of Tamil Nadu & Puducherry: 2–4 business days • Karnataka, Kerala, Andhra Pradesh & Telangana: 3–5 business days • Rest of India: 5–7 business days.',
      },
    ],
  },
  refund: {
    title: 'Cancellation & Refund Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Order Cancellations',
        body: 'You may request an order cancellation directly on our Track Order page (verified with your checkout phone number) or via WhatsApp/email before the order is packed or dispatched. Once packed or shipped, orders cannot be cancelled.',
      },
      {
        heading: '2. Damaged or Wrong Pack Replacement',
        body: 'Because tamarind is a perishable food product, returns are accepted only if you receive a damaged seal, leaked pack, or incorrect weight (250g/500g/1kg). Please share an unboxing photo/video within 48 hours of delivery.',
      },
      {
        heading: '3. Refund Timeline',
        body: 'Approved refunds are initiated back to your original Razorpay payment method (UPI / Card / Bank Account) within 5–7 business days.',
      },
    ],
  },
};

export function PolicyPage({ type }: { type: PolicySlug }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tamarind/70 hover:text-terracotta mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Store
        </Link>

        {type === 'contact' ? (
          <div className="rounded-3xl border border-sand bg-white p-8 shadow-xs space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
                Customer Support
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold text-tamarind">
                Contact {BRAND_CONFIG.name}
              </h1>
              <p className="mt-2 text-sm text-tamarind/70">
                Reach out for order updates, bulk pack inquiries, or refund/shipping assistance.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-2xl border border-sand bg-cream/60 p-4 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 font-bold text-tamarind">
                  <Phone className="h-4 w-4 text-terracotta" />
                  Phone &amp; WhatsApp
                </p>
                <p className="text-tamarind/80">+{BRAND_CONFIG.whatsappNumber}</p>
                <a
                  href={buildWhatsAppLink(`Hi ${BRAND_CONFIG.name}, I need help with an order.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cardamom hover:underline pt-1"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Chat on WhatsApp
                </a>
              </div>

              <div className="rounded-2xl border border-sand bg-cream/60 p-4 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 font-bold text-tamarind">
                  <Mail className="h-4 w-4 text-terracotta" />
                  Support Email
                </p>
                <a
                  href={`mailto:${BRAND_CONFIG.supportEmail}`}
                  className="block text-tamarind/80 hover:text-terracotta underline decoration-sand underline-offset-4"
                >
                  {BRAND_CONFIG.supportEmail}
                </a>
                <p className="text-xs text-tamarind/60">Mon – Sat, 9:30 AM – 6:30 PM IST</p>
              </div>

              <div className="sm:col-span-2 rounded-2xl border border-sand bg-cream/60 p-4 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 font-bold text-tamarind">
                  <MapPin className="h-4 w-4 text-terracotta" />
                  Dispatch &amp; Sourcing Location
                </p>
                <p className="text-tamarind/80">
                  {BRAND_CONFIG.name}, Dindigul, Tamil Nadu, India
                </p>
                <p className="text-xs font-semibold text-cardamom">
                  FSSAI License No: {BRAND_CONFIG.fssaiNumber}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <article className="rounded-3xl border border-sand bg-white p-8 shadow-xs space-y-6">
            <div className="border-b border-sand pb-4">
              <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
                Store Policy
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold text-tamarind">
                {POLICIES[type].title}
              </h1>
              <p className="mt-1 text-xs text-tamarind/55">
                Last updated: {POLICIES[type].updated} • {BRAND_CONFIG.name}
              </p>
            </div>

            <div className="space-y-5">
              {POLICIES[type].sections.map((sec) => (
                <section key={sec.heading} className="space-y-1.5">
                  <h2 className="font-display text-lg font-bold text-tamarind">{sec.heading}</h2>
                  <p className="text-sm leading-relaxed text-tamarind/80">{sec.body}</p>
                </section>
              ))}
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
