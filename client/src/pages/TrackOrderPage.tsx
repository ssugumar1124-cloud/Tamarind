import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { BRAND_CONFIG } from '../config/brand';
import { api } from '../lib/api';
import { getDeliveryEstimate } from '../lib/delivery';
import { buildWhatsAppLink } from '../lib/whatsapp';

type TrackedOrder = Awaited<ReturnType<typeof api.trackOrder>>['order'];

const RECENT_ORDERS_KEY = 'tamarind_recent_orders';

const STEPS = [
  { key: 'created', label: 'Order Placed', desc: 'Order received & recorded', icon: Package },
  { key: 'confirmed', label: 'Confirmed', desc: 'Payment verified & queued', icon: CheckCircle2 },
  { key: 'packed', label: 'Packed', desc: 'Freshly sealed in pouch', icon: PackageCheck },
  { key: 'shipped', label: 'Shipped', desc: 'In transit with courier', icon: Truck },
  { key: 'delivered', label: 'Delivered', desc: 'Delivered to your doorstep', icon: CheckCircle2 },
];

function getOrderAndDeliverySummary(order: TrackedOrder) {
  const courier = order.tracking?.courier;
  switch (order.order_status) {
    case 'created':
      return {
        orderTitle: 'Order Placed',
        orderDesc: 'We have received your order and are confirming payment.',
        deliveryTitle: 'Awaiting Dispatch',
        deliveryDesc: 'Packing starts right after order confirmation.',
        deliveryTone: 'bg-sand/50 border-sand text-tamarind',
      };
    case 'confirmed':
      return {
        orderTitle: 'Order Confirmed',
        orderDesc: 'Payment verified. Your order is queued for fresh packing.',
        deliveryTitle: 'Preparing for Dispatch',
        deliveryDesc: 'Packing your fresh tamarind batch in Dindigul.',
        deliveryTone: 'bg-turmeric/10 border-turmeric/35 text-terracotta',
      };
    case 'packed':
      return {
        orderTitle: 'Packed & Sealed',
        orderDesc: 'Your airtight pouch is packed and quality-checked.',
        deliveryTitle: 'Ready for Courier Pickup',
        deliveryDesc: 'Awaiting courier partner pickup for shipping.',
        deliveryTone: 'bg-turmeric/10 border-turmeric/35 text-terracotta',
      };
    case 'shipped':
      return {
        orderTitle: 'Shipped',
        orderDesc: 'Your order has left our Dindigul dispatch hub.',
        deliveryTitle: courier ? `In Transit via ${courier}` : 'Out in Transit',
        deliveryDesc: 'On the way to your delivery address.',
        deliveryTone: 'bg-cardamom/10 border-cardamom/30 text-cardamom',
      };
    case 'delivered':
      return {
        orderTitle: 'Delivered',
        orderDesc: 'Your order has been completed and delivered.',
        deliveryTitle: 'Delivered Successfully',
        deliveryDesc: 'Package delivered to your destination.',
        deliveryTone: 'bg-cardamom/15 border-cardamom/35 text-cardamom',
      };
    case 'cancelled':
      return {
        orderTitle: 'Order Cancelled',
        orderDesc: 'This order was cancelled.',
        deliveryTitle: 'Delivery Cancelled',
        deliveryDesc: 'Contact us on WhatsApp if you need refund assistance.',
        deliveryTone: 'bg-terracotta/10 border-terracotta/35 text-terracotta',
      };
    default:
      return {
        orderTitle: order.order_status,
        orderDesc: 'Order is being processed.',
        deliveryTitle: 'Processing Delivery',
        deliveryDesc: 'Check back shortly for live shipping updates.',
        deliveryTone: 'bg-sand/50 border-sand text-tamarind',
      };
  }
}

export function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('order') || '';

  const [orderInput, setOrderInput] = useState(initialQuery);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelPhone, setCancelPhone] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_ORDERS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const removeRecentOrder = useCallback((orderId: string) => {
    setRecentOrders((prev) => {
      const updated = prev.filter((id) => id !== orderId);
      try {
        if (updated.length > 0) {
          localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
        } else {
          localStorage.removeItem(RECENT_ORDERS_KEY);
        }
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  }, []);

  const clearRecentOrders = useCallback(() => {
    setRecentOrders([]);
    try {
      localStorage.removeItem(RECENT_ORDERS_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const performLookup = useCallback(
    async (orderId: string) => {
      const clean = orderId.trim().toUpperCase();
      if (!clean) return;
      setLoading(true);
      setError(null);
      try {
        const res = await api.trackOrder(clean);
        setOrder(res.order);
        setSearchParams({ order: clean }, { replace: true });
        setRecentOrders((prev) => {
          const updated = [clean, ...prev.filter((id) => id !== clean)].slice(0, 5);
          localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
          return updated;
        });
      } catch (err) {
        setOrder(null);
        const message = err instanceof Error ? err.message : 'Order not found';
        setError(message);
        if (/not found/i.test(message)) {
          removeRecentOrder(clean);
        }
      } finally {
        setLoading(false);
      }
    },
    [removeRecentOrder, setSearchParams],
  );

  useEffect(() => {
    if (initialQuery) {
      performLookup(initialQuery);
    }
  }, [initialQuery, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowCancelForm(false);
    setCancelError(null);
    setCancelSuccess(null);
    performLookup(orderInput);
  };

  const handleRequestCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setCancelSubmitting(true);
    setCancelError(null);
    setCancelSuccess(null);
    try {
      const res = await api.requestCancelOrder({
        order_number: order.order_number,
        phone: cancelPhone.trim(),
        reason: cancelReason.trim(),
      });
      setOrder((prev) => (prev ? { ...prev, cancel_request: res.cancel_request } : prev));
      setShowCancelForm(false);
      setCancelSuccess(
        'Cancellation request submitted. Once approved, any prepaid refund is initiated back to your original Razorpay payment method within 5–7 business days.',
      );
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Could not submit cancellation request');
    } finally {
      setCancelSubmitting(false);
    }
  };

  const currentStepIndex = order
    ? STEPS.findIndex((s) => s.key === order.order_status)
    : -1;
  const deliveryEstimate = order
    ? getDeliveryEstimate(order.state, order.city, order.created_at)
    : null;
  const statusSummary = order ? getOrderAndDeliverySummary(order) : null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Live Order Status
          </p>
          <h1 className="font-display text-3xl font-bold text-tamarind sm:text-4xl">
            Track Your Tamarind Order
          </h1>
          <p className="text-sm text-tamarind/70">
            Enter your Order ID (for example <code>TAM-20261207-DEMO1</code>) to check live
            packing, shipping, and delivery updates.
          </p>
        </div>

        {/* Search Box */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 rounded-3xl border border-sand bg-white p-5 shadow-xs sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tamarind/45" />
            <input
              required
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value)}
              placeholder="Enter Order ID (e.g. TAM-20261207-XXXX)"
              className="w-full rounded-full border border-sand bg-cream py-3 pl-10 pr-4 text-sm font-semibold uppercase tracking-wide text-tamarind placeholder:normal-case placeholder:font-normal focus:border-turmeric focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-tamarind px-7 py-3 text-sm font-semibold text-cream shadow hover:bg-terracotta disabled:opacity-55 cursor-pointer"
          >
            {loading ? 'Checking...' : 'Track Order'}
          </button>
        </form>

        {/* Saved Recent Orders on This Device */}
        {recentOrders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-tamarind/65">Your recent orders:</span>
            {recentOrders.map((id) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-full border border-sand bg-white pl-3 pr-1.5 py-1 font-bold text-tamarind hover:border-turmeric"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOrderInput(id);
                    performLookup(id);
                  }}
                  className="cursor-pointer"
                >
                  {id}
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentOrder(id)}
                  aria-label={`Remove ${id} from recent orders`}
                  title="Remove from list"
                  className="rounded-full p-0.5 text-tamarind/45 hover:bg-sand/60 hover:text-terracotta cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearRecentOrders}
              className="ml-1 font-semibold text-terracotta/80 underline-offset-2 hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-terracotta/40 bg-terracotta/10 px-5 py-4 text-sm text-terracotta">
            {error}
          </div>
        )}

        {/* Order Status Result */}
        {order && statusSummary && (
          <div className="animate-fade-up rounded-3xl border border-sand bg-white p-5 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-tamarind/60">
                  Order Number
                </p>
                <h2 className="font-display text-2xl font-bold text-tamarind">
                  {order.order_number}
                </h2>
                <p className="mt-1 text-xs text-tamarind/65">
                  Placed on {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
              <div className="text-left sm:text-right space-y-1">
                <span className="inline-block rounded-full bg-cardamom/15 px-3.5 py-1 text-xs font-bold uppercase text-cardamom">
                  {statusSummary.orderTitle}
                </span>
                <p className="text-xs text-tamarind/65">
                  Payment: <strong className="uppercase">{order.payment_status}</strong> (
                  {order.payment_provider})
                </p>
              </div>
            </div>

            {/* Clear Order Status & Delivery Status Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-sand bg-cream/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-tamarind/60">
                  Order Status
                </p>
                <p className="mt-1 font-display text-lg font-bold text-tamarind">
                  {statusSummary.orderTitle}
                </p>
                <p className="mt-0.5 text-xs text-tamarind/75 leading-relaxed">
                  {statusSummary.orderDesc}
                </p>
              </div>

              <div className={`rounded-2xl border p-4 ${statusSummary.deliveryTone}`}>
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                  Delivery Status
                </p>
                <p className="mt-1 font-display text-lg font-bold text-tamarind">
                  {statusSummary.deliveryTitle}
                </p>
                <p className="mt-0.5 text-xs text-tamarind/80 leading-relaxed">
                  {statusSummary.deliveryDesc}
                </p>
              </div>
            </div>

            {/* Refund Confirmation Card */}
            {order.refund?.refund_id && (
              <div className="rounded-2xl border border-cardamom/35 bg-cardamom/10 p-4 text-xs space-y-1">
                <p className="font-bold uppercase tracking-wider text-cardamom">
                  {order.refund.is_partial ? 'Partial Refund Initiated' : 'Refund Initiated'} • ₹
                  {order.refund.amount_inr}
                </p>
                <p className="text-tamarind/85">
                  Refund ID: <strong className="font-mono">{order.refund.refund_id}</strong>
                  {order.refund.reason ? ` • ${order.refund.reason}` : ''}
                </p>
                <p className="text-tamarind/70">
                  Amount will be credited back to your original UPI / Card / Bank Account within{' '}
                  <strong>5–7 business days</strong>.
                </p>
              </div>
            )}

            {/* Cancel Request Banner */}
            {order.cancel_request?.status === 'pending' && order.order_status !== 'cancelled' && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-bold uppercase tracking-wider">Cancellation Request Pending</p>
                <p className="mt-0.5">
                  Reason: <strong>{order.cancel_request.reason}</strong>. Our team is reviewing your
                  request and will confirm via email shortly.
                </p>
              </div>
            )}

            {cancelSuccess && (
              <div className="rounded-2xl border border-cardamom/35 bg-cardamom/10 p-3.5 text-xs font-semibold text-cardamom">
                {cancelSuccess}
              </div>
            )}

            {/* Progress Stepper: Vertical on Mobile, Horizontal on Desktop */}
            {order.order_status === 'cancelled' ? (
              <div className="flex items-center gap-3 rounded-2xl border border-terracotta/30 bg-terracotta/10 p-4 text-sm text-terracotta">
                <XCircle className="h-5 w-5 shrink-0" />
                <span>
                  {order.refund?.refund_id
                    ? `This order was cancelled and ₹${order.refund.amount_inr} refund (${order.refund.refund_id}) has been initiated (5–7 business days).`
                    : 'This order was cancelled. Please contact us on WhatsApp if you need refund assistance.'}
                </span>
              </div>
            ) : (
              <>
                <div className="space-y-3 sm:hidden">
                  {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const completed = currentStepIndex >= idx;
                    const active = currentStepIndex === idx;
                    return (
                      <div
                        key={step.key}
                        className={`flex items-center gap-3 rounded-2xl border p-3 ${
                          active
                            ? 'border-turmeric bg-turmeric/10'
                            : completed
                              ? 'border-cardamom/30 bg-cardamom/5'
                              : 'border-sand bg-cream/40 opacity-65'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
                            completed
                              ? 'border-cardamom bg-cardamom text-white'
                              : 'border-sand bg-white text-tamarind/40'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-tamarind">{step.label}</p>
                          <p className="text-[11px] text-tamarind/70">{step.desc}</p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            active
                              ? 'bg-turmeric text-tamarind'
                              : completed
                                ? 'bg-cardamom/15 text-cardamom'
                                : 'bg-sand text-tamarind/50'
                          }`}
                        >
                          {active ? 'Current' : completed ? 'Done' : 'Pending'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden sm:grid sm:grid-cols-5 gap-2">
                  {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const completed = currentStepIndex >= idx;
                    const active = currentStepIndex === idx;
                    return (
                      <div key={step.key} className="flex flex-col items-center text-center gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                            completed
                              ? 'border-cardamom bg-cardamom text-white'
                              : 'border-sand bg-cream text-tamarind/40'
                          } ${active ? 'ring-4 ring-turmeric/35' : ''}`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span
                          className={`text-[11px] font-semibold leading-tight ${
                            completed ? 'text-tamarind' : 'text-tamarind/45'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Courier / Tracking Info if Added by Admin */}
            {order.tracking && (order.tracking.courier || order.tracking.tracking_number) && (
              <div className="rounded-2xl border border-turmeric/40 bg-turmeric/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-tamarind">
                    Courier Dispatch Details
                  </p>
                  <p className="font-semibold text-tamarind">
                    {order.tracking.courier || 'Courier Partner'} • Tracking ID:{' '}
                    <span className="font-mono font-bold text-terracotta">
                      {order.tracking.tracking_number || '-'}
                    </span>
                  </p>
                </div>
                {order.tracking.tracking_url && (
                  <a
                    href={order.tracking.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta"
                  >
                    Track Shipment <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* Items & Destination */}
            <div className="grid gap-5 sm:grid-cols-2 border-t border-sand pt-5 text-sm">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-tamarind/60">
                  Items Ordered
                </p>
                <ul className="space-y-1.5">
                  {order.items.map((item, idx) => (
                    <li key={`${item.variant_label}-${idx}`} className="flex justify-between">
                      <span>
                        {item.quantity}× {item.product_name} ({item.variant_label})
                      </span>
                      <span className="font-bold">₹{item.line_total_inr}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between border-t border-sand pt-2 font-bold text-tamarind">
                  <span>Total Paid</span>
                  <span>₹{order.total_inr}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-tamarind/60">
                  Delivery Destination
                </p>
                <p className="inline-flex items-start gap-1.5 text-tamarind/85">
                  <MapPin className="h-4 w-4 shrink-0 text-terracotta mt-0.5" />
                  <span>
                    {order.area ? `${order.area}, ` : ''}
                    {order.city}, {order.state}
                  </span>
                </p>
                {deliveryEstimate && order.order_status !== 'delivered' && order.order_status !== 'cancelled' && (
                  <p className="rounded-xl bg-cream px-3 py-2 text-xs text-tamarind/80 border border-sand">
                    Estimated Delivery: <strong className="text-cardamom">{deliveryEstimate.daysText}</strong>{' '}
                    ({deliveryEstimate.dateRangeText})
                  </p>
                )}
                <div className="pt-2 flex flex-wrap gap-2">
                  <a
                    href={buildWhatsAppLink(
                      `Hi ${BRAND_CONFIG.name}! Checking status for my order ${order.order_number}.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-cardamom/35 px-4 py-2 text-xs font-semibold text-cardamom hover:bg-cardamom/5"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Ask About This Order on WhatsApp
                  </a>
                  {['created', 'confirmed'].includes(order.order_status) &&
                    order.cancel_request?.status !== 'pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowCancelForm((prev) => !prev);
                          setCancelError(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-terracotta/35 px-4 py-2 text-xs font-semibold text-terracotta hover:bg-terracotta/5 cursor-pointer"
                      >
                        Request Cancellation
                      </button>
                    )}
                </div>

                {showCancelForm && (
                  <form
                    onSubmit={handleRequestCancel}
                    className="mt-3 rounded-2xl border border-terracotta/30 bg-terracotta/5 p-3.5 space-y-2.5 text-xs"
                  >
                    <p className="font-bold text-tamarind">
                      Cancel before dispatch (verified by checkout phone number)
                    </p>
                    {cancelError && (
                      <p className="rounded-lg bg-terracotta/10 px-2.5 py-1.5 font-semibold text-terracotta">
                        {cancelError}
                      </p>
                    )}
                    <div>
                      <label className="mb-1 block font-semibold text-tamarind">
                        Registered Phone Number
                      </label>
                      <input
                        required
                        minLength={8}
                        value={cancelPhone}
                        onChange={(e) => setCancelPhone(e.target.value)}
                        className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-tamarind"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-tamarind">
                        Reason (Optional)
                      </label>
                      <input
                        maxLength={300}
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-tamarind"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={cancelSubmitting}
                        className="rounded-full bg-terracotta px-4 py-1.5 font-bold text-cream hover:bg-tamarind cursor-pointer disabled:opacity-60"
                      >
                        {cancelSubmitting ? 'Submitting...' : 'Submit Cancel Request'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCancelForm(false)}
                        className="rounded-full border border-sand bg-white px-3 py-1.5 font-semibold text-tamarind cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="text-center">
          <Link to="/" className="text-xs font-semibold text-tamarind/70 hover:text-terracotta">
            ← Continue Shopping Sindhuja Fin Tamarind
          </Link>
        </div>
      </main>
    </div>
  );
}
