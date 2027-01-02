import { CheckCircle2, CreditCard, Lock, MapPin, MessageCircle, ShieldCheck, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { FssaiBadge } from './FssaiBadge';
import { useCart } from '../context/CartContext';
import { getStoredUtm, trackCommerceEvent } from '../lib/analytics';
import { api } from '../lib/api';
import { getDeliveryEstimate } from '../lib/delivery';
import { buildWhatsAppLink } from '../lib/whatsapp';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: { name: string; email: string; contact: string };
    theme: { color: string };
    handler: (res: RazorpayResponse) => void;
    modal?: { ondismiss?: () => void };
  }) => { open: () => void };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as RazorpayWindow).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const STATE_CITIES: Record<string, string[]> = {
  'Tamil Nadu': [
    'Chennai',
    'Coimbatore',
    'Madurai',
    'Tiruchirappalli',
    'Salem',
    'Tirunelveli',
    'Erode',
    'Vellore',
    'Dharmapuri',
    'Thanjavur',
    'Thoothukudi',
    'Hosur',
    'Nagercoil',
    'Kanchipuram',
    'Pollachi',
    'Karur',
    'Tiruppur',
    'Dindigul',
  ],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi'],
  Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Palakkad'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Tirupati', 'Guntur', 'Nellore'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Khammam'],
  Puducherry: ['Puducherry', 'Karaikal'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
  Delhi: ['New Delhi', 'Dwarka', 'Rohini', 'Saket'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur'],
  Other: [],
};

interface PincodePlace {
  name: string;
  block: string;
  branchType: string;
  district: string;
  state: string;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const { items, subtotalInr, clearCart } = useCart();

  const provider = 'razorpay' as const;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [line1, setLine1] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [cityChoice, setCityChoice] = useState('');
  const [customCity, setCustomCity] = useState('');

  const [pinPlaces, setPinPlaces] = useState<PincodePlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState('');
  const [pinLookupStatus, setPinLookupStatus] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');

  const [shippingQuote, setShippingQuote] = useState<{
    shipping_inr: number;
    courier_name: string | null;
    etd: string | null;
    estimated_delivery_days: string | null;
    weight_kg: number;
    source: 'shiprocket_live' | 'fallback';
  } | null>(null);
  const [shippingLoading, setShippingLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order_number: string;
    mode: string;
    amount_inr: number;
  } | null>(null);

  const city = cityChoice === '__OTHER__' ? customCity : cityChoice;
  const availableCities = STATE_CITIES[stateName] ?? [];
  const stateOptions = stateName && !STATE_CITIES[stateName] ? [stateName, ...Object.keys(STATE_CITIES)] : Object.keys(STATE_CITIES);
  const deliveryEstimate = getDeliveryEstimate(stateName, city);
  const computedShippingInr = shippingQuote?.shipping_inr ?? null;
  const payableTotalInr = Number((subtotalInr + (computedShippingInr ?? 0)).toFixed(2));
  const cartQuoteSignature = items
    .map((i) => `${i.variant?.sku || i.product.sku}:${i.variant?.label || ''}:${i.quantity}`)
    .join('|');

  useEffect(() => {
    const cleanPin = postalCode.replace(/\D/g, '');
    if (cleanPin.length !== 6) {
      setPinPlaces([]);
      setSelectedPlace('');
      setPinLookupStatus('idle');
      return;
    }

    let cancelled = false;
    setPinLookupStatus('loading');

    api
      .lookupPincode(cleanPin)
      .then((res) => {
        if (cancelled) return;
        if (!res.found || res.places.length === 0) {
          setPinPlaces([]);
          setSelectedPlace('');
          setPinLookupStatus('not_found');
          return;
        }

        setPinPlaces(res.places);
        setSelectedPlace(res.places[0].name);
        setPinLookupStatus('found');

        if (res.state) {
          setStateName(res.state);
          const citiesForState = STATE_CITIES[res.state] ?? [];
          const matchedCity = citiesForState.find(
            (c) => c.toLowerCase() === res.district.toLowerCase(),
          );
          if (matchedCity) {
            setCityChoice(matchedCity);
            setCustomCity('');
          } else if (res.district) {
            setCityChoice('__OTHER__');
            setCustomCity(res.district);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setPinLookupStatus('not_found');
      });

    return () => {
      cancelled = true;
    };
  }, [postalCode]);

  useEffect(() => {
    const cleanPin = postalCode.replace(/\D/g, '');
    if (cleanPin.length !== 6 || items.length === 0) {
      setShippingQuote(null);
      setShippingLoading(false);
      return;
    }

    let cancelled = false;
    setShippingLoading(true);
    api
      .getShippingQuote({
        delivery_pincode: cleanPin,
        state: stateName,
        items: items.map((i) => ({
          sku: i.variant?.sku || i.product.sku,
          variant_label: i.variant?.label || i.product.weight_label,
          quantity: i.quantity,
        })),
      })
      .then((res) => {
        if (!cancelled) {
          setShippingQuote(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setShippingQuote(null);
        }
      })
      .finally(() => {
        if (!cancelled) setShippingLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postalCode, stateName, cartQuoteSignature, items]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const utm = getStoredUtm();
      const checkoutRes = await api.createCheckout({
        customer_name: name.trim(),
        customer_email: email.trim(),
        customer_phone: phone.trim(),
        shipping_address: {
          line1: line1.trim(),
          line2: selectedPlace.trim(),
          alternate_phone: alternatePhone.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postal_code: postalCode.trim(),
          country: 'India',
        },
        items: items.map((i) => ({
          slug: i.product.slug,
          variant_sku: i.variant?.sku || i.product.sku,
          quantity: i.quantity,
        })),
        payment_provider: provider,
        utm: utm ?? undefined,
      });

      const finalizeSuccess = async (paymentId: string, orderId: string, signature?: string) => {
        const verifyRes = await api.verifyPayment({
          order_number: checkoutRes.order_number,
          payment_provider: provider,
          payment_id: paymentId,
          payment_order_id: orderId,
          signature,
        });

        trackCommerceEvent('Purchase', {
          valueInr: checkoutRes.amount_inr,
          contentIds: items.map((i) => i.variant?.sku || i.product.sku),
          email,
          phone,
        });

        clearCart();
        try {
          const prev = JSON.parse(localStorage.getItem('tamarind_recent_orders') || '[]') as string[];
          localStorage.setItem(
            'tamarind_recent_orders',
            JSON.stringify([verifyRes.order_number, ...prev.filter((id) => id !== verifyRes.order_number)].slice(0, 5)),
          );
        } catch {
          // ignore storage errors
        }
        setConfirmedOrder({
          order_number: verifyRes.order_number,
          mode: verifyRes.mode,
          amount_inr: checkoutRes.amount_inr,
        });
        setLoading(false);
      };

      // Live Razorpay Checkout Popup when RAZORPAY_KEY_ID & SECRET are configured
      if (provider === 'razorpay' && checkoutRes.payment_mode === 'live' && checkoutRes.client_key) {
        const loaded = await loadRazorpayScript();
        const RazorpayCtor = (window as RazorpayWindow).Razorpay;
        if (!loaded || !RazorpayCtor) {
          throw new Error('Could not load Razorpay Checkout. Check your internet connection.');
        }

        const rzp = new RazorpayCtor({
          key: checkoutRes.client_key,
          amount: Math.round(checkoutRes.amount_inr * 100),
          currency: checkoutRes.currency,
          name: BRAND_CONFIG.name,
          description: `Order ${checkoutRes.order_number}`,
          order_id: checkoutRes.payment_order_id,
          prefill: {
            name: name.trim(),
            email: email.trim(),
            contact: phone.trim(),
          },
          theme: { color: '#3B1F16' },
          handler: (response) => {
            finalizeSuccess(
              response.razorpay_payment_id,
              response.razorpay_order_id,
              response.razorpay_signature,
            ).catch((err) => {
              setError(err instanceof Error ? err.message : 'Payment verification failed');
              setLoading(false);
            });
          },
          modal: {
            ondismiss: () => {
              setError('Payment popup closed. Click Pay again when ready.');
              setLoading(false);
            },
          },
        });
        rzp.open();
        return;
      }

      // Sandbox simulation mode when gateway keys are not yet configured in server/.env
      await finalizeSuccess(`pay_sandbox_${Date.now()}`, checkoutRes.payment_order_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-tamarind/55 p-0 sm:p-4 backdrop-blur-xs">
      <div className="relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-sand bg-cream p-5 pb-7 shadow-2xl sm:p-8">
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
          <div className="py-4 sm:py-6 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cardamom/15 text-cardamom">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-tamarind">Order Confirmed!</h2>
              <p className="mt-1 text-sm text-tamarind/75">
                Order ID <span className="font-bold text-tamarind">{confirmedOrder.order_number}</span>{' '}
                for <span className="font-bold">₹{confirmedOrder.amount_inr}</span> has been placed.
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 text-left">
              <div className="rounded-2xl border border-cardamom/25 bg-cardamom/5 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-cardamom">
                  Order Status
                </p>
                <p className="mt-0.5 text-sm font-bold text-tamarind">Confirmed &amp; Paid</p>
                <p className="mt-0.5 text-[11px] text-tamarind/65">
                  Prepaid via <span className="uppercase font-semibold">{confirmedOrder.mode}</span>
                </p>
              </div>
              <div className="rounded-2xl border border-turmeric/35 bg-turmeric/10 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                  Delivery Status
                </p>
                <p className="mt-0.5 text-sm font-bold text-tamarind">Preparing for Dispatch</p>
                <p className="mt-0.5 text-[11px] text-tamarind/65">
                  Est. {deliveryEstimate.daysText} ({deliveryEstimate.dateRangeText})
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2.5 pt-2">
              <Link
                to={`/track-order?order=${encodeURIComponent(confirmedOrder.order_number)}`}
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="rounded-full bg-tamarind px-7 py-3 text-sm font-semibold text-cream transition active:scale-95 hover:bg-terracotta"
              >
                Track Order &amp; Delivery Status →
              </Link>
              <a
                href={buildWhatsAppLink(
                  `Hi ${BRAND_CONFIG.name}! My order ${confirmedOrder.order_number} (₹${confirmedOrder.amount_inr}) is confirmed. Please share dispatch updates here.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-cardamom/35 bg-cardamom/5 px-5 py-3 text-sm font-semibold text-cardamom transition active:scale-95 hover:bg-cardamom/10"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Updates
              </a>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="rounded-full border border-sand bg-white px-7 py-3 text-sm font-semibold text-tamarind transition active:scale-95 hover:border-turmeric cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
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
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">
                  Phone / WhatsApp
                </label>
                <input
                  required
                  minLength={8}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">
                  Alternative Number (Optional)
                </label>
                <input
                  minLength={8}
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-tamarind">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-tamarind">
                  Delivery Address (Door No. &amp; Street)
                </label>
                <input
                  required
                  minLength={3}
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                />
              </div>

              {/* PIN Code Lookup */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">
                  PIN Code (6 digits)
                </label>
                <input
                  required
                  minLength={6}
                  maxLength={6}
                  inputMode="numeric"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm font-semibold tracking-wider focus:border-turmeric focus:outline-none"
                />
                {pinLookupStatus === 'loading' && (
                  <p className="mt-1 text-[11px] font-medium text-tamarind/65">
                    Finding places for {postalCode}...
                  </p>
                )}
                {pinLookupStatus === 'found' && (
                  <p className="mt-1 text-[11px] font-semibold text-cardamom">
                    ✓ {pinPlaces.length} places found for {postalCode}
                  </p>
                )}
                {pinLookupStatus === 'not_found' && (
                  <p className="mt-1 text-[11px] text-terracotta">
                    PIN places unavailable — select State &amp; City below
                  </p>
                )}
              </div>

              {/* Area / Place Dropdown from PIN Code */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">
                  Area / Place (From PIN)
                </label>
                {pinPlaces.length > 0 ? (
                  <select
                    required
                    value={selectedPlace}
                    onChange={(e) => setSelectedPlace(e.target.value)}
                    className="w-full rounded-xl border border-cardamom/40 bg-white px-3 py-2.5 text-sm font-medium text-tamarind focus:border-turmeric focus:outline-none"
                  >
                    {pinPlaces.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} {p.branchType ? `(${p.branchType.replace(' Post Office', '')})` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={selectedPlace}
                    onChange={(e) => setSelectedPlace(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                  />
                )}
              </div>

              {/* State & City */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">State</label>
                <select
                  required
                  value={stateName}
                  onChange={(e) => {
                    const nextState = e.target.value;
                    setStateName(nextState);
                    const nextCities = STATE_CITIES[nextState] ?? [];
                    setCityChoice(nextCities.length === 0 ? '__OTHER__' : '');
                    setCustomCity('');
                  }}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                >
                  {stateOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">
                  City / District
                </label>
                <select
                  required
                  value={cityChoice}
                  onChange={(e) => setCityChoice(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                >
                  <option value="">Select City</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__OTHER__">Other City...</option>
                </select>
              </div>

              {cityChoice === '__OTHER__' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-tamarind">
                    Enter Your City / Town
                  </label>
                  <input
                    required
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm focus:border-turmeric focus:outline-none"
                  />
                </div>
              )}

              {pinPlaces.length > 1 && (
                <div className="sm:col-span-2 rounded-2xl border border-sand bg-white/80 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-tamarind/70">
                    <MapPin className="h-3.5 w-3.5 text-terracotta" />
                    Tap Your Exact Place for PIN {postalCode}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {pinPlaces.map((p) => {
                      const active = selectedPlace === p.name;
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => setSelectedPlace(p.name)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-tamarind text-turmeric'
                              : 'border border-sand bg-cream text-tamarind hover:border-turmeric'
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Estimated Delivery Banner */}
            <div className="flex items-start gap-3 rounded-2xl border border-cardamom/25 bg-cardamom/5 p-3.5 text-xs">
              <Truck className="h-4 w-4 shrink-0 text-cardamom mt-0.5" />
              <div>
                <p className="font-bold text-tamarind">
                  Estimated Delivery{city ? ` to ${city}` : ` (${stateName})`}:{' '}
                  <span className="text-cardamom">
                    {shippingQuote?.estimated_delivery_days
                      ? `${shippingQuote.estimated_delivery_days} days`
                      : deliveryEstimate.daysText}
                  </span>
                </p>
                <p className="text-tamarind/70">
                  {shippingQuote?.etd ? (
                    <>
                      Expected arrival: <strong>{shippingQuote.etd}</strong>
                    </>
                  ) : (
                    <>
                      Expected arrival: <strong>{deliveryEstimate.dateRangeText}</strong>
                    </>
                  )}
                  {shippingQuote?.courier_name ? (
                    <> • Courier: <strong>{shippingQuote.courier_name}</strong></>
                  ) : (
                    ' (Dispatched within 24–48 hrs)'
                  )}
                </p>
              </div>
            </div>

            {/* Razorpay Secure Online Payment */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-tamarind/20 bg-white p-3.5 sm:p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tamarind text-turmeric">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-tamarind">
                    Razorpay Secure Online Payment
                  </p>
                  <p className="text-[11px] text-tamarind/65">
                    UPI (GPay, PhonePe, Paytm), Cards &amp; Netbanking
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-cardamom/10 px-2.5 py-1 text-[10px] font-bold text-cardamom">
                <ShieldCheck className="h-3.5 w-3.5" />
                SSL Verified
              </span>
            </div>

            <div className="rounded-xl border border-sand bg-white p-4 text-sm space-y-1">
              <div className="flex justify-between text-tamarind/70">
                <span>Subtotal ({items.length} products)</span>
                <span>₹{subtotalInr}</span>
              </div>
              <div className="flex justify-between text-tamarind/70">
                <span>
                  Courier Charge
                  {shippingQuote?.weight_kg ? ` (${shippingQuote.weight_kg} kg)` : ''}
                </span>
                <span>
                  {shippingLoading
                    ? 'Calculating...'
                    : computedShippingInr !== null
                      ? `₹${computedShippingInr}`
                      : 'Enter 6-digit PIN'}
                </span>
              </div>
              <div className="flex justify-between border-t border-sand pt-2 font-bold text-tamarind">
                <span>Payable Online</span>
                <span>
                  {shippingLoading
                    ? '...'
                    : computedShippingInr !== null
                      ? `₹${payableTotalInr}`
                      : `₹${subtotalInr} + Shipping`}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || shippingLoading || items.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-tamarind py-3.5 text-sm font-semibold text-cream shadow-md transition hover:bg-terracotta disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? 'Processing Secure Payment...'
                : shippingLoading
                  ? 'Calculating Courier Charge...'
                  : computedShippingInr !== null
                    ? `Pay ₹${payableTotalInr} with Razorpay`
                    : `Continue • ₹${subtotalInr} + Courier`}
            </button>
            <div className="flex justify-center pt-1">
              <FssaiBadge compact />
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
