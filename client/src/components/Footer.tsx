import { Instagram, MessageCircle, Share2, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { buildWhatsAppLink } from '../lib/whatsapp';

export function Footer() {
  const igHandle = BRAND_CONFIG.instagramHandle;

  return (
    <footer className="border-t border-sand bg-tamarind text-cream">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2 space-y-3">
          <p className="font-display text-2xl font-bold text-turmeric">{BRAND_CONFIG.name}</p>
          <p className="max-w-md text-sm text-cream/75 leading-relaxed">
            Pure sun-cured, hand-deseeded heirloom tamarind from Dindigul, Tamil Nadu — packed
            fresh in 250g, 500g, and 1kg airtight pouches with zero preservatives and zero added
            salt.
          </p>
          <p className="inline-block rounded-full border border-turmeric/40 bg-white/10 px-3 py-1 text-xs font-semibold text-turmeric">
            FSSAI Lic. No: {BRAND_CONFIG.fssaiNumber}
          </p>
          <div className="flex items-center gap-3 pt-2">
            <a
              href={`https://instagram.com/${igHandle}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              <Instagram className="h-3.5 w-3.5 text-turmeric" />
              Instagram
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              <Youtube className="h-3.5 w-3.5 text-turmeric" />
              YouTube
            </a>
            <a
              href={buildWhatsAppLink('Hi Tamarind Organics!')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              <MessageCircle className="h-3.5 w-3.5 text-turmeric" />
              WhatsApp
            </a>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-turmeric">Policies &amp; Support</p>
          <ul className="space-y-2 text-cream/75">
            <li><Link to="/" className="hover:text-cream">Shop Tamarind (250g–1kg)</Link></li>
            <li><Link to="/track-order" className="hover:text-cream">Track Your Order</Link></li>
            <li><Link to="/links" className="hover:text-cream">Instagram Link-in-Bio</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-cream">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-cream">Terms &amp; Conditions</Link></li>
            <li><Link to="/shipping-policy" className="hover:text-cream">Shipping Policy</Link></li>
            <li><Link to="/refund-policy" className="hover:text-cream">Refund &amp; Cancellation</Link></li>
            <li><Link to="/contact" className="hover:text-cream">Contact Us</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-turmeric">Catalog Feeds</p>
          <ul className="space-y-2 text-cream/75">
            <li>
              <a href="/api/feeds/meta-catalog.csv" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-cream">
                <Share2 className="h-3.5 w-3.5" /> Meta / IG Catalog CSV
              </a>
            </li>
            <li>
              <a href="/api/feeds/google-merchant.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-cream">
                <Share2 className="h-3.5 w-3.5" /> Google Merchant XML
              </a>
            </li>
            <li className="text-xs text-cream/55 pt-1">Prepaid Online Orders Only (UPI / Cards)</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 pt-4 pb-24 md:pb-4 text-center text-xs text-cream/65">
        © {new Date().getFullYear()} {BRAND_CONFIG.name} • FSSAI Lic. No: {BRAND_CONFIG.fssaiNumber} • Dindigul, Tamil Nadu
      </div>
    </footer>
  );
}
