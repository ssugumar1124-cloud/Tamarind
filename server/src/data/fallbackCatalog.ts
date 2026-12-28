export interface ProductVariantRecord {
  id: string;
  sku: string;
  label: '250g' | '500g' | '1kg' | string;
  pack_subtitle: string;
  price_inr: number;
  compare_at_price_inr: number | null;
  stock_qty: number;
  is_default: boolean;
}

export interface ProductRecord {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  origin: string;
  ingredients: string;
  certifications: string[];
  category_slug: string;
  price_inr: number;
  compare_at_price_inr: number | null;
  weight_label: string;
  stock_qty: number;
  is_available: boolean;
  is_featured: boolean;
  is_reel_featured: boolean;
  reel_url?: string | null;
  image_url: string;
  gallery_urls: string[];
  google_product_category: string;
  variants: ProductVariantRecord[];
}

export interface CategoryRecord {
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface SocialLinkRecord {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  target_url: string;
  platform: string;
  product_slug?: string;
  image_url: string;
  sort_order: number;
}

export const TAMARIND_GALLERY_IMAGES = [
  '/images/tamarind/tamarind-500g-pouch.jpg',
  '/images/tamarind/tamarind-250g-pouch.jpg',
  '/images/tamarind/tamarind-1kg-pouch.jpg',
  '/images/tamarind/tamarind-combo-packs.jpg',
  '/images/tamarind/tamarind-harvest-closeup.jpg',
  '/images/tamarind/tamarind-hand-deseeding.jpg',
  '/images/tamarind/tamarind-sun-drying.jpg',
  '/images/tamarind/tamarind-tree-orchard.jpg',
  '/images/tamarind/tamarind-cooking-sambar.jpg',
  '/images/tamarind/tamarind-puliyodarai-rice.jpg',
  '/images/tamarind/tamarind-chutney-dip.jpg',
];

export const FALLBACK_CATEGORIES: CategoryRecord[] = [
  {
    slug: 'tamarind',
    name: 'Sindhuja Fin Tamarind',
    description: 'Sun-dried, seedless heirloom tamarind available in 250g, 500g, and 1kg packs',
    sort_order: 1,
  },
];

export const FALLBACK_PRODUCTS: ProductRecord[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'organic-seedless-tamarind',
    sku: 'TAM-500G',
    name: 'Sindhuja Fin Seedless Tamarind',
    subtitle: 'Hand-deseeded dark heirloom imli • Available in 250g, 500g & 1kg',
    description:
      'Harvested from heirloom trees in Dindigul, naturally sun-cured and hand-deseeded with zero preservatives, zero added salt, and zero artificial color. Rich, tangy depth for sambar, rasam, puliyodarai, chutneys, and marinades.',
    origin: 'Dindigul, Tamil Nadu',
    ingredients: '100% Organic Sun-Dried Seedless Tamarind (No Seeds, No Husk, No Preservatives)',
    certifications: ['100% Seedless', 'Zero Preservatives', 'Sun-Cured', 'FSSAI Lic. 22426050000330'],
    category_slug: 'tamarind',
    price_inr: 299,
    compare_at_price_inr: 360,
    weight_label: '500g',
    stock_qty: 150,
    is_available: true,
    is_featured: true,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url: '/images/tamarind/tamarind-500g-pouch.jpg',
    gallery_urls: TAMARIND_GALLERY_IMAGES,
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Seasonings & Spices',
    variants: [
      {
        id: 'var-250g',
        sku: 'TAM-250G',
        label: '250g',
        pack_subtitle: 'Starter Pack • Ideal for trying or small kitchens',
        price_inr: 169,
        compare_at_price_inr: 210,
        stock_qty: 120,
        is_default: false,
      },
      {
        id: 'var-500g',
        sku: 'TAM-500G',
        label: '500g',
        pack_subtitle: 'Most Popular • Everyday sambar & rasam essential',
        price_inr: 299,
        compare_at_price_inr: 360,
        stock_qty: 150,
        is_default: true,
      },
      {
        id: 'var-1kg',
        sku: 'TAM-1KG',
        label: '1kg',
        pack_subtitle: 'Family Value Pack • Best price per gram',
        price_inr: 549,
        compare_at_price_inr: 680,
        stock_qty: 90,
        is_default: false,
      },
    ],
  },
];

export const FALLBACK_SOCIAL_LINKS: SocialLinkRecord[] = [
  {
    id: 'sl-250g',
    title: 'Sindhuja Fin Tamarind 250g (₹169)',
    subtitle: 'Hand-deseeded starter pack • Fresh batch',
    badge: '250G PACK',
    target_url:
      '/product/organic-seedless-tamarind?variant=TAM-250G&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_250g',
    platform: 'instagram',
    product_slug: 'organic-seedless-tamarind',
    image_url: '/images/tamarind/tamarind-250g-pouch.jpg',
    sort_order: 1,
  },
  {
    id: 'sl-500g',
    title: 'Sindhuja Fin Tamarind 500g (₹299)',
    subtitle: 'Most popular pack for daily South Indian cooking',
    badge: 'MOST POPULAR',
    target_url:
      '/product/organic-seedless-tamarind?variant=TAM-500G&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_500g',
    platform: 'instagram',
    product_slug: 'organic-seedless-tamarind',
    image_url: '/images/tamarind/tamarind-500g-pouch.jpg',
    sort_order: 2,
  },
  {
    id: 'sl-1kg',
    title: 'Sindhuja Fin Tamarind 1kg (₹549)',
    subtitle: 'Save ₹131 • Family value pouch',
    badge: 'BEST VALUE',
    target_url:
      '/product/organic-seedless-tamarind?variant=TAM-1KG&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_1kg',
    platform: 'instagram',
    product_slug: 'organic-seedless-tamarind',
    image_url: '/images/tamarind/tamarind-1kg-pouch.jpg',
    sort_order: 3,
  },
];
