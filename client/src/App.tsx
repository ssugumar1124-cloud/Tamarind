import { useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { CartProvider, useCart } from './context/CartContext';
import { DEFAULT_TAMARIND_PRODUCT } from './data/defaultCatalog';
import { captureUtmFromUrl, initPixels } from './lib/analytics';
import { api } from './lib/api';
import { BioLinksPage } from './pages/BioLinksPage';
import { HomePage } from './pages/HomePage';
import { PolicyPage } from './pages/PolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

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
    if (!orderSku || !['TAM-250G', 'TAM-500G', 'TAM-1KG'].includes(orderSku)) return;
    if (handledOrderParamRef.current === orderSku) return;

    handledOrderParamRef.current = orderSku;
    params.delete('order');
    const cleanSearch = params.toString();
    navigate(`${location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`, { replace: true });

    api
      .getProducts()
      .then((res) => {
        const prod = res.products[0] ?? DEFAULT_TAMARIND_PRODUCT;
        const variant = prod.variants?.find((v) => v.sku.toUpperCase() === orderSku);
        expressOrder(prod, variant, 1);
      })
      .catch(() => {
        const variant = DEFAULT_TAMARIND_PRODUCT.variants.find(
          (v) => v.sku.toUpperCase() === orderSku,
        );
        expressOrder(DEFAULT_TAMARIND_PRODUCT, variant, 1);
      });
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
