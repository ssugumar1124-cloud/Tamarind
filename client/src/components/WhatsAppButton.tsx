import { MessageCircle } from 'lucide-react';
import { buildWhatsAppLink } from '../lib/whatsapp';

export function WhatsAppButton() {
  const url = buildWhatsAppLink(
    'Hi Tamarind Organics! I have a question about your organic spices & tamarind products.',
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#1E8E5A] px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:scale-105 hover:bg-[#177449]"
    >
      <MessageCircle className="h-4 w-4" />
      <span className="hidden sm:inline">WhatsApp Order Help</span>
    </a>
  );
}
