import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { trackCommerceEvent } from '../lib/analytics';
import type { CartItem, Product } from '../types';

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  totalItems: number;
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = 'tamarind_cart_v1';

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

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product: Product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.slug === product.slug);
      if (existing) {
        return prev.map((i) =>
          i.product.slug === product.slug
            ? { ...i, quantity: Math.min(i.quantity + quantity, product.stock_qty) }
            : i,
        );
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock_qty) }];
    });
    setIsCartOpen(true);

    trackCommerceEvent('AddToCart', {
      valueInr: product.price_inr * quantity,
      contentIds: [product.sku],
    });
  };

  const updateQuantity = (slug: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(slug);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.slug === slug ? { ...i, quantity: Math.min(quantity, i.product.stock_qty) } : i,
      ),
    );
  };

  const removeItem = (slug: string) => {
    setItems((prev) => prev.filter((i) => i.product.slug !== slug));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotalInr = items.reduce((sum, i) => sum + i.product.price_inr * i.quantity, 0);
    const shippingInr = subtotalInr === 0 || subtotalInr >= 799 ? 0 : 69;
    const totalInr = subtotalInr + shippingInr;
    return { totalItems, subtotalInr, shippingInr, totalInr };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        ...summary,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addItem,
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
