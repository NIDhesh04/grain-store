import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { BagPage } from './pages/BagPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CouponsPage } from './pages/CouponsPage';
import { ListingPage } from './pages/ListingPage';
import { SuccessPage } from './pages/SuccessPage';
import { useStore } from './store/useStore';

function CheckoutRouteGuard() {
  const [isEmptyOnEntry] = useState(() => useStore.getState().items.length === 0);
  if (isEmptyOnEntry) {
    return <Navigate to="/bag" replace />;
  }
  return <CheckoutPage />;
}

function SuccessRouteGuard() {
  const lastOrder = useStore((state) => state.lastOrder);
  if (!lastOrder) {
    return <Navigate to="/" replace />;
  }
  return <SuccessPage />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<ListingPage />} />
            <Route path="/bag" element={<BagPage />} />
            <Route path="/coupons" element={<CouponsPage />} />
            <Route path="/checkout" element={<CheckoutRouteGuard />} />
            <Route path="/success" element={<SuccessRouteGuard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
