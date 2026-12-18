import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import ProductPage from './pages/ProductPage';
import Shop from './pages/Shop';
import { CartProvider } from './store/CartProvider';

// Admin screens (and the chart library) load only when someone visits /admin.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <p className="font-serif text-8xl font-[400] tracking-[-0.03em]">404</p>
      <p className="mt-4 text-umber">That page cracked in the kiln.</p>
      <Link to="/" className="mt-8 inline-flex h-11 items-center rounded-full bg-ink px-6 text-paper transition hover:bg-cobalt">
        Back to the shop
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      {/* HashRouter keeps deep links working on static hosts like GitHub Pages. */}
      <HashRouter>
        <ScrollToTop />
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Shop />} />
              <Route path="product/:slug" element={<ProductPage />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="order/:number" element={<OrderConfirmation />} />
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="orders" element={<AdminOrders />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </HashRouter>
    </CartProvider>
  );
}
