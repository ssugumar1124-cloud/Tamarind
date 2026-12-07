import { CheckCircle2, CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { getStoredUtm, trackCommerceEvent } from '../lib/analytics';
import { api } from '../lib/api';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const { items, subtotalInr, shippingInr, totalInr, clearCart } = useCart();

  const [provider, setProvider] = useState<'razorpay' | 'stripe'>('razorpay');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [postalCode, setPostalCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order_number: string;
    mode: string;
    amount_inr: number;
  } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const utm = getStoredUtm();
      const checkoutRes = await api.createCheckout({
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        shipping_address: {
          line1,
          city,
          state: stateName,
          postal_code: postalCode,
          country: 'India',
        },
        items: items.map((i) => ({
          slug: i.product.slug,
          variant_sku: i.variant.sku,
          quantity: i.quantity,
        })),
        payment_provider: provider,
        utm: utm ?? undefined,
      });

      // Verify payment (in sandbox mode, simulates instant verified online payment;
      // in live mode, integrate Razorpay Checkout JS / Stripe Elements using checkoutRes.client_key)
      const verifyRes = await api.verifyPayment({
        order_number: checkoutRes.order_number,
        payment_provider: provider,
        payment_id: `pay_${Date.now()}`,
        payment_order_id: checkoutRes.payment_order_id,
      });

      trackCommerceEvent('Purchase', {
        valueInr: checkoutRes.amount_inr,
        contentIds: items.map((i) => i.variant.sku),
        email,
        phone,
      });

      clearCart();
      setConfirmedOrder({
        order_number: verifyRes.order_number,
        mode: verifyRes.mode,
        amount_inr: checkoutRes.amount_inr,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-tamarind/55 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-sand bg-cream p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={() => {
            setConfirmedOrder(null);
            onClose();
          }}
          className="absolute right-5 top-5 rounded-full p-2 text-tamarind/60 hover:bg-sand/70 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmedOrder ? (
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cardamom/15 text-cardamom">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="font-display text-2xl font-bold text-tamarind">
              Order Confirmed!
            </h2>
            <p className="text-sm text-tamarind/75">
              Thank you for shopping with Tamarind Organics. Your prepaid online order{' '}
              <span className="font-bold text-tamarind">{confirmedOrder.order_number}</span> for{' '}
              <span className="font-bold">₹{confirmedOrder.amount_inr}</span> has been recorded.
            </p>
            <div className="rounded-xl bg-white border border-sand p-3 text-xs text-tamarind/70">
              Payment Mode: <span className="font-bold uppercase">{confirmedOrder.mode}</span> •
              Conversion tracked to Meta CAPI &amp; UTM Attribution
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onClose();
              }}
              className="rounded-full bg-tamarind px-8 py-3 text-sm font-semibold text-cream hover:bg-terracotta cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-cardamom/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cardamom">
                <Lock className="h-3 w-3" />
                Prepaid Online Checkout Only (No COD)
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-tamarind">
                Complete Your Order
              </h2>
              <p className="text-sm text-tamarind/65">
                Pay securely via UPI, Credit/Debit Card, or Netbanking.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-terracotta/40 bg-terracotta/10 px-4 py-3 text-sm text-terracotta">
                {error}
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-tamarind">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Karthik Subramanian"
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">Phone / WhatsApp</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-tamarind">Delivery Address</label>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House / Flat No., Street Name"
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">City</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Chennai"
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-tamarind">State</label>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-tamarind">PIN Code</label>
                  <input
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="600001"
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Online Payment Gateway Choice */}
            <div>
              <p className="mb-2 text-xs font-semibold text-tamarind">Select Online Payment Gateway</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setProvider('razorpay')}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                    provider === 'razorpay'
                      ? 'border-tamarind bg-white ring-2 ring-turmeric/40'
                      : 'border-sand bg-white/60 hover:bg-white'
                  }`}
                >
                  <CreditCard className="h-5 w-5 text-terracotta" />
                  <div>
                    <p className="text-xs font-bold text-tamarind">Razorpay (India)</p>
                    <p className="text-[11px] text-tamarind/60">UPI, Cards, Netbanking</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider('stripe')}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                    provider === 'stripe'
                      ? 'border-tamarind bg-white ring-2 ring-turmeric/40'
                      : 'border-sand bg-white/60 hover:bg-white'
                  }`}
                >
                  <ShieldCheck className="h-5 w-5 text-cardamom" />
                  <div>
                    <p className="text-xs font-bold text-tamarind">Stripe (Global)</p>
                    <p className="text-[11px] text-tamarind/60">Intl Cards, Apple/GPay</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-sand bg-white p-4 text-sm space-y-1">
              <div className="flex justify-between text-tamarind/70">
                <span>Subtotal ({items.length} products)</span>
                <span>₹{subtotalInr}</span>
              </div>
              <div className="flex justify-between text-tamarind/70">
                <span>Shipping</span>
                <span>{shippingInr === 0 ? 'FREE' : `₹${shippingInr}`}</span>
              </div>
              <div className="flex justify-between border-t border-sand pt-2 font-bold text-tamarind">
                <span>Payable Online</span>
                <span>₹{totalInr}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || items.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-tamarind py-3.5 text-sm font-semibold text-cream shadow-md transition hover:bg-terracotta disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Processing Secure Payment...' : `Pay ₹${totalInr} via ${provider === 'razorpay' ? 'Razorpay' : 'Stripe'}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
