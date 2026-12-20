import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Tag,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BagItemRow } from '../components/bag/BagItemRow';
import { FreeDeliveryBar } from '../components/bag/FreeDeliveryBar';
import { PriceBreakdown } from '../components/ui/PriceBreakdown';
import { useToast } from '../components/ui/toastContext';
import { COUPONS } from '../data/coupons';
import { PRODUCTS } from '../data/products';
import { evaluateCoupons } from '../domain/coupons';
import { formatInr } from '../domain/currency';
import { calculatePriceBreakdown } from '../domain/pricing';
import { useStore } from '../store/useStore';
import type { CartItem, Product, ProductVariant } from '../types/store';

interface ResolvedBagLine {
  item: CartItem;
  product: Product;
  variant: ProductVariant;
  lineTotal: number;
  lineMrp: number;
}

function EmptyDarkroomBagIcon() {
  return (
    <svg
      width="76"
      height="68"
      viewBox="0 0 76 68"
      fill="none"
      aria-hidden="true"
      className="mb-5 text-[#5C5A55]"
    >
      <rect
        x="24"
        y="4"
        width="16"
        height="7"
        rx="1.5"
        fill="#EFECE4"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect
        x="16"
        y="11"
        width="32"
        height="5"
        rx="2"
        fill="#EFECE4"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect
        x="18"
        y="16"
        width="28"
        height="42"
        fill="#F7F5F0"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect
        x="16"
        y="58"
        width="32"
        height="5"
        rx="2"
        fill="#EFECE4"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M 46 22 H 60 C 64 22 66 25 66 29 V 47 C 66 50 63 52 60 52 H 46"
        fill="#EFECE4"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect
        x="52"
        y="27"
        width="5"
        height="4"
        rx="1"
        fill="#F7F5F0"
        stroke="currentColor"
        strokeOpacity="0.45"
      />
      <rect
        x="52"
        y="35"
        width="5"
        height="4"
        rx="1"
        fill="#F7F5F0"
        stroke="currentColor"
        strokeOpacity="0.45"
      />
      <rect
        x="52"
        y="43"
        width="5"
        height="4"
        rx="1"
        fill="#F7F5F0"
        stroke="currentColor"
        strokeOpacity="0.45"
      />
      <line x1="24" y1="28" x2="40" y2="28" stroke="#D9381E" strokeWidth="1.5" />
      <line
        x1="24"
        y1="36"
        x2="36"
        y2="36"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.25"
      />
      <line
        x1="24"
        y1="42"
        x2="38"
        y2="42"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function BagPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const items = useStore((state) => state.items);
  const appliedCouponCode = useStore((state) => state.appliedCouponCode);
  const couponNotice = useStore((state) => state.couponNotice);
  const updateQuantity = useStore((state) => state.updateQuantity);
  const changeVariant = useStore((state) => state.changeVariant);
  const moveToWishlist = useStore((state) => state.moveToWishlist);
  const removeFromBag = useStore((state) => state.removeFromBag);
  const undoRemove = useStore((state) => state.undoRemove);
  const removeCoupon = useStore((state) => state.removeCoupon);
  const clearCouponNotice = useStore((state) => state.clearCouponNotice);

  const lines = useMemo<ResolvedBagLine[]>(() => {
    const resolved: ResolvedBagLine[] = [];
    for (const item of items) {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) continue;
      resolved.push({
        item,
        product,
        variant,
        lineTotal: variant.price * item.quantity,
        lineMrp: variant.mrp * item.quantity,
      });
    }
    return resolved;
  }, [items]);

  const appliedCoupon = useMemo(
    () =>
      appliedCouponCode
        ? (COUPONS.find(
            (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()
          ) ?? null)
        : null,
    [appliedCouponCode]
  );

  const breakdown = useMemo(
    () => calculatePriceBreakdown(items, PRODUCTS, appliedCoupon),
    [items, appliedCoupon]
  );

  const availableCouponCount = useMemo(
    () => evaluateCoupons(COUPONS, breakdown.sellingSubtotal).available.length,
    [breakdown.sellingSubtotal]
  );

  const handleChangeVariant = (oldLineKey: string, newVariantId: string) => {
    const line = lines.find((entry) => entry.item.lineKey === oldLineKey);
    const { merged } = changeVariant(oldLineKey, newVariantId);

    if (merged && line) {
      const nextVariant = line.product.variants.find((v) => v.id === newVariantId);
      pushToast({
        tone: 'info',
        message: `Merged with existing ${nextVariant?.label ?? 'variant'} in bag`,
      });
    }
  };

  const handleRemove = (lineKey: string) => {
    const line = lines.find((entry) => entry.item.lineKey === lineKey);
    removeFromBag(lineKey);
    if (line) {
      const itemLabel = `${line.product.brand} ${line.product.name}`;
      pushToast({
        tone: 'info',
        message: `Removed ${itemLabel} from bag`,
        actionLabel: 'Undo',
        durationMs: 5000,
        onAction: () => {
          undoRemove();
          pushToast({
            tone: 'success',
            message: `Restored ${itemLabel} to bag`,
          });
        },
      });
    }
  };

  const handleMoveToWishlist = (lineKey: string) => {
    const line = lines.find((entry) => entry.item.lineKey === lineKey);
    moveToWishlist(lineKey);
    if (line) {
      const itemLabel = `${line.product.brand} ${line.product.name}`;
      pushToast({
        tone: 'info',
        message: `Moved ${itemLabel} to wishlist`,
        actionLabel: 'Undo',
        durationMs: 5000,
        onAction: () => {
          undoRemove();
          pushToast({
            tone: 'success',
            message: `Restored ${itemLabel} to bag`,
          });
        },
      });
    }
  };

  const handleRemoveCoupon = () => {
    const code = appliedCouponCode;
    removeCoupon();
    if (code) {
      pushToast({
        tone: 'info',
        message: `Removed coupon ${code}`,
      });
    }
  };

  const isEmpty = lines.length === 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 lg:px-8">
      {/* Page Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#111111]/[0.09] pb-5">
        <div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mb-2 inline-flex min-h-[36px] items-center gap-1.5 text-[12.5px] font-medium text-[#5C5A55] transition-colors duration-150 hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Continue browsing</span>
          </button>
          <h1 className="font-serif text-[34px] leading-[1.06] tracking-[-0.02em] text-[#111111] sm:text-[42px]">
            Your Bag
          </h1>
        </div>

        <p className="font-tabular text-[12px] tracking-[0.06em] text-[#5C5A55] uppercase">
          {breakdown.itemCount}{' '}
          {breakdown.itemCount === 1 ? 'Unit' : 'Units'} · Jaipur Dispatch
        </p>
      </header>

      {/* Inline Coupon Auto-Invalidation Notice */}
      <AnimatePresence>
        {couponNotice && (
          <motion.div
            key="coupon-notice"
            role="alert"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mb-5 flex items-start gap-3 rounded-lg border border-[#D9381E]/30 bg-[#FFF5F2] py-3 pr-2 pl-4 text-[#111111]"
          >
            <AlertTriangle
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#D9381E]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 text-[13px] leading-snug">
              <p className="font-medium text-[#111111]">Coupon updated</p>
              <p className="mt-0.5 text-[#5C5A55]">{couponNotice}</p>
            </div>
            <button
              type="button"
              onClick={clearCouponNotice}
              aria-label="Dismiss coupon notice"
              className="-mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#5C5A55] transition-colors duration-150 hover:bg-[#D9381E]/10 hover:text-[#111111]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty Bag State */}
      {isEmpty ? (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center justify-center rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] px-6 py-16 text-center sm:py-24"
        >
          <EmptyDarkroomBagIcon />
          <h2 className="font-serif text-[30px] leading-tight tracking-[-0.02em] text-[#111111] text-balance sm:text-[36px]">
            Your darkroom bag is empty
          </h2>
          <p className="mt-2.5 max-w-md text-[14px] leading-relaxed text-[#5C5A55]">
            Explore fresh cold-stored 35mm &amp; 120 film emulsions, compact
            analog cameras, woven straps, and darkroom essentials ready to ship
            across India.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/')}
            className="mt-7 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#111111] px-6 text-[13.5px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]"
          >
            <span>Browse Catalog</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </motion.button>
        </motion.section>
      ) : (
        <>
          {/* Desktop 65% / 35% Split, Mobile Stacked */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start xl:grid-cols-[minmax(0,1fr)_410px] xl:gap-8">
            {/* Left Column (65%): Free Delivery Progress + Bag Items */}
            <div className="space-y-4">
              <FreeDeliveryBar breakdown={breakdown} />

              <ul aria-label="Items in your bag" className="space-y-3.5">
                <AnimatePresence mode="popLayout" initial={false}>
                  {lines.map((line) => (
                    <BagItemRow
                      key={line.item.lineKey}
                      item={line.item}
                      product={line.product}
                      variant={line.variant}
                      lineTotal={line.lineTotal}
                      lineMrp={line.lineMrp}
                      onUpdateQuantity={updateQuantity}
                      onChangeVariant={handleChangeVariant}
                      onMoveToWishlist={handleMoveToWishlist}
                      onRemove={handleRemove}
                    />
                  ))}
                </AnimatePresence>
              </ul>
            </div>

            {/* Right Column (35%): Sticky Summary Panel */}
            <aside
              aria-label="Order summary"
              className="space-y-4 lg:sticky lg:top-24"
            >
              {/* Coupon Entry Point */}
              {appliedCouponCode ? (
                <div className="rounded-lg border border-[#15803D]/25 bg-[#ECFDF5] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#15803D]"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-tabular text-[13px] font-semibold tracking-[0.06em] text-[#111111]">
                            {appliedCouponCode}
                          </span>
                          <span className="font-tabular text-[12px] font-medium text-[#15803D]">
                            -{formatInr(breakdown.couponDiscount)} saved
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#5C5A55]">
                          Offer applied to this bag
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="min-h-[36px] shrink-0 rounded-md px-2.5 text-[12px] font-medium text-[#D9381E] transition-colors duration-150 hover:bg-[#D9381E]/10 whitespace-nowrap"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-3 border-t border-dashed border-[#15803D]/25 pt-2.5">
                    <button
                      type="button"
                      onClick={() => navigate('/coupons')}
                      className="inline-flex min-h-[36px] items-center gap-1 text-[12px] font-medium text-[#15803D] transition-opacity duration-150 hover:opacity-80"
                    >
                      <span>Change coupon</span>
                      <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  onClick={() => navigate('/coupons')}
                  className="group flex min-h-[60px] w-full items-center justify-between gap-3 rounded-lg border border-dashed border-[#111111]/[0.22] bg-[#FFFFFF] px-4 py-3.5 text-left transition-colors duration-150 hover:border-[#111111]/[0.45] hover:bg-[#F2EFE9]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EFECE4] text-[#111111] transition-colors duration-150 group-hover:bg-[#FFFFFF]"
                    >
                      <Tag className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-[#111111]">
                        Apply Coupon
                      </p>
                      <p className="font-tabular mt-0.5 text-[11.5px] text-[#5C5A55]">
                        {availableCouponCount > 0
                          ? `${availableCouponCount} ${availableCouponCount === 1 ? 'offer' : 'offers'} unlocked for your bag`
                          : 'View available codes & offers'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#5C5A55] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#111111]"
                    strokeWidth={1.5}
                  />
                </motion.button>
              )}

              {/* Price Summary Card */}
              <div className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-5">
                <PriceBreakdown
                  breakdown={breakdown}
                  appliedCouponCode={appliedCouponCode}
                />

                {/* Desktop Primary Checkout CTA */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/checkout')}
                  className="mt-5 hidden min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#111111] px-5 text-[14px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626] lg:inline-flex"
                >
                  <span>Proceed to Checkout</span>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <span className="font-tabular">
                    {formatInr(breakdown.amountPayable)}
                  </span>
                </motion.button>
              </div>
            </aside>
          </div>

          {/* Mobile Sticky Checkout Bar — scoped inside BagPage flow so GlobalFooter is NEVER covered */}
          <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-[#111111]/[0.12] bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium tracking-[0.06em] text-[#5C5A55] uppercase">
                  Total Payable
                </p>
                <p className="font-tabular text-[17px] font-semibold text-[#111111]">
                  {formatInr(breakdown.amountPayable)}
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/checkout')}
                className="inline-flex min-h-[48px] max-w-[240px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#111111] px-4 text-[13.5px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626] whitespace-nowrap"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              </motion.button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
