import { motion } from 'framer-motion';
import { CheckCircle2, Truck } from 'lucide-react';
import { formatInr } from '../../domain/currency';
import {
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
} from '../../domain/pricing';
import type { PriceBreakdown } from '../../types/store';

export interface FreeDeliveryBarProps {
  breakdown: PriceBreakdown;
}

const FREE_DELIVERY_UNLOCK_AT = FREE_DELIVERY_THRESHOLD + 1;

export function FreeDeliveryBar({ breakdown }: FreeDeliveryBarProps) {
  if (breakdown.itemCount === 0) return null;

  const isUnlocked = breakdown.amountForFreeDelivery === 0;
  const progressPercent = isUnlocked
    ? 100
    : Math.min(
        100,
        Math.max(
          0,
          Math.round((breakdown.sellingSubtotal / FREE_DELIVERY_UNLOCK_AT) * 100)
        )
      );

  if (isUnlocked) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        role="status"
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#15803D]/20 bg-[#ECFDF5] px-4 py-3 text-[#15803D]"
      >
        <div className="flex items-center gap-2.5">
          <CheckCircle2
            className="h-[18px] w-[18px] shrink-0"
            strokeWidth={1.5}
          />
          <span className="text-[13px] font-medium">
            Free shipping unlocked on this order
          </span>
        </div>
        <span className="font-tabular text-[11px] font-medium tracking-[0.06em] uppercase">
          Saved {formatInr(STANDARD_DELIVERY_FEE)}
        </span>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#111111]">
          <Truck className="h-4 w-4 shrink-0 text-[#5C5A55]" strokeWidth={1.5} />
          <p className="text-[13px] text-[#111111]">
            Add{' '}
            <span className="font-tabular font-medium text-[#D9381E]">
              {formatInr(breakdown.amountForFreeDelivery)}
            </span>{' '}
            more for free delivery
          </p>
        </div>

        <span className="font-tabular text-[11px] text-[#5C5A55]">
          {formatInr(breakdown.sellingSubtotal)} /{' '}
          {formatInr(FREE_DELIVERY_UNLOCK_AT)}
        </span>
      </div>

      {/* Progress Track inside Inset Control Well */}
      <div
        role="progressbar"
        aria-label="Progress toward free shipping"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE4]"
      >
        <motion.div
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className="h-full rounded-full bg-[#111111]"
        />
      </div>

      <div className="font-tabular mt-1.5 flex items-center justify-between text-[10px] tracking-[0.06em] text-[#5C5A55] uppercase">
        <span>{formatInr(0)}</span>
        <span>Standard {formatInr(STANDARD_DELIVERY_FEE)}</span>
        <span>{formatInr(FREE_DELIVERY_UNLOCK_AT)}+ Free</span>
      </div>
    </motion.div>
  );
}
