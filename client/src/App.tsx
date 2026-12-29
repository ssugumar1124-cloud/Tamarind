import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { CartProvider, useCart } from './context/CartContext';
import { DEFAULT_PRODUCTS } from './data/defaultCatalog';
import { captureUtmFromUrl, initPixels } from './lib/analytics';
import { api } from './lib/api';
import { HomePage } from './pages/HomePage';

const BioLinksPage = lazy(() =>
  import('./pages/BioLinksPage').then((m) => ({ default: m.BioLinksPage })),
);
const PolicyPage = lazy(() =>
  import('./pages/PolicyPage').then((m) => ({ default: m.PolicyPage })),
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })),
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage })),
);

function AnalyticsListener() {
  const location = useLocation();
  const navigate = useNavigate();
  const { expressOrder } = useCart();
  const handledOrderParamRef = useRef<string | null>(null);

  useEffect(() => {
    initPixels();
  }, []);

  useEffect(() => {
    captureUtmFromUrl(location.pathname, location.search);
  }, [location.pathname, location.search]);

  // Direct Instagram / Reel deep-link: ?order=TAM-500G opens Customer Details checkout immediately
  useEffect(() => {
    if (location.pathname.startsWith('/track-order')) return;

    const params = new URLSearchParams(location.search);
    const orderSku = params.get('order')?.trim().toUpperCase();
    const EXPRESS_SKUS = [
      'TAM-250G',
      'TAM-500G',
      'TAM-1KG',
      'TAM-CLS-250G',
      'TAM-CLS-500G',
      'TAM-CLS-1KG',
    ];
    if (!orderSku || !EXPRESS_SKUS.includes(orderSku)) return;
    if (handledOrderParamRef.current === orderSku) return;

    handledOrderParamRef.current = orderSku;
    params.delete('order');
    const cleanSearch = params.toString();
    navigate(`${location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`, { replace: true });

    const openForSku = (catalog: typeof DEFAULT_PRODUCTS) => {
      const matchedProduct =
        catalog.find((p) => p.variants?.some((v) => v.sku.toUpperCase() === orderSku)) ??
        catalog[0];
      const matchedVariant = matchedProduct?.variants?.find(
        (v) => v.sku.toUpperCase() === orderSku,
      );
      if (matchedProduct) expressOrder(matchedProduct, matchedVariant, 1);
    };

    api
      .getProducts()
      .then((res) => openForSku(res.products.length > 0 ? res.products : DEFAULT_PRODUCTS))
      .catch(() => openForSku(DEFAULT_PRODUCTS));
  }, [location.pathname, location.search, navigate, expressOrder]);

  return null;
}

function AppShell() {
  const { isCheckoutOpen, openCheckout, closeCheckout } = useCart();
  const location = useLocation();
  const isBioPage = location.pathname === '/links';

  return (
    <>
      <AnalyticsListener />

      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center bg-cream text-sm font-semibold text-tamarind/70">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/links" element={<BioLinksPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
          <Route path="/terms" element={<PolicyPage type="terms" />} />
          <Route path="/shipping-policy" element={<PolicyPage type="shipping" />} />
          <Route path="/refund-policy" element={<PolicyPage type="refund" />} />
          <Route path="/contact" element={<PolicyPage type="contact" />} />
        </Routes>
      </Suspense>

      {!isBioPage && <Footer />}
      <WhatsAppButton />
      <CartDrawer onProceedCheckout={openCheckout} />
      <CheckoutModal isOpen={isCheckoutOpen} onClose={closeCheckout} />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <AppShell />
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
