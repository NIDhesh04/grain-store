import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ShieldCheck, ShoppingBag } from 'lucide-react';
import { formatInr } from '../../domain/currency';
import { cn } from '../../lib/cn';
import type {
  CartItem,
  PriceBreakdown as PriceBreakdownData,
  Product,
  ProductVariant,
} from '../../types/store';
import { PriceBreakdown } from '../ui/PriceBreakdown';

export interface CheckoutOrderLine {
  item: CartItem;
  product: Product;
  variant: ProductVariant;
  lineTotal: number;
  lineMrp: number;
}

export interface OrderSummaryPanelProps {
  lines: readonly CheckoutOrderLine[];
  breakdown: PriceBreakdownData;
  appliedCouponCode: string | null;
}

function CompactOrderItemsList({
  lines,
}: {
  lines: readonly CheckoutOrderLine[];
}) {
  return (
    <ul
      aria-label="Order items"
      className="max-h-[260px] space-y-3 overflow-y-auto pr-1"
    >
      {lines.map(({ item, product, variant, lineTotal }) => (
        <li key={item.lineKey} className="flex items-center gap-3">
          <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded border border-[#111111]/[0.08] bg-[#F4F4F5]">
            <img
              src={product.images[0]}
              alt={`${product.brand} ${product.name}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-[#111111]">
              {product.brand} {product.name}
            </p>
            <p className="font-tabular mt-0.5 truncate text-[11.5px] text-[#52525B]">
              {variant.label} · Qty {item.quantity}
            </p>
          </div>

          <span className="font-tabular shrink-0 text-[13px] font-medium text-[#111111]">
            {formatInr(lineTotal)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Desktop Sticky Order Summary Panel (right column).
 */
export function OrderSummaryPanel({
  lines,
  breakdown,
  appliedCouponCode,
}: OrderSummaryPanelProps) {
  return (
    <aside
      aria-label="Order summary"
      className="hidden lg:sticky lg:top-24 lg:block"
    >
      <div className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#111111]/[0.08] pb-3.5">
          <h2 className="text-[14px] font-semibold text-[#111111]">
            Order Summary
          </h2>
          <span className="font-tabular text-[12px] text-[#52525B]">
            {breakdown.itemCount} {breakdown.itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>

        <CompactOrderItemsList lines={lines} />

        <div className="mt-5 border-t border-[#111111]/[0.08] pt-4">
          <PriceBreakdown
            breakdown={breakdown}
            appliedCouponCode={appliedCouponCode}
          />
        </div>

        {/* Calm Mocked Checkout Reassurance Strip */}
        <div className="mt-5 flex items-center gap-2.5 rounded-md bg-[#F4F4F5] px-3.5 py-2.5 text-[12px] text-[#52525B]">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#15803D]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>Mocked Checkout · No real charge will be made</span>
        </div>
      </div>
    </aside>
  );
}

/**
 * Mobile Top Collapsible Order Summary Bar (< 1024px).
 */
export function MobileOrderSummaryBar({
  lines,
  breakdown,
  appliedCouponCode,
}: OrderSummaryPanelProps) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mb-4 overflow-hidden rounded-lg border border-[#111111]/[0.1] bg-[#FFFFFF] lg:hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#F7F7F8]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <ShoppingBag
            className="h-4 w-4 shrink-0 text-[#52525B]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="truncate text-[13.5px] font-medium text-[#111111]">
            Order Summary
          </span>
          <span className="font-tabular shrink-0 text-[12px] text-[#52525B]">
            · {breakdown.itemCount}{' '}
            {breakdown.itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-tabular text-[14.5px] font-semibold text-[#111111]">
            {formatInr(breakdown.amountPayable)}
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-[#52525B] transition-transform duration-200',
              expanded && 'rotate-180'
            )}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={panelId}
            key="mobile-summary-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#111111]/[0.08]"
          >
            <div className="space-y-4 p-4">
              <CompactOrderItemsList lines={lines} />
              <div className="border-t border-[#111111]/[0.08] pt-4">
                <PriceBreakdown
                  breakdown={breakdown}
                  appliedCouponCode={appliedCouponCode}
                />
              </div>
              <div className="flex items-center gap-2 rounded-md bg-[#F4F4F5] px-3 py-2 text-[11.5px] text-[#52525B]">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-[#15803D]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>Mocked Checkout · No real charge</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
