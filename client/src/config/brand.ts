export const BRAND_CONFIG = {
  name: (import.meta.env.VITE_BRAND_NAME as string | undefined) || 'Tamarind Organics',
  shortMark: ((import.meta.env.VITE_BRAND_NAME as string | undefined) || 'Tamarind Organics')
    .trim()
    .charAt(0)
    .toUpperCase(),
  tagline: (import.meta.env.VITE_BRAND_TAGLINE as string | undefined) || 'Organic Pantry',
  instagramHandle: (import.meta.env.VITE_INSTAGRAM_HANDLE as string | undefined) || 'tamarind.organics',
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || '919876543210',
};
