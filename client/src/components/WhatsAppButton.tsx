import { MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { buildWhatsAppLink } from '../lib/whatsapp';

export function WhatsAppButton() {
  const location = useLocation();
  const isProductPage = location.pathname.startsWith('/product/');
  const url = buildWhatsAppLink(
    'Hi Sindhuja Fin Tamarind! I have a question about your organic seedless tamarind packs.',
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className={`fixed right-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#1E8E5A] px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:scale-105 hover:bg-[#177449] active:scale-95 ${
        isProductPage ? 'bottom-20 md:bottom-5 md:right-5' : 'bottom-5 md:right-5'
      }`}
    >
      <MessageCircle className="h-4 w-4" />
      <span className="hidden sm:inline">WhatsApp Order Help</span>
    </a>
  );
}
