import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { CartProvider } from './context/CartContext';
import { captureUtmFromUrl, initPixels } from './lib/analytics';
import { BioLinksPage } from './pages/BioLinksPage';
import { HomePage } from './pages/HomePage';
import { PolicyPage } from './pages/PolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

function AnalyticsListener() {
  const location = useLocation();

  useEffect(() => {
    initPixels();
  }, []);

  useEffect(() => {
    captureUtmFromUrl(location.pathname, location.search);
  }, [location.pathname, location.search]);

  return null;
}

function AppShell() {
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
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
      <CartDrawer onProceedCheckout={() => setIsCheckoutOpen(true)} />
      <CheckoutModal isOpen={isCheckoutOpen} onClose={() => setIsCheckoutOpen(false)} />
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
