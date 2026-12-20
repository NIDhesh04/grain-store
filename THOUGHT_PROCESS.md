# Thought Process — GRAIN Storefront

## 1. Design Direction & Flow

I picked an analog film store (**GRAIN**) because real prices in India naturally span **₹449 to ₹8,499** (archival sleeves and 35mm rolls up to film cameras and developing kits). That lets every cart rule—the ₹999 free-delivery bar, coupon minimums from ₹699 to ₹4,500, and the `< ₹5,000` COD cap—trigger naturally during normal browsing instead of needing artificial test prices.

I also shifted the visual feel deliberately across the funnel so Checkout stays calm and readable:
- **Screens 01–03 (Listing, Bag, Coupons):** Warm paper background (`#F7F5F0`), serif headings (`Instrument Serif`), crisp 1px borders, monospace prices (`JetBrains Mono` with tabular figures), and vermilion (`#D9381E`) saved strictly for primary actions and discount highlights.
- **Screen 04 (Checkout):** Drops the editorial flair for a quiet off-white canvas (`#FAFAFA`), simple neutral text, green verified cues (`#15803D`), red inline errors (`#B91C1C`), and a sticky Order Summary (collapsible on mobile) so nothing distracts from form accuracy.
- **Screen 05 (Confirmation):** Closes with an animated checkmark and a print-ready receipt (`@media print` hides the nav and buttons).

---

## 2. Keeping the Math & Logic Clean

I kept all pricing, coupon, sorting, and payment validation logic outside React inside `src/domain/` (`currency.ts`, `pricing.ts`, `coupons.ts`, `catalog.ts`, `validation.ts`). Having zero React imports there made it easy to write 46 Vitest unit tests covering boundary cases like ₹999 vs ₹1,000 delivery, capped percentage coupons, Luhn checks, and card expiry dates.

All amounts use **whole integer INR** (`Math.floor` on percentage discounts) so there are never floating-point mismatches between Bag, Coupons, Checkout, and the final receipt.

One rule I was careful about: **free delivery above ₹999 (`sellingSubtotal > 999`) is checked before the coupon discount**. If a user has ₹1,000 in their bag and applies `FIRST100` (bringing payable down to ₹900), suddenly slapping on a ₹49 delivery fee feels unfair. Evaluating delivery on `sellingSubtotal` avoids that trap.

---

## 3. Edge Cases I Handled

- **Merging Duplicate Variants:** Switching an item's variant inline in `/bag` checks if `${productId}::${newVariantId}` is already in the cart. If so, quantities merge (capped at `10`), the old row is removed cleanly with no duplicate React keys, and a toast confirms it; otherwise it updates in place without jumping list order.
- **Auto-Removing Invalid Coupons:** Every bag change (`updateQuantity`, `removeFromBag`, `moveToWishlist`, `changeVariant`) re-checks the applied coupon against the new `sellingSubtotal`. If it falls below `minOrder`, the coupon detaches automatically and an inline notice explains why.
- **COD Cap (`< ₹5,000`):** COD locks at ₹5,000+. If a user selects COD, goes back to `/bag` to add items past ₹5,000, and returns to `/checkout`, Checkout automatically clears COD and disables Pay until another method is picked.
- **Double-Tap Lock & `fail@upi` Recovery:** Clicking Pay sets a synchronous `isProcessingRef` lock alongside state during the 1.5s payment delay so rapid clicks can't submit twice. Entering `fail@upi` shows an `aria-live="assertive"` decline banner with Retry and Switch Method actions while preserving the user's input.
- **Reload Persistence & Guard Race:** `lastOrder` persists in `localStorage` (`grain_store_v1`) so refreshing `/success` keeps the receipt intact, while raw card numbers and CVVs never touch storage (only masked strings like `Visa •••• 4242` go into `OrderSnapshot`). I also caught a subtle React Router v7 race where clearing the bag right before navigating to `/success` bounced `/checkout` back to `/bag`; checking emptiness on mount fixed it cleanly.

---

## 4. Trade-offs & Production Next Steps

Since this is a frontend-only build, everything runs in the browser for easy testing. For a real production store, I'd move four things to the backend:
1. **Server-Side Pricing & Stock:** Calculate final totals, reserve inventory, and enforce per-user coupon limits on the server—keeping `src/domain/` for instant client previews.
2. **Hosted Payment Tokenization:** Replace raw card fields with Razorpay Checkout or Stripe Elements so card numbers and CVVs never touch app JavaScript.
3. **Idempotent Orders & Webhooks:** Send an idempotency key per checkout attempt and confirm orders only after receiving a signed payment-gateway webhook instead of a client timer.
4. **Asset & Bundle Optimization:** Add route-level `React.lazy` code-splitting and serve responsive `srcset` product images from a CDN to trim mobile load times.
