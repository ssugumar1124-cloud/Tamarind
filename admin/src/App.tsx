import {
  BarChart3,
  Box,
  Check,
  Copy,
  Database,
  ExternalLink,
  Instagram,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi, type AdminOverview } from './api';

type AdminTab = 'overview' | 'orders' | 'inventory' | 'traffic' | 'integrations';

const BRAND_NAME = (import.meta.env.VITE_BRAND_NAME as string | undefined) || 'Sindhuja Fin Tamarind';
const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const RAW_STOREFRONT_URL = (import.meta.env.VITE_STOREFRONT_URL as string | undefined)?.trim();
const STOREFRONT_URL = (
  !RAW_STOREFRONT_URL || (!IS_LOCAL_HOST && RAW_STOREFRONT_URL.includes('localhost'))
    ? IS_LOCAL_HOST
      ? 'http://localhost:5173'
      : 'https://tamarind-client.vercel.app'
    : RAW_STOREFRONT_URL
).replace(/\/+$/, '');
const ADMIN_KEY_STORAGE = 'tamarind_admin_key';

const ORDER_STATUS_OPTIONS = [
  'created',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

function getOrderStatusBadgeClass(status: string): string {
  switch (status) {
    case 'confirmed':
      return 'bg-sky-100 text-sky-800';
    case 'packed':
      return 'bg-amber-100 text-amber-800';
    case 'shipped':
      return 'bg-purple-100 text-purple-800';
    case 'delivered':
      return 'bg-cardamom/15 text-cardamom';
    case 'cancelled':
      return 'bg-terracotta/15 text-terracotta';
    default:
      return 'bg-sand text-tamarind/75';
  }
}

function buildSmsUrl(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `sms:+${normalized}?body=${encodeURIComponent(message)}`;
}

function buildWhatsAppUrl(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function App() {
  const [adminKey, setAdminKey] = useState<string>(() => sessionStorage.getItem(ADMIN_KEY_STORAGE) || '');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(Boolean(sessionStorage.getItem(ADMIN_KEY_STORAGE)));

  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [variantDrafts, setVariantDrafts] = useState<
    Record<string, { price_inr: string; compare_at_price_inr: string; stock_qty: string }>
  >({});
  const [variantSaveState, setVariantSaveState] = useState<
    Record<string, { status: 'saving' | 'saved' | 'error'; message?: string }>
  >({});
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { courier: string; tracking_number: string }>
  >({});
  const [orderStatusDrafts, setOrderStatusDrafts] = useState<Record<string, string>>({});
  const [orderSaveState, setOrderSaveState] = useState<
    Record<string, { status: 'saving' | 'saved' | 'error'; message?: string }>
  >({});
  const [refundTarget, setRefundTarget] = useState<AdminOverview['orders'][number] | null>(null);
  const [refundAmountInput, setRefundAmountInput] = useState('');
  const [refundReasonInput, setRefundReasonInput] = useState('Customer requested cancellation');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [utmSource, setUtmSource] = useState('instagram');
  const [utmMedium, setUtmMedium] = useState('reels');
  const [utmCampaign, setUtmCampaign] = useState('tamarind_launch');
  const [utmPath, setUtmPath] = useState('/links');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadOverview = useCallback(async (key: string) => {
    setLoading(true);
    try {
      const overview = await adminApi.getOverview(key);
      setData(overview);
      const drafts: Record<
        string,
        { price_inr: string; compare_at_price_inr: string; stock_qty: string }
      > = {};
      const allProducts =
        overview.products && overview.products.length > 0 ? overview.products : [overview.product];
      for (const prod of allProducts) {
        for (const v of prod.variants ?? []) {
          drafts[v.sku] = {
            price_inr: String(v.price_inr),
            compare_at_price_inr: v.compare_at_price_inr ? String(v.compare_at_price_inr) : '',
            stock_qty: String(v.stock_qty),
          };
        }
      }
      setVariantDrafts(drafts);
      const tDrafts: Record<string, { courier: string; tracking_number: string }> = {};
      const sDrafts: Record<string, string> = {};
      for (const o of overview.orders ?? []) {
        tDrafts[o.order_number] = {
          courier: o.shipping_address?._tracking?.courier ?? '',
          tracking_number: o.shipping_address?._tracking?.tracking_number ?? '',
        };
        sDrafts[o.order_number] = o.order_status;
      }
      setTrackingDrafts(tDrafts);
      setOrderStatusDrafts(sDrafts);
      setIsUnlocked(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load admin data';
      if (message.toLowerCase().includes('passcode')) {
        sessionStorage.removeItem(ADMIN_KEY_STORAGE);
        setIsUnlocked(false);
        setAuthError('Session expired or invalid passcode');
      } else {
        showToast(message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminKey) {
      loadOverview(adminKey);
    }
  }, [adminKey, loadOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      await adminApi.login(passcodeInput);
      sessionStorage.setItem(ADMIN_KEY_STORAGE, passcodeInput);
      setAdminKey(passcodeInput);
      setIsUnlocked(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid passcode');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    setAdminKey('');
    setPasscodeInput('');
    setIsUnlocked(false);
    setData(null);
  };

  const handleOrderStatusChange = async (orderNumber: string, newStatus: string) => {
    setOrderStatusDrafts((prev) => ({ ...prev, [orderNumber]: newStatus }));
    setOrderSaveState((prev) => ({ ...prev, [orderNumber]: { status: 'saving' } }));
    try {
      const t = trackingDrafts[orderNumber];
      const res = await adminApi.updateOrderStatus(adminKey, orderNumber, newStatus, t);
      const savedStatus = res.order?.order_status || newStatus;
      setOrderStatusDrafts((prev) => ({ ...prev, [orderNumber]: savedStatus }));
      setData((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((o) =>
                o.order_number === orderNumber
                  ? {
                      ...o,
                      order_status: savedStatus,
                      shipping_address: {
                        ...o.shipping_address,
                        _tracking: t,
                      },
                    }
                  : o,
              ),
            }
          : prev,
      );
      setOrderSaveState((prev) => ({
        ...prev,
        [orderNumber]: { status: 'saved', message: `Saved: ${savedStatus.toUpperCase()}` },
      }));
      showToast(`Order ${orderNumber} saved as "${savedStatus}"`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update order status';
      setOrderSaveState((prev) => ({
        ...prev,
        [orderNumber]: { status: 'error', message: msg },
      }));
      showToast(msg);
    }
  };

  const handleResendEmail = async (orderNumber: string) => {
    setOrderSaveState((prev) => ({ ...prev, [orderNumber]: { status: 'saving' } }));
    try {
      const res = await adminApi.resendOrderEmail(adminKey, orderNumber);
      setData((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((o) =>
                o.order_number === orderNumber
                  ? {
                      ...o,
                      shipping_address: {
                        ...o.shipping_address,
                        _notifications: res.notifications,
                      },
                    }
                  : o,
              ),
            }
          : prev,
      );
      setOrderSaveState((prev) => ({
        ...prev,
        [orderNumber]: {
          status: res.notifications.email_customer ? 'saved' : 'error',
          message: res.notifications.email_customer ? 'Mail Sent ✓' : 'Mail Failed',
        },
      }));
      showToast(
        res.notifications.email_customer
          ? `Confirmation email sent to ${res.customer_email}`
          : `Failed to email ${res.customer_email}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to resend email';
      setOrderSaveState((prev) => ({ ...prev, [orderNumber]: { status: 'error', message: msg } }));
      showToast(msg);
    }
  };

  const handlePushShiprocket = async (orderNumber: string) => {
    setOrderSaveState((prev) => ({ ...prev, [orderNumber]: { status: 'saving' } }));
    try {
      const res = await adminApi.pushOrderToShiprocket(adminKey, orderNumber);
      setData((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((o) =>
                o.order_number === orderNumber && res.shiprocket
                  ? {
                      ...o,
                      shipping_address: {
                        ...o.shipping_address,
                        _shiprocket: res.shiprocket,
                      },
                    }
                  : o,
              ),
            }
          : prev,
      );
      setOrderSaveState((prev) => ({
        ...prev,
        [orderNumber]: { status: 'saved', message: 'Shiprocket ✓' },
      }));
      showToast(
        res.shiprocket?.sr_order_id
          ? `Order ${orderNumber} synced to Shiprocket (#${res.shiprocket.sr_order_id})`
          : `Order ${orderNumber} synced to Shiprocket`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Shiprocket sync failed';
      setOrderSaveState((prev) => ({
        ...prev,
        [orderNumber]: { status: 'error', message: 'SR Failed' },
      }));
      showToast(msg);
    }
  };

  const handleOpenRefundModal = (order: AdminOverview['orders'][number]) => {
    setRefundTarget(order);
    setRefundAmountInput(String(order.total_inr));
    setRefundReasonInput(order.shipping_address?._cancel_request?.reason || 'Customer requested cancellation');
    setRefundError(null);
  };

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    const amt = Number(refundAmountInput);
    if (!Number.isFinite(amt) || amt <= 0 || amt > refundTarget.total_inr) {
      setRefundError(`Enter a valid amount between ₹1 and ₹${refundTarget.total_inr}`);
      return;
    }

    setRefundSubmitting(true);
    setRefundError(null);
    try {
      const res = await adminApi.refundOrder(adminKey, refundTarget.order_number, {
        amount_inr: amt,
        reason: refundReasonInput.trim() || 'Customer requested cancellation',
      });
      showToast(
        `Refund ₹${res.refund.amount_inr} issued (${res.refund.refund_id}) & email sent`,
      );
      setRefundTarget(null);
      loadOverview(adminKey);
    } catch (err) {
      setRefundError(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setRefundSubmitting(false);
    }
  };

  const handleSaveVariant = async (sku: string) => {
    const draft = variantDrafts[sku];
    if (!draft) return;
    const price = Number(draft.price_inr);
    const rawCompare = draft.compare_at_price_inr.trim();
    const parsedCompare = rawCompare ? Number(rawCompare) : null;
    const compare = parsedCompare !== null && Number.isFinite(parsedCompare) && parsedCompare > 0 ? parsedCompare : null;
    const stock = draft.stock_qty.trim() === '' ? 0 : Number(draft.stock_qty);

    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) {
      const msg = 'Enter valid selling price (> 0) and stock (>= 0)';
      setVariantSaveState((prev) => ({ ...prev, [sku]: { status: 'error', message: msg } }));
      showToast(msg);
      return;
    }

    setVariantSaveState((prev) => ({ ...prev, [sku]: { status: 'saving' } }));
    try {
      await adminApi.updateVariant(adminKey, sku, {
        price_inr: price,
        compare_at_price_inr: compare,
        stock_qty: Math.floor(stock),
      });
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setVariantSaveState((prev) => ({
        ...prev,
        [sku]: { status: 'saved', message: `Saved (${timeLabel})` },
      }));
      showToast(`Saved ${sku} in Supabase`);
      loadOverview(adminKey);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update pack';
      setVariantSaveState((prev) => ({ ...prev, [sku]: { status: 'error', message: msg } }));
      showToast(msg);
    }
  };

  const handleToggleSocialLink = async (id: string, nextActive: boolean) => {
    try {
      await adminApi.toggleSocialLink(adminKey, id, nextActive);
      setData((prev) =>
        prev
          ? {
              ...prev,
              social_links: prev.social_links.map((s) =>
                s.id === id ? { ...s, is_active: nextActive } : s,
              ),
            }
          : prev,
      );
      showToast('Bio link status updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update social link');
    }
  };

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    return data.orders.filter((o) => {
      if (statusFilter !== 'all' && o.order_status !== statusFilter) return false;
      if (!orderSearch.trim()) return true;
      const q = orderSearch.trim().toLowerCase();
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q)
      );
    });
  }, [data, orderSearch, statusFilter]);

  const generatedUtmUrl = useMemo(() => {
    const qs = new URLSearchParams({
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
    });
    const sep = utmPath.includes('?') ? '&' : '?';
    return `${STOREFRONT_URL}${utmPath}${sep}${qs.toString()}`;
  }, [utmSource, utmMedium, utmCampaign, utmPath]);

  const copyValue = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-tamarind flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-cream p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tamarind text-turmeric font-display text-xl font-bold">
                {BRAND_NAME.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-display text-lg font-bold text-tamarind">{BRAND_NAME}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                  Standalone Admin System
                </p>
              </div>
            </div>
            <a
              href={STOREFRONT_URL}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-tamarind/70 hover:text-terracotta"
            >
              Storefront ↗
            </a>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-turmeric/20 px-3 py-1 text-[11px] font-bold text-tamarind">
              <Lock className="h-3.5 w-3.5" />
              Protected Admin Workspace
            </div>
            <h1 className="font-display text-2xl font-bold text-tamarind">Sign in to Admin</h1>
            <p className="text-xs text-tamarind/70">
              Manage orders, Premium &amp; Classic Cover stock &amp; pricing, Instagram UTM analytics, and
              product feeds.
            </p>

            {authError && (
              <div className="rounded-xl border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-terracotta">
                {authError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-tamarind">Admin Passcode</label>
              <input
                type="password"
                required
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter ADMIN_ACCESS_KEY"
                className="w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm focus:border-turmeric focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-tamarind py-3 text-sm font-semibold text-cream shadow hover:bg-terracotta cursor-pointer"
            >
              Unlock Admin System
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'inventory', label: 'Products & Stock', icon: <Box className="h-4 w-4" /> },
    { id: 'traffic', label: 'Social & UTM', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'integrations', label: 'Feeds & System', icon: <Share2 className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-cream flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-full bg-tamarind px-5 py-3 text-xs font-semibold text-cream shadow-xl border border-turmeric/40">
          {toast}
        </div>
      )}

      {/* Sidebar */}
      <aside className="border-b border-sand bg-tamarind text-cream lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:flex lg:flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <p className="font-display text-lg font-bold text-turmeric">{BRAND_NAME}</p>
            <p className="text-[11px] uppercase tracking-widest text-cream/60">Admin System</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Lock Admin"
            className="rounded-lg p-2 text-cream/70 hover:bg-white/10 hover:text-cream cursor-pointer lg:hidden"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto px-3 py-3 lg:flex-col lg:flex-1 lg:px-3 lg:py-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-turmeric text-tamarind shadow-sm'
                  : 'text-cream/80 hover:bg-white/10 hover:text-cream'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden lg:block border-t border-white/10 p-4 space-y-2 text-xs">
          <a
            href={STOREFRONT_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-cream hover:bg-white/15"
          >
            <span>Open Storefront</span>
            <ExternalLink className="h-3.5 w-3.5 text-turmeric" />
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-cream/70 hover:bg-white/10 hover:text-cream cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Lock Admin Session
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 space-y-6 overflow-x-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-tamarind sm:text-3xl">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-xs text-tamarind/65">
              Live Data Source:{' '}
              <strong className="uppercase text-cardamom">{data?.source ?? '...'}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`${STOREFRONT_URL}/links`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-tamarind hover:border-turmeric"
            >
              <Instagram className="h-3.5 w-3.5 text-terracotta" />
              Bio Page
            </a>
            <button
              type="button"
              onClick={() => loadOverview(adminKey)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {!data ? (
          <div className="grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl bg-sand/60" />
            ))}
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-sand bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-tamarind/60">
                      Paid Revenue
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-tamarind">
                      ₹{data.metrics.total_revenue_inr}
                    </p>
                    <p className="mt-1 text-xs text-cardamom font-medium">
                      {data.metrics.paid_orders} paid online orders
                    </p>
                  </div>

                  <div className="rounded-2xl border border-sand bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-tamarind/60">
                      Total Orders
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-tamarind">
                      {data.metrics.total_orders}
                    </p>
                    <p className="mt-1 text-xs text-tamarind/60">
                      {data.metrics.pending_orders} pending payment
                    </p>
                  </div>

                  <div className="rounded-2xl border border-sand bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-tamarind/60">
                      Tamarind Pack Stock
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-tamarind">
                      {data.metrics.total_stock_units}
                    </p>
                    <p className="mt-1 text-xs text-tamarind/60">Across 250g, 500g &amp; 1kg</p>
                  </div>

                  <div className="rounded-2xl border border-sand bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-tamarind/60">
                      Social &amp; UTM Visits
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-tamarind">
                      {data.metrics.total_utm_visits}
                    </p>
                    <p className="mt-1 text-xs text-terracotta font-medium">
                      Instagram, YouTube, WhatsApp
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-5 rounded-2xl border border-sand bg-white p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-terracotta" />
                      <h2 className="font-display text-lg font-bold text-tamarind">
                        Channel Attribution
                      </h2>
                    </div>
                    <div className="space-y-2.5 text-sm">
                      {Object.keys(data.channel_visits).length === 0 ? (
                        <p className="text-xs text-tamarind/60">No UTM events recorded yet.</p>
                      ) : (
                        Object.entries(data.channel_visits).map(([channel, visits]) => (
                          <div
                            key={channel}
                            className="flex items-center justify-between rounded-xl bg-cream px-3.5 py-2.5"
                          >
                            <span className="font-bold uppercase text-xs text-tamarind">
                              {channel}
                            </span>
                            <div className="text-right text-xs">
                              <span className="font-semibold text-tamarind">{visits} visits</span>
                              <span className="mx-1.5 text-tamarind/35">•</span>
                              <span className="font-bold text-cardamom">
                                ₹{data.channel_revenue[channel] ?? 0}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7 rounded-2xl border border-sand bg-white p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <PackageCheck className="h-4 w-4 text-cardamom" />
                        <h2 className="font-display text-lg font-bold text-tamarind">
                          Recent Orders
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('orders')}
                        className="text-xs font-semibold text-terracotta hover:underline cursor-pointer"
                      >
                        Manage All Orders →
                      </button>
                    </div>
                    <div className="divide-y divide-sand text-xs">
                      {data.orders.slice(0, 5).map((o) => (
                        <div key={o.order_number} className="py-3 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-tamarind">
                              {o.order_number} • {o.customer_name}
                            </p>
                            <p className="text-tamarind/60">
                              {o.shipping_address?.city || 'India'} •{' '}
                              {o.order_items?.map((i) => `${i.quantity}x ${i.variant_label}`).join(', ')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-tamarind">₹{o.total_inr}</p>
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${getOrderStatusBadgeClass(
                                o.order_status,
                              )}`}
                            >
                              {o.order_status}
                            </span>
                          </div>
                        </div>
                      ))}
                      {data.orders.length === 0 && (
                        <p className="py-4 text-tamarind/60">No orders in database yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'orders' && (
              <div className="rounded-2xl border border-sand bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tamarind/40" />
                    <input
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order #, customer, phone..."
                      className="w-full rounded-xl border border-sand bg-cream py-2 pl-9 pr-3 text-xs focus:border-turmeric focus:outline-none"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-sand bg-cream px-3 py-2 text-xs font-semibold text-tamarind"
                  >
                    <option value="all">All Statuses</option>
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-sand text-[11px] uppercase tracking-wider text-tamarind/60">
                        <th className="py-3 pr-4">Order</th>
                        <th className="py-3 pr-4">Customer &amp; City</th>
                        <th className="py-3 pr-4">Packs Ordered</th>
                        <th className="py-3 pr-4">Total &amp; Pay</th>
                        <th className="py-3 pr-4">Channel</th>
                        <th className="py-3 pr-4">Order Status</th>
                        <th className="py-3">Owner Notify (Free)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand">
                      {filteredOrders.map((o) => (
                        <tr key={o.order_number} className="hover:bg-cream/50">
                          <td className="py-3.5 pr-4 font-bold text-tamarind">
                            <p>{o.order_number}</p>
                            <p className="text-[11px] font-normal text-tamarind/55">
                              {new Date(o.created_at).toLocaleDateString()}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-tamarind">{o.customer_name}</p>
                            <p className="text-tamarind/65">{o.customer_phone}</p>
                            {o.shipping_address?.alternate_phone && (
                              <p className="text-[11px] text-terracotta font-medium">
                                Alt: {o.shipping_address.alternate_phone}
                              </p>
                            )}
                            <p className="text-[11px] text-tamarind/55">
                              {o.shipping_address?.line2 ? `${o.shipping_address.line2}, ` : ''}
                              {o.shipping_address?.city}, {o.shipping_address?.state}{' '}
                              {o.shipping_address?.postal_code}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            {o.order_items?.map((item) => (
                              <span
                                key={item.id}
                                className="mr-1.5 mb-1 inline-block rounded-md bg-sand px-2 py-0.5 font-semibold text-tamarind"
                              >
                                {item.quantity}× {item.variant_label}
                              </span>
                            ))}
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-tamarind">₹{o.total_inr}</p>
                            <p
                              className={`text-[11px] uppercase font-semibold ${
                                o.payment_status === 'refunded'
                                  ? 'text-terracotta'
                                  : o.payment_status === 'paid'
                                    ? 'text-cardamom'
                                    : 'text-amber-700'
                              }`}
                            >
                              {o.payment_provider} • {o.payment_status}
                            </p>
                            {o.shipping_address?._refund?.refund_id && (
                              <p className="mt-1 rounded bg-terracotta/10 px-1.5 py-0.5 text-[10px] font-semibold text-terracotta">
                                Refunded ₹{o.shipping_address._refund.amount_inr} (
                                {o.shipping_address._refund.refund_id})
                              </p>
                            )}
                            {o.shipping_address?._cancel_request?.status === 'pending' &&
                              o.order_status !== 'cancelled' && (
                                <p className="mt-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  Cancel Req: {o.shipping_address._cancel_request.reason}
                                </p>
                              )}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="rounded-full bg-turmeric/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-tamarind">
                              {o.utm_source || 'direct'}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 space-y-1.5 min-w-[230px]">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${getOrderStatusBadgeClass(
                                  o.order_status,
                                )}`}
                              >
                                {o.order_status}
                              </span>
                              {orderSaveState[o.order_number]?.status === 'saving' && (
                                <span className="text-[10px] font-semibold text-tamarind/60">
                                  Saving...
                                </span>
                              )}
                              {orderSaveState[o.order_number]?.status === 'saved' && (
                                <span className="text-[10px] font-bold text-cardamom">
                                  ✓ {orderSaveState[o.order_number]?.message}
                                </span>
                              )}
                            </div>
                            <select
                              value={orderStatusDrafts[o.order_number] ?? o.order_status}
                              onChange={(e) =>
                                handleOrderStatusChange(o.order_number, e.target.value)
                              }
                              className="w-full rounded-lg border border-sand bg-white px-2.5 py-1.5 text-xs font-semibold text-tamarind"
                            >
                              {ORDER_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st.toUpperCase()}
                                </option>
                              ))}
                            </select>
                            {orderSaveState[o.order_number]?.status === 'error' && (
                              <p className="text-[10px] font-semibold text-terracotta">
                                {orderSaveState[o.order_number]?.message}
                              </p>
                            )}
                            <div className="flex gap-1">
                              <input
                                value={trackingDrafts[o.order_number]?.courier ?? ''}
                                onChange={(e) =>
                                  setTrackingDrafts((prev) => ({
                                    ...prev,
                                    [o.order_number]: {
                                      courier: e.target.value,
                                      tracking_number: prev[o.order_number]?.tracking_number ?? '',
                                    },
                                  }))
                                }
                                placeholder="Courier (DTDC/Post)"
                                className="w-24 rounded border border-sand bg-cream px-1.5 py-1 text-[11px]"
                              />
                              <input
                                value={trackingDrafts[o.order_number]?.tracking_number ?? ''}
                                onChange={(e) =>
                                  setTrackingDrafts((prev) => ({
                                    ...prev,
                                    [o.order_number]: {
                                      courier: prev[o.order_number]?.courier ?? '',
                                      tracking_number: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Tracking ID"
                                className="w-24 rounded border border-sand bg-cream px-1.5 py-1 text-[11px]"
                              />
                              <button
                                type="button"
                                disabled={orderSaveState[o.order_number]?.status === 'saving'}
                                onClick={() =>
                                  handleOrderStatusChange(
                                    o.order_number,
                                    orderStatusDrafts[o.order_number] ?? o.order_status,
                                  )
                                }
                                title="Save order status, courier & tracking ID"
                                className="rounded bg-tamarind px-2 py-1 text-[10px] font-bold text-cream hover:bg-terracotta cursor-pointer disabled:opacity-50"
                              >
                                Save
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5">
                            {(() => {
                              const tracking = trackingDrafts[o.order_number];
                              const trackUrl = `${STOREFRONT_URL}/track-order?order=${encodeURIComponent(o.order_number)}`;
                              const trackingSnippet = tracking?.tracking_number
                                ? ` Courier: ${tracking.courier || 'Courier'} (${tracking.tracking_number}).`
                                : '';
                              const msg = `Hi ${o.customer_name}! Update on your ${BRAND_NAME} order ${o.order_number} (₹${o.total_inr}): Status is now "${o.order_status.toUpperCase()}".${trackingSnippet} Track live: ${trackUrl}`;
                              const smsMsg = `${BRAND_NAME}: Order ${o.order_number} (Rs.${o.total_inr}) is now ${o.order_status.toUpperCase()}.${trackingSnippet} Track: ${trackUrl}`;
                              const notif = o.shipping_address?._notifications;

                              return (
                                <div className="flex flex-col items-start gap-1.5 min-w-[130px]">
                                  <div className="flex flex-wrap gap-1">
                                    <a
                                      href={buildWhatsAppUrl(o.customer_phone, msg)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 rounded-full bg-[#1E8E5A]/15 px-2.5 py-1 text-[10px] font-bold text-[#1E8E5A] hover:bg-[#1E8E5A]/25"
                                    >
                                      <MessageCircle className="h-3 w-3" />
                                      WhatsApp
                                    </a>
                                    <a
                                      href={buildSmsUrl(o.customer_phone, smsMsg)}
                                      className="inline-flex items-center gap-1 rounded-full bg-tamarind/10 px-2.5 py-1 text-[10px] font-bold text-tamarind hover:bg-tamarind/20"
                                    >
                                      SMS
                                    </a>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    <button
                                      type="button"
                                      onClick={() => copyValue(`msg_${o.order_number}`, msg)}
                                      className="inline-flex items-center gap-1 rounded-full border border-sand bg-cream px-2 py-0.5 text-[10px] font-semibold text-tamarind hover:border-turmeric cursor-pointer"
                                    >
                                      {copiedKey === `msg_${o.order_number}` ? 'Copied ✓' : 'Copy Msg'}
                                    </button>
                                    {o.payment_status === 'paid' && (
                                      <button
                                        type="button"
                                        onClick={() => handleResendEmail(o.order_number)}
                                        className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                                      >
                                        Resend Mail
                                      </button>
                                    )}
                                  </div>
                                  {notif && (
                                    <span
                                      className={`text-[10px] font-semibold ${
                                        notif.email_customer ? 'text-cardamom' : 'text-terracotta'
                                      }`}
                                    >
                                      {notif.email_customer ? 'Mail ✓ Sent' : 'Mail ✗ Failed'}
                                    </span>
                                  )}
                                  {(() => {
                                    const sr = o.shipping_address?._shiprocket;
                                    if (sr?.sr_order_id) {
                                      return (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800 whitespace-nowrap">
                                          <Truck className="h-3 w-3" />
                                          SR #{sr.sr_order_id}
                                          {sr.status ? ` • ${sr.status}` : ''}
                                        </span>
                                      );
                                    }
                                    if (o.payment_status === 'paid' && o.order_status !== 'cancelled') {
                                      return (
                                        <button
                                          type="button"
                                          disabled={orderSaveState[o.order_number]?.status === 'saving'}
                                          onClick={() => handlePushShiprocket(o.order_number)}
                                          title={sr?.error ? `Last error: ${sr.error}` : 'Push order to Shiprocket'}
                                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                        >
                                          <Truck className="h-3 w-3" />
                                          {sr?.error ? 'Retry Shiprocket' : 'Push to Shiprocket'}
                                        </button>
                                      );
                                    }
                                    return null;
                                  })()}
                                  {o.payment_status === 'paid' &&
                                    !o.shipping_address?._refund?.refund_id && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenRefundModal(o)}
                                        className="inline-flex items-center gap-1 rounded-full border border-terracotta/35 bg-terracotta/10 px-2.5 py-1 text-[10px] font-bold text-terracotta hover:bg-terracotta/20 cursor-pointer whitespace-nowrap"
                                      >
                                        Refund &amp; Cancel
                                      </button>
                                    )}
                                </div>
                              );
                            })()}
                          </td>
                        </tr>
                      ))}
                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-tamarind/60">
                            No matching orders found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'inventory' && (
              <div className="space-y-8">
                {(data.products && data.products.length > 0 ? data.products : [data.product]).map(
                  (prod) => (
                    <div key={prod.slug} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-display text-xl font-bold text-tamarind">
                            {prod.name}
                          </h2>
                          <p className="text-xs text-tamarind/60">
                            Slug: <span className="font-mono">{prod.slug}</span> • 250g, 500g &amp;
                            1kg packs
                          </p>
                        </div>
                        <span className="rounded-full bg-tamarind/10 px-3 py-1 text-[11px] font-bold uppercase text-tamarind">
                          {prod.variants.length} Packs
                        </span>
                      </div>
                      <div className="grid gap-5 md:grid-cols-3">
                        {prod.variants.map((v) => {
                          const draft = variantDrafts[v.sku] ?? {
                            price_inr: String(v.price_inr),
                            compare_at_price_inr: v.compare_at_price_inr
                              ? String(v.compare_at_price_inr)
                              : '',
                            stock_qty: String(v.stock_qty),
                          };
                          const saveInfo = variantSaveState[v.sku];
                          const clearSavedStatus = () =>
                            setVariantSaveState((prev) => {
                              if (!prev[v.sku]) return prev;
                              const next = { ...prev };
                              delete next[v.sku];
                              return next;
                            });

                          return (
                            <div
                              key={v.sku}
                              className={`rounded-2xl border bg-white p-6 space-y-4 shadow-xs transition ${
                                saveInfo?.status === 'saved'
                                  ? 'border-cardamom/50 ring-2 ring-cardamom/15'
                                  : saveInfo?.status === 'error'
                                    ? 'border-terracotta/50'
                                    : 'border-sand'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="rounded-full bg-tamarind px-3 py-1 text-xs font-bold text-turmeric">
                                    {v.label} Pack
                                  </span>
                                  <p className="mt-1.5 text-xs font-mono text-tamarind/60">
                                    SKU: {v.sku}
                                  </p>
                                </div>
                                {saveInfo?.status === 'saved' ? (
                                  <span className="rounded-full bg-cardamom/15 px-2.5 py-1 text-[10px] font-bold uppercase text-cardamom">
                                    ✓ {saveInfo.message}
                                  </span>
                                ) : (
                                  v.is_default && (
                                    <span className="rounded-md bg-cardamom/15 px-2 py-0.5 text-[10px] font-bold uppercase text-cardamom">
                                      Default
                                    </span>
                                  )
                                )}
                              </div>

                              <div className="space-y-3 text-xs">
                                <div>
                                  <label className="mb-1 block font-semibold text-tamarind">
                                    Selling Price (₹ INR)
                                  </label>
                                  <input
                                    type="number"
                                    value={draft.price_inr}
                                    onChange={(e) => {
                                      clearSavedStatus();
                                      setVariantDrafts((prev) => ({
                                        ...prev,
                                        [v.sku]: { ...draft, price_inr: e.target.value },
                                      }));
                                    }}
                                    className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm font-bold text-tamarind"
                                  />
                                </div>
                                <div>
                                  <label className="mb-1 block font-semibold text-tamarind">
                                    MRP / Compare-At Price (₹ INR)
                                  </label>
                                  <input
                                    type="number"
                                    value={draft.compare_at_price_inr}
                                    onChange={(e) => {
                                      clearSavedStatus();
                                      setVariantDrafts((prev) => ({
                                        ...prev,
                                        [v.sku]: { ...draft, compare_at_price_inr: e.target.value },
                                      }));
                                    }}
                                    className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm text-tamarind"
                                  />
                                </div>
                                <div>
                                  <label className="mb-1 block font-semibold text-tamarind">
                                    Available Stock (Packs)
                                  </label>
                                  <input
                                    type="number"
                                    value={draft.stock_qty}
                                    onChange={(e) => {
                                      clearSavedStatus();
                                      setVariantDrafts((prev) => ({
                                        ...prev,
                                        [v.sku]: { ...draft, stock_qty: e.target.value },
                                      }));
                                    }}
                                    className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm font-bold text-tamarind"
                                  />
                                </div>
                              </div>

                              {saveInfo?.status === 'saved' && (
                                <div className="rounded-xl border border-cardamom/30 bg-cardamom/10 px-3 py-2 text-xs font-semibold text-cardamom">
                                  ✓ {v.label} pack saved in database (₹{draft.price_inr} • Stock:{' '}
                                  {draft.stock_qty})
                                </div>
                              )}

                              {saveInfo?.status === 'error' && (
                                <div className="rounded-xl border border-terracotta/35 bg-terracotta/10 px-3 py-2 text-xs font-semibold text-terracotta">
                                  {saveInfo.message}
                                </div>
                              )}

                              <button
                                type="button"
                                disabled={saveInfo?.status === 'saving'}
                                onClick={() => handleSaveVariant(v.sku)}
                                className={`flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-cream transition cursor-pointer disabled:opacity-60 ${
                                  saveInfo?.status === 'saved'
                                    ? 'bg-cardamom hover:bg-cardamom/90'
                                    : 'bg-tamarind hover:bg-terracotta'
                                }`}
                              >
                                <Save className="h-3.5 w-3.5" />
                                {saveInfo?.status === 'saving'
                                  ? `Saving ${v.label}...`
                                  : saveInfo?.status === 'saved'
                                    ? `Saved ${v.label} ✓`
                                    : `Save ${v.label} to Supabase`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}

            {tab === 'traffic' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6 rounded-2xl border border-sand bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-tamarind">
                    Instagram Bio Links (/links)
                  </h2>
                  <div className="space-y-2.5">
                    {data.social_links.map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-cream/60 p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-tamarind truncate">{link.title}</p>
                          <p className="text-tamarind/60 truncate">{link.target_url}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleSocialLink(link.id, !link.is_active)}
                          className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                            link.is_active
                              ? 'bg-cardamom text-white'
                              : 'bg-sand text-tamarind/60'
                          }`}
                        >
                          {link.is_active ? 'Active' : 'Hidden'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-2xl border border-sand bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-tamarind">
                    Campaign UTM Link Builder
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div>
                      <label className="mb-1 block font-semibold">Platform</label>
                      <select
                        value={utmSource}
                        onChange={(e) => setUtmSource(e.target.value)}
                        className="w-full rounded-xl border border-sand bg-cream px-3 py-2"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="youtube">YouTube</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="facebook">Facebook</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">Medium</label>
                      <select
                        value={utmMedium}
                        onChange={(e) => setUtmMedium(e.target.value)}
                        className="w-full rounded-xl border border-sand bg-cream px-3 py-2"
                      >
                        <option value="reels">Reels</option>
                        <option value="bio_link">Bio Link</option>
                        <option value="story">Story</option>
                        <option value="broadcast">WhatsApp Broadcast</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">Campaign</label>
                      <input
                        value={utmCampaign}
                        onChange={(e) => setUtmCampaign(e.target.value)}
                        className="w-full rounded-xl border border-sand bg-cream px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">Landing Page</label>
                      <select
                        value={utmPath}
                        onChange={(e) => setUtmPath(e.target.value)}
                        className="w-full rounded-xl border border-sand bg-cream px-3 py-2"
                      >
                        <option value="/links">/links (Bio Page)</option>
                        <option value="/?order=TAM-500G">Express Order 500g (Direct Form)</option>
                        <option value="/?order=TAM-250G">Express Order 250g (Direct Form)</option>
                        <option value="/?order=TAM-1KG">Express Order 1kg (Direct Form)</option>
                        <option value="/">/ (Storefront)</option>
                        <option value="/product/organic-seedless-tamarind?variant=TAM-250G">
                          Tamarind 250g
                        </option>
                        <option value="/product/organic-seedless-tamarind?variant=TAM-500G">
                          Tamarind 500g
                        </option>
                        <option value="/product/organic-seedless-tamarind?variant=TAM-1KG">
                          Tamarind 1kg
                        </option>
                      </select>
                    </div>
                  </div>
                  <div className="rounded-xl bg-cream p-3 text-xs break-all border border-sand">
                    {generatedUtmUrl}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyValue('admin_utm', generatedUtmUrl)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer"
                  >
                    {copiedKey === 'admin_utm' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'admin_utm' ? 'Copied!' : 'Copy Campaign URL'}
                  </button>
                </div>

                <div className="lg:col-span-12 rounded-2xl border border-sand bg-white p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold text-tamarind">
                    Recent UTM Visits (Supabase)
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-sand text-[11px] uppercase text-tamarind/60">
                          <th className="py-2 pr-4">Source</th>
                          <th className="py-2 pr-4">Medium</th>
                          <th className="py-2 pr-4">Campaign</th>
                          <th className="py-2 pr-4">Landing Path</th>
                          <th className="py-2">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand">
                        {data.utm_events.map((ev) => (
                          <tr key={ev.id}>
                            <td className="py-2 pr-4 font-bold uppercase text-terracotta">
                              {ev.utm_source || 'direct'}
                            </td>
                            <td className="py-2 pr-4">{ev.utm_medium || '-'}</td>
                            <td className="py-2 pr-4">{ev.utm_campaign || '-'}</td>
                            <td className="py-2 pr-4 font-mono">{ev.landing_path}</td>
                            <td className="py-2 text-tamarind/55">
                              {new Date(ev.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'integrations' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-sand bg-white p-5 space-y-1.5">
                    <Database className="h-5 w-5 text-cardamom" />
                    <p className="font-display text-lg font-bold text-tamarind">Supabase PostgreSQL</p>
                    <p className="text-xs text-cardamom font-semibold">
                      {data.integrations.supabase_connected ? 'Connected & Live' : 'Fallback Mode'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-sand bg-white p-5 space-y-1.5">
                    <ShieldCheck className="h-5 w-5 text-terracotta" />
                    <p className="font-display text-lg font-bold text-tamarind">Online Payments</p>
                    <p className="text-xs text-tamarind/70">
                      COD: Disabled • Razorpay ({data.integrations.razorpay_configured ? 'Live' : 'Sandbox'}) •
                      Stripe ({data.integrations.stripe_configured ? 'Live' : 'Sandbox'})
                    </p>
                  </div>
                  <div className="rounded-2xl border border-sand bg-white p-5 space-y-1.5">
                    <Instagram className="h-5 w-5 text-terracotta" />
                    <p className="font-display text-lg font-bold text-tamarind">Meta &amp; WhatsApp</p>
                    <p className="text-xs text-tamarind/70">
                      @{data.integrations.instagram_handle} • Pixel{' '}
                      {data.integrations.meta_pixel_configured ? 'Active' : 'Ready'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-sand bg-white p-5 space-y-1.5">
                    <Truck className="h-5 w-5 text-indigo-700" />
                    <p className="font-display text-lg font-bold text-tamarind">Shiprocket Courier</p>
                    <p
                      className={`text-xs font-semibold ${
                        data.integrations.shiprocket_configured ? 'text-cardamom' : 'text-terracotta'
                      }`}
                    >
                      {data.integrations.shiprocket_configured
                        ? `Connected • Pickup: ${data.integrations.shiprocket_pickup_location || 'Primary'}`
                        : 'Pending Render Env Keys'}
                    </p>
                    <p className="text-[11px] text-tamarind/60">
                      Webhook:{' '}
                      {data.integrations.shiprocket_webhook_configured ? 'Protected ✓' : 'Add secret'}
                    </p>
                  </div>
                </div>

                {data.integrations.shiprocket_webhook_url && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-display text-base font-bold text-tamarind">
                        Shiprocket Tracking Webhook URL
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          copyValue('sr_webhook', data.integrations.shiprocket_webhook_url || '')
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer"
                      >
                        {copiedKey === 'sr_webhook' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === 'sr_webhook' ? 'Copied' : 'Copy Webhook URL'}
                      </button>
                    </div>
                    <code className="block break-all rounded-lg bg-white p-2.5 text-xs border border-indigo-100">
                      {data.integrations.shiprocket_webhook_url}
                    </code>
                    <p className="text-[11px] text-tamarind/70">
                      Shiprocket Panel → Settings → API → Webhooks → paste URL above and set header token
                      value matching <code>SHIPROCKET_WEBHOOK_SECRET</code> on Render.
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-sand bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-tamarind">
                    Live Commerce Feeds (250g, 500g, 1kg)
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {[
                      {
                        key: 'csv',
                        title: 'Instagram / Meta Catalog Feed (CSV)',
                        url: data.integrations.feeds.meta_catalog_csv,
                      },
                      {
                        key: 'xml',
                        title: 'Google Merchant Center Feed (XML)',
                        url: data.integrations.feeds.google_merchant_xml,
                      },
                    ].map((f) => (
                      <div key={f.key} className="rounded-2xl border border-sand bg-cream/60 p-4 space-y-2.5">
                        <p className="text-xs font-bold uppercase text-tamarind">{f.title}</p>
                        <code className="block break-all rounded-lg bg-white p-2.5 text-xs border border-sand">
                          {f.url}
                        </code>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => copyValue(f.key, f.url)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer"
                          >
                            {copiedKey === f.key ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedKey === f.key ? 'Copied' : 'Copy Feed URL'}
                          </button>
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-tamarind"
                          >
                            Open <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-tamarind/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmRefund}
            className="w-full max-w-md rounded-3xl border border-sand bg-white p-6 shadow-2xl space-y-4"
          >
            <div>
              <span className="inline-block rounded-full bg-terracotta/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-terracotta">
                Razorpay Refund
              </span>
              <h2 className="mt-2 font-display text-xl font-bold text-tamarind">
                Refund &amp; Cancel {refundTarget.order_number}
              </h2>
              <p className="mt-1 text-xs text-tamarind/70">
                {refundTarget.customer_name} • {refundTarget.customer_phone} • Paid ₹
                {refundTarget.total_inr}
                {refundTarget.payment_id ? ` (${refundTarget.payment_id})` : ''}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 leading-relaxed">
              Confirm pannadhum <strong>Razorpay Refund API</strong> call aagi amount customer-oda
              original <strong>UPI / Card / Bank Account</strong> ku <strong>5–7 business days</strong>{' '}
              la poidum + confirmation Gmail pogum.
            </div>

            {refundError && (
              <div className="rounded-xl border border-terracotta/40 bg-terracotta/10 px-3 py-2 text-xs font-semibold text-terracotta">
                {refundError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-tamarind">
                  Refund Amount (₹ INR — Max ₹{refundTarget.total_inr})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={refundTarget.total_inr}
                  required
                  value={refundAmountInput}
                  onChange={(e) => setRefundAmountInput(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm font-bold text-tamarind"
                />
                <p className="mt-1 text-[11px] text-tamarind/60">
                  Full refund = order cancels automatically. Partial refund = order stays active with
                  refund recorded.
                </p>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-tamarind">Reason</label>
                <input
                  value={refundReasonInput}
                  onChange={(e) => setRefundReasonInput(e.target.value)}
                  maxLength={300}
                  className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-xs text-tamarind"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={refundSubmitting}
                onClick={() => setRefundTarget(null)}
                className="rounded-full border border-sand bg-cream px-4 py-2 text-xs font-semibold text-tamarind hover:bg-sand/60 cursor-pointer disabled:opacity-50"
              >
                Keep Order
              </button>
              <button
                type="submit"
                disabled={refundSubmitting}
                className="rounded-full bg-terracotta px-5 py-2 text-xs font-bold text-cream shadow hover:bg-tamarind cursor-pointer disabled:opacity-60"
              >
                {refundSubmitting
                  ? 'Processing Razorpay Refund...'
                  : `Confirm Refund ₹${refundAmountInput || refundTarget.total_inr}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
