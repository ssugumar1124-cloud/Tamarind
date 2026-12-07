import type { UtmAttribution } from '../types';
import { api } from './api';

const UTM_STORAGE_KEY = 'tamarind_utm_attribution';
const SESSION_STORAGE_KEY = 'tamarind_session_id';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function getOrCreateSessionId(): string {
  let id = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!id) {
    id = `sess_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_STORAGE_KEY, id);
  }
  return id;
}

/**
 * Dynamically initializes Meta Pixel & Google Analytics 4 if env IDs are configured.
 */
export function initPixels(): void {
  const metaPixelId = import.meta.env.VITE_META_PIXEL_ID as string | undefined;
  if (metaPixelId && !window.fbq) {
    const fbq = function (...args: unknown[]) {
      (fbq as unknown as { queue: unknown[] }).queue.push(args);
    };
    (fbq as unknown as { queue: unknown[]; loaded: boolean; version: string }).queue = [];
    (fbq as unknown as { loaded: boolean }).loaded = true;
    (fbq as unknown as { version: string }).version = '2.0';
    window.fbq = fbq;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);

    window.fbq('init', metaPixelId);
    window.fbq('track', 'PageView');
  }

  const gaId = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;
  if (gaId && !window.gtag) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function (...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', gaId);
  }
}

/**
 * Captures ?utm_source=instagram&utm_medium=reels... and persists attribution for checkout.
 */
export function captureUtmFromUrl(pathname: string, search: string): UtmAttribution | null {
  const params = new URLSearchParams(search);
  const utm_source = params.get('utm_source');
  const utm_medium = params.get('utm_medium');
  const utm_campaign = params.get('utm_campaign');
  const utm_content = params.get('utm_content');

  if (!utm_source && !utm_medium && !utm_campaign) {
    return getStoredUtm();
  }

  const attribution: UtmAttribution = {
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    landing_path: pathname,
    captured_at: new Date().toISOString(),
  };

  localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(attribution));

  api
    .trackUtm({
      session_id: getOrCreateSessionId(),
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      landing_path: pathname,
      referrer: document.referrer || null,
    })
    .catch(() => {
      // Non-blocking analytics
    });

  return attribution;
}

export function getStoredUtm(): UtmAttribution | null {
  try {
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UtmAttribution) : null;
  } catch {
    return null;
  }
}

export function trackCommerceEvent(
  eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase',
  params: { valueInr: number; contentIds: string[]; email?: string; phone?: string },
): void {
  const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  if (window.fbq) {
    window.fbq('track', eventName, {
      currency: 'INR',
      value: params.valueInr,
      content_ids: params.contentIds,
      content_type: 'product',
    }, { eventID: eventId });
  }

  if (window.gtag) {
    const gaMap: Record<typeof eventName, string> = {
      ViewContent: 'view_item',
      AddToCart: 'add_to_cart',
      InitiateCheckout: 'begin_checkout',
      Purchase: 'purchase',
    };
    window.gtag('event', gaMap[eventName], {
      currency: 'INR',
      value: params.valueInr,
      items: params.contentIds.map((id) => ({ item_id: id })),
    });
  }

  // Also dispatch to server-side Meta CAPI for ad-blocker-proof attribution
  api
    .sendMetaCapiEvent({
      event_name: eventName,
      event_id: eventId,
      event_source_url: window.location.href,
      value_inr: params.valueInr,
      content_ids: params.contentIds,
      email: params.email,
      phone: params.phone,
    })
    .catch(() => {
      // Non-blocking analytics
    });
}
