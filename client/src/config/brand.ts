export const BRAND_CONFIG = {
  name: (import.meta.env.VITE_BRAND_NAME as string | undefined) || 'Sindhuja Fin Tamarind',
  shortMark: ((import.meta.env.VITE_BRAND_NAME as string | undefined) || 'Sindhuja Fin Tamarind')
    .trim()
    .charAt(0)
    .toUpperCase(),
  tagline: (import.meta.env.VITE_BRAND_TAGLINE as string | undefined) || 'Fine Seedless Tamarind',
  instagramHandle: (import.meta.env.VITE_INSTAGRAM_HANDLE as string | undefined) || 'tamarind.organics',
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || '919876543210',
  supportEmail: (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || 'sindhujafintamarind@gmail.com',
  fssaiNumber: (import.meta.env.VITE_FSSAI_NUMBER as string | undefined) || '22426050000330',
};
