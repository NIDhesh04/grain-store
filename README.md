# GRAIN — Analog Film & Camera Store

A minimalist editorial e-commerce storefront for 35mm/120 analog film stocks, compact film cameras, straps, and darkroom essentials—built end-to-end across product listing, shopping bag, coupon evaluation, calm checkout, and printable order confirmation.

- **Live Demo:** [https://grain-store-bice.vercel.app/](https://grain-store-bice.vercel.app/)
- **90s Walkthrough Video:** [Watch on Google Drive](https://drive.google.com/file/d/1sP6bzg_Ae4KCQlmaRDP42GMyVK4RVizV/view?usp=sharing)

---

## Tech Stack & Rationale

| Layer | Choice | Why |
|---|---|---|
| Framework & Types | **React 19 + TypeScript (`~7.0`)** | Strict compile-time contracts (`src/types/store.ts`) catch currency, variant, and order-snapshot mismatches before runtime. |
| Build & Dev | **Vite 8** | Sub-second production builds and instant HMR with zero config bloat. |
| Styling | **Tailwind CSS v4 (`@tailwindcss/vite`) + `clsx` / `tailwind-merge`** | CSS-variable design tokens (`src/index.css`) and responsive `360px`–`1440px` layouts without a heavy UI kit. |
| Routing | **React Router v7 (`react-router-dom`)** | Clean SPA routes (`/`, `/bag`, `/coupons`, `/checkout`, `/success`) with route guards and Vercel SPA rewrites (`vercel.json`). |
| State & Persistence | **Zustand 5 (`persist` middleware)** | Atomic selectors avoid unnecessary re-renders while persisting cart, wishlist, coupon, addresses, payment preference, and `lastOrder` under `grain_store_v1`. |
| Motion & Icons | **Framer Motion + Lucide React** | Restrained, `prefers-reduced-motion`-aware transitions and uniform 1.5px stroke iconography. |
| Testing & Linting | **Vitest 5 + Oxlint** | Fast unit tests for pure pricing, coupon, catalog, validation, and store invariants, plus strict React/TS linting. |

---

## Folder Architecture

The codebase enforces a strict one-way dependency flow. Lower layers never import from higher layers, and `src/domain/` contains zero React imports:

```text
src/types  &  src/data   ──▶   src/domain (Pure TypeScript, 0 React imports)
                                      │
                                      ▼
                               src/store (Zustand + localStorage persist)
                                      │
                                      ▼
                       src/components  ──▶  src/pages  ──▶  src/App.tsx
```

```text
grain-store/
├── vercel.json                 # SPA fallback rewrite -> /index.html
├── docs/screenshots/           # Desktop (1440px) & Mobile (360px) captures
├── src/
│   ├── types/store.ts          # Domain, pricing, checkout, and store contracts
│   ├── data/                   # 14 products (₹449–₹8,499), 6 coupons, banks, addresses
│   ├── domain/                 # Pure, unit-tested business logic (0 React imports)
│   │   ├── currency.ts         # en-IN INR formatter (₹1,299 / ₹1,04,999) & discount %
│   │   ├── pricing.ts          # Integer INR totals, delivery threshold, savings
│   │   ├── coupons.ts          # Eligibility split, best-offer ranking, manual validation
│   │   ├── catalog.ts          # Deterministic sort, category/price filter, search
│   │   ├── validation.ts       # UPI regex, fail@upi, Luhn, BIN network, expiry, COD gate
│   │   └── __tests__/          # Vitest suites (42 domain tests)
│   ├── store/
│   │   ├── useStore.ts         # Persisted Zustand store, variant merge, coupon detachment
│   │   └── __tests__/          # Vitest suite (4 store tests)
│   ├── components/
│   │   ├── layout/             # AppShell, Header (live badges), GlobalFooter
│   │   ├── ui/                 # QuantityStepper, PriceBreakdown, ToastHost, SkeletonCard, EmptyState
│   │   ├── listing/            # ProductCard, FilterSortBar, VariantSheet (focus trap)
│   │   ├── bag/                # BagItemRow (inline variant swap), FreeDeliveryBar
│   │   ├── coupons/            # CouponCard (best offer, copy code, expandable terms)
│   │   ├── checkout/           # AddressSection, PaymentTabs, OrderSummaryPanel
│   │   └── success/            # ReceiptCard (printable dispatch slip)
│   └── pages/                  # ListingPage, BagPage, CouponsPage, CheckoutPage, SuccessPage
```

---

## Local Setup & Commands

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Run all 46 Vitest unit tests (domain + store)
npm test

# Type-check with TypeScript (strict)
npx tsc --noEmit

# Lint with Oxlint
npm run lint

# Build production bundle
npm run build
```

### Reviewer QA Shortcuts
- **Free Delivery Boundary:** Kodak Gold 200 (`35mm · 36 Exp`) is priced at **₹999** (`₹49` delivery, `₹1` away); adding any item crosses **₹1,000+** for free shipping.
- **Coupons:** `FIRST100` (flat ₹100, min ₹699), `FILM15` (15% up to ₹300, min ₹1,200), `GRAIN200` (flat ₹200, min ₹1,499), `DARKROOM20` (20% up to ₹750, min ₹3,000), `STUDIO500` (flat ₹500, min ₹4,500), and `SUMMER25` (expired).
- **Payment Hooks:** Enter `fail@upi` on Checkout to test the 1.5s bank-decline recovery banner; use `4242 4242 4242 4242` for a Luhn-valid Visa test card; push payable total to `≥ ₹5,000` to observe COD lock and automatic deselection.

---

## Screen Captures (Desktop 1440px & Mobile 360px)

| Screen | Desktop (1440×900) | Mobile (360×800) |
|---|---|---|
| **01 · Catalog Listing (`/`)** | ![Listing Desktop](docs/screenshots/01-listing-desktop.png) | ![Listing Mobile](docs/screenshots/01-listing-mobile.png) |
| **02 · Shopping Bag (`/bag`)** | ![Bag Desktop](docs/screenshots/02-bag-desktop.png) | ![Bag Mobile](docs/screenshots/02-bag-mobile.png) |
| **03 · Coupons & Offers (`/coupons`)** | ![Coupons Desktop](docs/screenshots/03-coupons-desktop.png) | ![Coupons Mobile](docs/screenshots/03-coupons-mobile.png) |
| **04 · Calm Checkout (`/checkout`)** | ![Checkout Desktop](docs/screenshots/04-checkout-desktop.png) | ![Checkout Mobile](docs/screenshots/04-checkout-mobile.png) |
| **05 · Order Confirmation (`/success`)** | ![Success Desktop](docs/screenshots/05-success-desktop.png) | ![Success Mobile](docs/screenshots/05-success-mobile.png) |
