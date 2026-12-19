import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';

interface RoutePlaceholderProps {
  screenCode: string;
  title: string;
  description: string;
}

function RoutePlaceholder({ screenCode, title, description }: RoutePlaceholderProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-lg border border-[#111111]/[0.1] bg-[#FFFFFF] p-8 sm:p-10">
        <p className="font-tabular text-[11px] tracking-[0.12em] text-[#D9381E] uppercase">
          {screenCode}
        </p>
        <h1 className="mt-2 font-serif text-[36px] leading-tight tracking-[-0.02em] text-[#111111] sm:text-[44px]">
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#5C5A55]">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5 text-[13px]">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#111111]/[0.14] px-3.5 font-medium text-[#111111] transition-colors duration-150 hover:bg-[#EFECE4]"
          >
            Catalog (/)
          </Link>
          <Link
            to="/bag"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#111111]/[0.14] px-3.5 font-medium text-[#111111] transition-colors duration-150 hover:bg-[#EFECE4]"
          >
            Bag (/bag)
          </Link>
          <Link
            to="/coupons"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#111111]/[0.14] px-3.5 font-medium text-[#111111] transition-colors duration-150 hover:bg-[#EFECE4]"
          >
            Coupons (/coupons)
          </Link>
          <Link
            to="/checkout"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#111111]/[0.14] px-3.5 font-medium text-[#111111] transition-colors duration-150 hover:bg-[#EFECE4]"
          >
            Checkout (/checkout)
          </Link>
          <Link
            to="/success"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#111111]/[0.14] px-3.5 font-medium text-[#111111] transition-colors duration-150 hover:bg-[#EFECE4]"
          >
            Success (/success)
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route
              path="/"
              element={
                <RoutePlaceholder
                  screenCode="SCREEN 01 · /"
                  title="Analog Catalog"
                  description="Product listing grid, filters, search, and variant sheet will mount here."
                />
              }
            />
            <Route
              path="/bag"
              element={
                <RoutePlaceholder
                  screenCode="SCREEN 02 · /bag"
                  title="Shopping Bag"
                  description="Bag items, inline variant switcher, free-delivery bar, and price breakdown will mount here."
                />
              }
            />
            <Route
              path="/coupons"
              element={
                <RoutePlaceholder
                  screenCode="SCREEN 03 · /coupons"
                  title="Coupons & Offers"
                  description="Available/unavailable coupon split, best-offer badge, and manual code entry will mount here."
                />
              }
            />
            <Route
              path="/checkout"
              element={
                <RoutePlaceholder
                  screenCode="SCREEN 04 · /checkout"
                  title="Calm Checkout"
                  description="Delivery address selection, UPI/Card/Net Banking/COD payment methods, and sticky order summary will mount here."
                />
              }
            />
            <Route
              path="/success"
              element={
                <RoutePlaceholder
                  screenCode="SCREEN 05 · /success"
                  title="Order Confirmed"
                  description="Dispatch receipt, animated checkmark, and order snapshot confirmation will mount here."
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
