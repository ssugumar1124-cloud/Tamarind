import { Lock, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { resolveTamarindImage } from '../lib/images';
import { getStoredUtm, trackCommerceEvent } from '../lib/analytics';
import { buildCartWhatsAppShareUrl } from '../lib/whatsapp';

interface CartDrawerProps {
  onProceedCheckout: () => void;
}

export function CartDrawer({ onProceedCheckout }: CartDrawerProps) {
  const {
    items,
    isCartOpen,
    closeCart,
    subtotalInr,
    shippingInr,
    totalInr,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!isCartOpen) return null;

  const utm = getStoredUtm();
  const freeShippingRemaining = Math.max(0, 799 - subtotalInr);

  const handleCheckoutClick = () => {
    trackCommerceEvent('InitiateCheckout', {
      valueInr: totalInr,
      contentIds: items.map((i) => i.variant.sku),
    });
    closeCart();
    onProceedCheckout();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-tamarind/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-cream shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-terracotta" />
            <h2 className="font-display text-xl font-bold text-tamarind">Your Pantry Bag</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-full p-2 text-tamarind/60 hover:bg-sand/60 hover:text-tamarind cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="bg-sand/50 px-6 py-2.5 text-xs font-medium text-tamarind">
          {freeShippingRemaining > 0 ? (
            <span>Add ₹{freeShippingRemaining} more for FREE pan-India shipping!</span>
          ) : (
            <span className="font-semibold text-cardamom">
              ✓ Unlocked FREE pan-India shipping!
            </span>
          )}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-12 w-12 text-tamarind/25 mb-3" />
              <p className="font-display text-lg font-semibold text-tamarind">Your bag is empty</p>
              <p className="mt-1 text-sm text-tamarind/60 max-w-xs">
                Explore our aged tamarind pastes, single-origin spices, and wood-pressed oils.
              </p>
            </div>
          ) : (
            items.map(({ product, variant, quantity }) => (
              <div
                key={variant.sku}
                className="flex gap-3.5 rounded-xl border border-sand bg-white p-3"
              >
                <img
                  src={resolveTamarindImage(product.image_url, variant.sku)}
                  alt={`${product.name} ${variant.label}`}
                  className="h-24 w-18 shrink-0 rounded-lg border border-sand/60 bg-cream/50 object-contain p-0.5"
                />
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-tamarind leading-tight">
                        {product.name}
                      </h3>
                      <p className="text-xs font-bold text-terracotta">Pack: {variant.label}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(variant.sku)}
                      className="text-tamarind/40 hover:text-terracotta cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center rounded-full border border-sand bg-cream">
                      <button
                        type="button"
                        onClick={() => updateQuantity(variant.sku, quantity - 1)}
                        className="p-1.5 text-tamarind hover:text-terracotta cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(variant.sku, quantity + 1)}
                        className="p-1.5 text-tamarind hover:text-terracotta cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-tamarind">
                      ₹{variant.price_inr * quantity}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-sand bg-white px-6 py-5 space-y-3.5">
            {utm?.utm_source && (
              <div className="rounded-lg bg-turmeric/10 px-3 py-1.5 text-[11px] font-medium text-tamarind">
                Channel attribution active:{' '}
                <span className="font-bold uppercase">{utm.utm_source}</span>
                {utm.utm_medium ? ` / ${utm.utm_medium}` : ''}
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-tamarind/70">
                <span>Subtotal</span>
                <span>₹{subtotalInr}</span>
              </div>
              <div className="flex justify-between text-tamarind/70">
                <span>Shipping</span>
                <span>{shippingInr === 0 ? 'FREE' : `₹${shippingInr}`}</span>
              </div>
              <div className="flex justify-between border-t border-sand pt-2 text-base font-bold text-tamarind">
                <span>Total (Prepaid Online)</span>
                <span>₹{totalInr}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckoutClick}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-tamarind py-3.5 text-sm font-semibold text-cream shadow-md transition hover:bg-terracotta cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              Pay Online • ₹{totalInr}
            </button>

            <a
              href={buildCartWhatsAppShareUrl(items, totalInr)}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full border border-cardamom/30 py-2.5 text-xs font-semibold text-cardamom transition hover:bg-cardamom/5"
            >
              <MessageCircle className="h-4 w-4" />
              Share Cart on WhatsApp
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
