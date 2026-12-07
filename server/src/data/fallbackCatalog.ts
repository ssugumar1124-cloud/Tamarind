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

export const FALLBACK_CATEGORIES: CategoryRecord[] = [
  {
    slug: 'tamarind-specials',
    name: 'Tamarind Heritage',
    description: 'Sun-dried, seedless & artisanal tamarind pastes and chutneys',
    sort_order: 1,
  },
  {
    slug: 'single-origin-spices',
    name: 'Single-Origin Spices',
    description: 'Heirloom spices harvested directly from South Indian farms',
    sort_order: 2,
  },
  {
    slug: 'cold-pressed-oils',
    name: 'Cold-Pressed Oils',
    description: 'Wood-pressed unrefined oils rich in natural aroma',
    sort_order: 3,
  },
  {
    slug: 'gift-boxes',
    name: 'Curated Gift Boxes',
    description: 'Festive & tasting hampers crafted for gifting',
    sort_order: 4,
  },
];

export const FALLBACK_PRODUCTS: ProductRecord[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'aged-seedless-tamarind-paste',
    sku: 'TAM-PAS-250',
    name: 'Aged Seedless Tamarind Paste',
    subtitle: 'Slow-simmered dark heirloom imli concentrate',
    description:
      'Hand-deseeded heirloom tamarind aged for 6 months and slow-reduced in small batches. Zero preservatives, zero added sugar, pure tangy umami depth for sambar, rasam, pad thai, and marinades.',
    origin: 'Dharmapuri, Tamil Nadu',
    ingredients: '100% Organic Sun-Dried Seedless Tamarind, RO Filtered Water',
    certifications: ['100% Organic', 'Zero Preservatives', 'Small Batch'],
    category_slug: 'tamarind-specials',
    price_inr: 349,
    compare_at_price_inr: 420,
    weight_label: '250g Glass Jar',
    stock_qty: 85,
    is_available: true,
    is_featured: true,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url:
      'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80',
    gallery_urls: [],
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Condiments & Sauces',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    slug: 'erode-heirloom-turmeric',
    sku: 'TAM-TUR-200',
    name: 'Erode Heirloom Turmeric Powder',
    subtitle: 'High-curcumin (5.4%) sun-cured golden haldi',
    description:
      'Single-harvest heirloom turmeric from Erode farms, cold-ground at low RPM to preserve volatile essential oils and vibrant earthy aroma.',
    origin: 'Erode, Tamil Nadu',
    ingredients: '100% Single-Origin Heirloom Curcuma Longa',
    certifications: ['5.4% Curcumin', 'Lab Tested', 'FSSAI Certified'],
    category_slug: 'single-origin-spices',
    price_inr: 295,
    compare_at_price_inr: 350,
    weight_label: '200g Amber Tin',
    stock_qty: 120,
    is_available: true,
    is_featured: true,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url:
      'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=900&q=80',
    gallery_urls: [],
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Seasonings & Spices',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'malabar-tellicherry-pepper',
    sku: 'TAM-PEP-150',
    name: 'Tellicherry Extra Bold Black Pepper',
    subtitle: 'Late-harvest aromatic whole peppercorns',
    description:
      'Hand-picked from shade-grown vines in Wayanad & Malabar. Bold, floral heat with citrusy pine notes perfect for freshly cracked table finishing.',
    origin: 'Wayanad, Kerala',
    ingredients: '100% Shade-Grown Black Peppercorns (TGSEB Grade)',
    certifications: ['Single Estate', 'Pesticide Free', 'Export Grade'],
    category_slug: 'single-origin-spices',
    price_inr: 449,
    compare_at_price_inr: 525,
    weight_label: '150g Glass Jar',
    stock_qty: 64,
    is_available: true,
    is_featured: true,
    is_reel_featured: false,
    image_url:
      'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=900&q=80',
    gallery_urls: [],
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Seasonings & Spices',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    slug: 'wood-pressed-groundnut-oil',
    sku: 'TAM-OIL-1000',
    name: 'Vaagai Wood-Pressed Groundnut Oil',
    subtitle: 'Cold-extracted in traditional Chekku wooden press',
    description:
      'Extracted below 42°C from sun-dried Pollachi peanuts without hexane or chemical refining. Naturally sweet, nutty aroma and high smoke point.',
    origin: 'Pollachi, Tamil Nadu',
    ingredients: '100% Cold-Pressed Heirloom Groundnuts',
    certifications: ['Wood Pressed', 'Unrefined', 'Hexane Free'],
    category_slug: 'cold-pressed-oils',
    price_inr: 580,
    compare_at_price_inr: 650,
    weight_label: '1 Litre Glass Bottle',
    stock_qty: 48,
    is_available: true,
    is_featured: true,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url:
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80',
    gallery_urls: [],
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    slug: 'tamarind-jaggery-chilli-chutney',
    sku: 'TAM-CHU-300',
    name: 'Spiced Tamarind & Palm Jaggery Chutney',
    subtitle: 'Tangy, smoky sweet-heat glaze for bowls & chaat',
    description:
      'Crafted with wild tamarind pulp, organic karupatti (palm jaggery), roasted cumin, and Kashmiri chilli. Ready to drizzle over snacks, grills, or cheese boards.',
    origin: 'Madurai, Tamil Nadu',
    ingredients: 'Tamarind Pulp, Organic Palm Jaggery, Roasted Cumin, Rock Salt, Red Chilli',
    certifications: ['Refined Sugar Free', 'Vegan', 'Artisanal'],
    category_slug: 'tamarind-specials',
    price_inr: 399,
    compare_at_price_inr: 460,
    weight_label: '300g Glass Jar',
    stock_qty: 72,
    is_available: true,
    is_featured: false,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url:
      'https://images.unsplash.com/photo-1589135233689-d538a4c51247?auto=format&fit=crop&w=900&q=80',
    gallery_urls: [],
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Condiments & Sauces',
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    slug: 'tamarind-pantry-tasting-box',
    sku: 'TAM-BOX-001',
    name: 'The Tamarind Pantry Signature Box',
    subtitle: '4-jar curated organic spice & condiment hamper',
    description:
      'Includes Aged Tamarind Paste (250g), Erode Turmeric (200g), Tellicherry Pepper (150g), and Spiced Tamarind Chutney (300g) in a reusable linen-wrapped keepsake box.',
    origin: 'South India Collective',
    ingredients: 'Curated 4-Jar Organic Pantry Collection',
    certifications: ['Gift Ready', 'Plastic Free Packaging', 'Best Seller'],
    category_slug: 'gift-boxes',
    price_inr: 1399,
    compare_at_price_inr: 1699,
    weight_label: '900g Gift Hamper',
    stock_qty: 30,
    is_available: true,
    is_featured: true,
    is_reel_featured: true,
    reel_url: 'https://instagram.com',
    image_url:
      'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=900&q=80',
    gallery_urls: [],
    google_product_category: 'Food, Beverages & Tobacco > Food Items > Gift Baskets',
  },
];

export const FALLBACK_SOCIAL_LINKS: SocialLinkRecord[] = [
  {
    id: 'sl-1',
    title: 'Shop the Viral Tamarind Paste Reel',
    subtitle: 'Aged 6 months • Zero preservatives • Ships pan-India',
    badge: 'REEL FAVORITE',
    target_url: '/product/aged-seedless-tamarind-paste?utm_source=instagram&utm_medium=bio_link&utm_campaign=tamarind_reel',
    platform: 'instagram',
    product_slug: 'aged-seedless-tamarind-paste',
    image_url:
      'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    sort_order: 1,
  },
  {
    id: 'sl-2',
    title: 'The Tamarind Pantry Signature Box',
    subtitle: 'Save ₹300 on our 4-jar organic tasting hamper',
    badge: 'BEST SELLER',
    target_url: '/product/tamarind-pantry-tasting-box?utm_source=instagram&utm_medium=bio_link&utm_campaign=gift_box',
    platform: 'instagram',
    product_slug: 'tamarind-pantry-tasting-box',
    image_url:
      'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=400&q=80',
    sort_order: 2,
  },
  {
    id: 'sl-3',
    title: 'Erode 5.4% Curcumin Turmeric',
    subtitle: 'Fresh harvest batch • Lab certified purity',
    badge: 'NEW HARVEST',
    target_url: '/product/erode-heirloom-turmeric?utm_source=instagram&utm_medium=bio_link&utm_campaign=haldi_harvest',
    platform: 'youtube',
    product_slug: 'erode-heirloom-turmeric',
    image_url:
      'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=400&q=80',
    sort_order: 3,
  },
  {
    id: 'sl-4',
    title: 'Vaagai Wood-Pressed Groundnut Oil',
    subtitle: 'Traditional Chekku cold extraction below 42°C',
    badge: 'SMALL BATCH',
    target_url: '/product/wood-pressed-groundnut-oil?utm_source=instagram&utm_medium=bio_link&utm_campaign=cold_pressed',
    platform: 'facebook',
    product_slug: 'wood-pressed-groundnut-oil',
    image_url:
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    sort_order: 4,
  },
];
