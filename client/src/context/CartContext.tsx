import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { trackCommerceEvent } from '../lib/analytics';
import { api } from '../lib/api';
import type { CartItem, Product, ProductVariant } from '../types';

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  isCheckoutOpen: boolean;
  totalItems: number;
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  openCart: () => void;
  closeCart: () => void;
  openCheckout: () => void;
  closeCheckout: () => void;
  addItem: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  expressOrder: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  updateQuantity: (variantSku: string, quantity: number) => void;
  removeItem: (variantSku: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = 'tamarind_cart_v2';

function resolveVariant(product: Product, variant?: ProductVariant): ProductVariant {
  if (variant) return variant;
  const fallbackDefault =
    product.variants?.find((v) => v.is_default) ?? product.variants?.[0];
  if (fallbackDefault) return fallbackDefault;

  return {
    id: product.id,
    sku: product.sku,
    label: product.weight_label,
    pack_subtitle: product.subtitle,
    price_inr: product.price_inr,
    compare_at_price_inr: product.compare_at_price_inr,
    stock_qty: product.stock_qty,
    is_default: true,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  // Keep cached cart prices & stock synced with live Supabase catalog when tab is focused
  useEffect(() => {
    const syncCartPrices = () => {
      api
        .getProducts()
        .then((res) => {
          const liveProduct = res.products[0];
          if (!liveProduct) return;
          setItems((prev) =>
            prev.map((ci) => {
              const liveVar = liveProduct.variants?.find((v) => v.sku === ci.variant.sku);
              return liveVar ? { ...ci, product: liveProduct, variant: liveVar } : ci;
            }),
          );
        })
        .catch(() => {});
    };
    syncCartPrices();
    window.addEventListener('focus', syncCartPrices);
    return () => window.removeEventListener('focus', syncCartPrices);
  }, []);

  const addItem = useCallback((product: Product, variant?: ProductVariant, quantity = 1) => {
    const chosen = resolveVariant(product, variant);

    setItems((prev) => {
      const existing = prev.find((i) => i.variant.sku === chosen.sku);
      if (existing) {
        return prev.map((i) =>
          i.variant.sku === chosen.sku
            ? { ...i, quantity: Math.min(i.quantity + quantity, chosen.stock_qty) }
            : i,
        );
      }
      return [...prev, { product, variant: chosen, quantity: Math.min(quantity, chosen.stock_qty) }];
    });
    setIsCartOpen(true);

    trackCommerceEvent('AddToCart', {
      valueInr: chosen.price_inr * quantity,
      contentIds: [chosen.sku],
    });
  }, []);

  const expressOrder = useCallback((product: Product, variant?: ProductVariant, quantity = 1) => {
    const chosen = resolveVariant(product, variant);

    setItems((prev) => {
      const existing = prev.find((i) => i.variant.sku === chosen.sku);
      if (existing) return prev;
      return [...prev, { product, variant: chosen, quantity: Math.min(quantity, chosen.stock_qty) }];
    });
    setIsCartOpen(false);
    setIsCheckoutOpen(true);

    trackCommerceEvent('InitiateCheckout', {
      valueInr: chosen.price_inr * quantity,
      contentIds: [chosen.sku],
    });
  }, []);

  const updateQuantity = useCallback((variantSku: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variant.sku !== variantSku));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variant.sku === variantSku
          ? { ...i, quantity: Math.min(quantity, i.variant.stock_qty) }
          : i,
      ),
    );
  }, []);

  const removeItem = useCallback((variantSku: string) => {
    setItems((prev) => prev.filter((i) => i.variant.sku !== variantSku));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const summary = useMemo(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotalInr = items.reduce((sum, i) => sum + i.variant.price_inr * i.quantity, 0);
    const shippingInr = subtotalInr === 0 || subtotalInr >= 799 ? 0 : 69;
    const totalInr = subtotalInr + shippingInr;
    return { totalItems, subtotalInr, shippingInr, totalInr };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        isCheckoutOpen,
        ...summary,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        openCheckout: () => setIsCheckoutOpen(true),
        closeCheckout: () => setIsCheckoutOpen(false),
        addItem,
        expressOrder,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
