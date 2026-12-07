import { BRAND_CONFIG } from '../config/brand';
import type { CartItem, Product } from '../types';

const DEFAULT_WHATSAPP = BRAND_CONFIG.whatsappNumber;

export function buildWhatsAppLink(message: string, phoneNumber: string = DEFAULT_WHATSAPP): string {
  const cleanPhone = phoneNumber.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppUrl(product: Product): string {
  const message = `Hi ${BRAND_CONFIG.name}! I saw "${product.name}" (${product.weight_label} - ₹${product.price_inr}) and would like to know more about harvest batch & bulk pricing.`;
  return buildWhatsAppLink(message);
}

export function buildCartWhatsAppShareUrl(items: CartItem[], totalInr: number): string {
  const lines = items.map(
    (item) => `• ${item.quantity}x ${item.product.name} (${item.product.weight_label}) - ₹${item.product.price_inr * item.quantity}`,
  );
  const message = `Hi ${BRAND_CONFIG.name}! Here is my cart summary (Total ₹${totalInr}):\n${lines.join('\n')}\n\nPlease help me with an online payment link or quick question.`;
  return buildWhatsAppLink(message);
}
