const LEGACY_IMAGE_MAP: Record<string, string> = {
  '/images/tamarind/tamarind-label-green.jpg': '/images/tamarind/tamarind-250g-pouch.jpg',
  '/images/tamarind/tamarind-pack-gold.jpg': '/images/tamarind/tamarind-500g-pouch.jpg',
  '/images/tamarind/tamarind-art-terracotta.jpg': '/images/tamarind/tamarind-1kg-pouch.jpg',
  '/images/tamarind/tamarind-art-maroon.jpg': '/images/tamarind/tamarind-combo-packs.jpg',
  '/images/tamarind/tamarind-art-maroon-2.jpg': '/images/tamarind/tamarind-harvest-closeup.jpg',
};

export const IMAGE_ASSET_VERSION = 'v=logo2';

export function withImageVersion(path: string): string {
  if (!path.startsWith('/images/')) return path;
  if (path.includes('?')) return path;
  return `${path}?${IMAGE_ASSET_VERSION}`;
}

export function resolveTamarindImage(url?: string, skuOrUrl?: string): string {
  const hint = (skuOrUrl || url || '').toUpperCase();
  if (hint.includes('TAM-CLS-250G') || (hint.includes('CLASSIC') && hint.includes('250G'))) {
    return withImageVersion('/images/tamarind/tamarind-classic-250g-cover.jpg');
  }
  if (hint.includes('TAM-CLS-1KG') || (hint.includes('CLASSIC') && hint.includes('1KG'))) {
    return withImageVersion('/images/tamarind/tamarind-classic-1kg-cover.jpg');
  }
  if (hint.includes('TAM-CLS-500G') || hint.includes('CLASSIC-BOX') || hint.includes('CLASSIC-COVER')) {
    return withImageVersion('/images/tamarind/tamarind-classic-500g-cover.jpg');
  }
  if (hint.includes('TAM-250G') || hint.includes('250G')) {
    return withImageVersion('/images/tamarind/tamarind-250g-pouch.jpg');
  }
  if (hint.includes('TAM-1KG') || hint.includes('1KG')) {
    return withImageVersion('/images/tamarind/tamarind-1kg-pouch.jpg');
  }
  if (hint.includes('TAM-500G') || hint.includes('500G')) {
    return withImageVersion('/images/tamarind/tamarind-500g-pouch.jpg');
  }
  if (url && LEGACY_IMAGE_MAP[url]) {
    return withImageVersion(LEGACY_IMAGE_MAP[url]);
  }
  return withImageVersion(url || '/images/tamarind/tamarind-500g-pouch.jpg');
}

export function resolveTamarindBackImage(skuOrWeight?: string): string {
  const hint = (skuOrWeight || '').toUpperCase();
  if (hint.includes('CLS') || hint.includes('CLASSIC') || hint.includes('BOX')) {
    return withImageVersion('/images/tamarind/tamarind-classic-block.jpg');
  }
  if (hint.includes('250G')) {
    return withImageVersion('/images/tamarind/tamarind-250g-back.jpg');
  }
  if (hint.includes('1KG')) {
    return withImageVersion('/images/tamarind/tamarind-1kg-back.jpg');
  }
  return withImageVersion('/images/tamarind/tamarind-500g-back.jpg');
}
