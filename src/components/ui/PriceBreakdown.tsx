import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { formatInr } from '../../domain/currency';
import { STANDARD_DELIVERY_FEE } from '../../domain/pricing';
import { cn } from '../../lib/cn';
import type { PriceBreakdown as PriceBreakdownData } from '../../types/store';

export interface PriceBreakdownProps {
  breakdown: PriceBreakdownData;
  appliedCouponCode: string | null;
  className?: string;
}

export function PriceBreakdown({
  breakdown,
  appliedCouponCode,
  className,
}: PriceBreakdownProps) {
  const isFreeDelivery = breakdown.itemCount > 0 && breakdown.deliveryFee === 0;

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-[12px] font-medium tracking-[0.09em] text-[#5C5A55] uppercase">
          Price Summary
        </h2>
        <span className="font-tabular text-[11px] text-[#5C5A55]">
          {breakdown.itemCount} {breakdown.itemCount === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Receipt Rows */}
      <dl className="space-y-2.5 text-[13.5px]">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#5C5A55]">Total MRP</dt>
          <dd className="font-tabular text-[#111111]">
            {formatInr(breakdown.totalMrp)}
          </dd>
        </div>

        {breakdown.productDiscount > 0 && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[#5C5A55]">Product Discount</dt>
            <dd className="font-tabular font-medium text-[#15803D]">
              -{formatInr(breakdown.productDiscount)}
            </dd>
          </div>
        )}

        {breakdown.couponDiscount > 0 && (
          <div className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-2 text-[#5C5A55]">
              <span>Coupon Discount</span>
              {appliedCouponCode && (
                <span className="font-tabular rounded border border-[#15803D]/25 bg-[#ECFDF5] px-1.5 py-0.5 text-[10.5px] font-medium text-[#15803D]">
                  {appliedCouponCode}
                </span>
              )}
            </dt>
            <dd className="font-tabular font-medium text-[#15803D]">
              -{formatInr(breakdown.couponDiscount)}
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#5C5A55]">Delivery Fee</dt>
          <dd className="font-tabular flex items-center gap-2">
            {isFreeDelivery ? (
              <>
                <span className="text-[12px] text-[#5C5A55] line-through">
                  {formatInr(STANDARD_DELIVERY_FEE)}
                </span>
                <span className="font-medium text-[#15803D]">FREE</span>
              </>
            ) : (
              <span className="text-[#111111]">
                {formatInr(breakdown.deliveryFee)}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {/* Hairline Divider + Bold Payable Total */}
      <div className="border-t border-[#111111]/[0.1] pt-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[15px] font-semibold text-[#111111]">
            Amount Payable
          </span>
          <motion.span
            key={breakdown.amountPayable}
            initial={{ scale: 0.95, opacity: 0.65 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="font-tabular text-[19px] font-semibold text-[#111111]"
          >
            {formatInr(breakdown.amountPayable)}
          </motion.span>
        </div>
        <p className="mt-1 text-[11.5px] text-[#5C5A55]">
          Inclusive of all GST &amp; archival cold-pack packaging
        </p>
      </div>

      {/* Editorial Emerald Savings Highlight Banner */}
      {breakdown.totalSavings > 0 && (
        <motion.div
          key={breakdown.totalSavings}
          initial={{ opacity: 0.7, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center gap-2 rounded-lg border border-[#15803D]/20 bg-[#ECFDF5] px-3.5 py-2.5 text-[#15803D]"
        >
          <Sparkles
            className="h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-[12.5px] font-medium">
            You&apos;re saving{' '}
            <span className="font-tabular font-semibold">
              {formatInr(breakdown.totalSavings)}
            </span>{' '}
            on this order
          </p>
        </motion.div>
      )}
    </div>
  );
}
