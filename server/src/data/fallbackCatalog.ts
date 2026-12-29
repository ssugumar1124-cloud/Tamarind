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

export const CLASSIC_TAMARIND_GALLERY_IMAGES = [
  '/images/tamarind/tamarind-classic-500g-cover.jpg',
  '/images/tamarind/tamarind-classic-250g-cover.jpg',
  '/images/tamarind/tamarind-classic-1kg-cover.jpg',
  '/images/tamarind/tamarind-classic-block.jpg',
];

export const FALLBACK_CATEGORIES: CategoryRecord[] = [
  {
    slug: 'tamarind',
    name: 'Sindhuja Fin Tamarind',
    description:
      'Premium Seedless Tamarind pouches & Classic Natural Tamarind sealed cover packs in 250g, 500g, and 1kg',
    sort_order: 1,
  },
];

export const FALLBACK_PRODUCTS: ProductRecord[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'organic-seedless-tamarind',
    sku: 'TAM-500G',
    name: 'Sindhuja Fin Premium Seedless Tamarind',
    subtitle: 'Premium hand-deseeded dark heirloom imli • Available in 250g, 500g & 1kg pouches',
    description:
      'Premium grade tamarind harvested from heirloom trees in Dindigul, naturally sun-cured and hand-deseeded with zero preservatives, zero added salt, and zero artificial color. Rich, tangy depth for sambar, rasam, puliyodarai, chutneys, and marinades.',
    origin: 'Dindigul, Tamil Nadu',
    ingredients: '100% Premium Organic Sun-Dried Seedless Tamarind (No Seeds, No Husk, No Preservatives)',
    certifications: ['Premium Grade', '100% Seedless', 'Zero Preservatives', 'FSSAI Lic. 22426050000330'],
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
        pack_subtitle: 'Premium Starter Pack • Ideal for trying or small kitchens',
        price_inr: 169,
        compare_at_price_inr: 210,
        stock_qty: 120,
        is_default: false,
      },
      {
        id: 'var-500g',
        sku: 'TAM-500G',
        label: '500g',
        pack_subtitle: 'Premium Most Popular • Everyday sambar & rasam essential',
        price_inr: 299,
        compare_at_price_inr: 360,
        stock_qty: 150,
        is_default: true,
      },
      {
        id: 'var-1kg',
        sku: 'TAM-1KG',
        label: '1kg',
        pack_subtitle: 'Premium Family Value Pack • Best price per gram',
        price_inr: 549,
        compare_at_price_inr: 680,
        stock_qty: 90,
        is_default: false,
      },
    ],
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    slug: 'classic-box-tamarind',
    sku: 'TAM-CLS-500G',
    name: 'Sindhuja Fin Classic Tamarind (Cover Pack)',
    subtitle: 'Natural sun-dried tamarind packed in sealed clear cover with FSSAI & address label • 250g, 500g & 1kg',
    description:
      'Authentic Dindigul natural tamarind pressed into glossy dark blocks and hygienically heat-sealed in clear food-grade cover packs with a Sindhuja Fin Tamarind label featuring FSSAI Lic. No: 22426050000330 and Dindigul, Tamil Nadu - 624001 address. Rich traditional flavor for sambar, rasam, vathal kuzhambu, and everyday South Indian cooking.',
    origin: 'Dindigul, Tamil Nadu - 624001',
    ingredients: '100% Natural Sun-Dried Tamarind Block (No Added Salt, No Preservatives, No Artificial Color)',
    certifications: ['Sealed Cover Pack', 'Farm Fresh Block', 'Zero Preservatives', 'FSSAI Lic. 22426050000330'],
    category_slug: 'tamarind',
    price_inr: 179,
    compare_at_price_inr: 230,
    weight_label: '500g',
    stock_qty: 180,
    is_available: true,
    is_featured: true,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url: '/images/tamarind/tamarind-classic-500g-cover.jpg',
    gallery_urls: CLASSIC_TAMARIND_GALLERY_IMAGES,
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Seasonings & Spices',
    variants: [
      {
        id: 'var-cls-250g',
        sku: 'TAM-CLS-250G',
        label: '250g',
        pack_subtitle: 'Compact Cover Pack • FSSAI & address label',
        price_inr: 99,
        compare_at_price_inr: 130,
        stock_qty: 150,
        is_default: false,
      },
      {
        id: 'var-cls-500g',
        sku: 'TAM-CLS-500G',
        label: '500g',
        pack_subtitle: 'Most Popular Cover Pack • Everyday kitchen essential',
        price_inr: 179,
        compare_at_price_inr: 230,
        stock_qty: 180,
        is_default: true,
      },
      {
        id: 'var-cls-1kg',
        sku: 'TAM-CLS-1KG',
        label: '1kg',
        pack_subtitle: 'Family Value Cover Pack • Best price per gram',
        price_inr: 329,
        compare_at_price_inr: 420,
        stock_qty: 100,
        is_default: false,
      },
    ],
  },
];

export const FALLBACK_SOCIAL_LINKS: SocialLinkRecord[] = [
  {
    id: 'sl-250g',
    title: 'Premium Seedless Tamarind 250g (₹169)',
    subtitle: 'Hand-deseeded premium pouch • Fresh batch',
    badge: 'PREMIUM 250G',
    target_url:
      '/product/organic-seedless-tamarind?variant=TAM-250G&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_250g',
    platform: 'instagram',
    product_slug: 'organic-seedless-tamarind',
    image_url: '/images/tamarind/tamarind-250g-pouch.jpg',
    sort_order: 1,
  },
  {
    id: 'sl-500g',
    title: 'Premium Seedless Tamarind 500g (₹299)',
    subtitle: 'Most popular premium pouch for daily cooking',
    badge: 'PREMIUM POPULAR',
    target_url:
      '/product/organic-seedless-tamarind?variant=TAM-500G&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_500g',
    platform: 'instagram',
    product_slug: 'organic-seedless-tamarind',
    image_url: '/images/tamarind/tamarind-500g-pouch.jpg',
    sort_order: 2,
  },
  {
    id: 'sl-1kg',
    title: 'Premium Seedless Tamarind 1kg (₹549)',
    subtitle: 'Save ₹131 • Premium family value pouch',
    badge: 'PREMIUM VALUE',
    target_url:
      '/product/organic-seedless-tamarind?variant=TAM-1KG&utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_1kg',
    platform: 'instagram',
    product_slug: 'organic-seedless-tamarind',
    image_url: '/images/tamarind/tamarind-1kg-pouch.jpg',
    sort_order: 3,
  },
  {
    id: 'sl-cls-250g',
    title: 'Classic Tamarind Cover Pack 250g (₹99)',
    subtitle: 'Natural tamarind in sealed cover with FSSAI label',
    badge: 'COVER 250G',
    target_url:
      '/product/classic-box-tamarind?variant=TAM-CLS-250G&utm_source=instagram&utm_medium=bio_link&utm_campaign=classic_cover_250g',
    platform: 'instagram',
    product_slug: 'classic-box-tamarind',
    image_url: '/images/tamarind/tamarind-classic-250g-cover.jpg',
    sort_order: 4,
  },
  {
    id: 'sl-cls-500g',
    title: 'Classic Tamarind Cover Pack 500g (₹179)',
    subtitle: 'Popular everyday natural tamarind cover pack',
    badge: 'COVER POPULAR',
    target_url:
      '/product/classic-box-tamarind?variant=TAM-CLS-500G&utm_source=instagram&utm_medium=bio_link&utm_campaign=classic_cover_500g',
    platform: 'instagram',
    product_slug: 'classic-box-tamarind',
    image_url: '/images/tamarind/tamarind-classic-500g-cover.jpg',
    sort_order: 5,
  },
  {
    id: 'sl-cls-1kg',
    title: 'Classic Tamarind Cover Pack 1kg (₹329)',
    subtitle: 'Save ₹91 • Family value natural tamarind cover pack',
    badge: 'COVER VALUE',
    target_url:
      '/product/classic-box-tamarind?variant=TAM-CLS-1KG&utm_source=instagram&utm_medium=bio_link&utm_campaign=classic_cover_1kg',
    platform: 'instagram',
    product_slug: 'classic-box-tamarind',
    image_url: '/images/tamarind/tamarind-classic-1kg-cover.jpg',
    sort_order: 6,
  },
];
