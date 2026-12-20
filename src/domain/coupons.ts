import type { Coupon, CouponEvaluation } from '../types/store';
import { formatInr } from './currency';

export interface CouponEvaluationResult {
  available: CouponEvaluation[];
  unavailable: CouponEvaluation[];
  all: CouponEvaluation[];
}

export type ManualCouponValidationResult =
  | {
      valid: true;
      coupon: Coupon;
      discountAmount: number;
    }
  | {
      valid: false;
      error: string;
    };

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatCouponDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const localDate = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(localDate);
}

/**
 * Returns true if the coupon's expiry date (YYYY-MM-DD) is strictly before the reference local date.
 */
export function isCouponExpired(coupon: Coupon, referenceDate: Date = new Date()): boolean {
  const todayIso = toLocalIsoDate(referenceDate);
  return todayIso > coupon.expiresAt;
}

/**
 * Pure integer INR coupon discount calculation (independent of minOrder/expiry checks).
 */
export function computeCouponDiscount(coupon: Coupon, sellingSubtotal: number): number {
  const subtotal = Math.max(0, Math.floor(sellingSubtotal));
  if (subtotal === 0) {
    return 0;
  }

  if (coupon.type === 'FLAT') {
    return Math.max(0, Math.min(Math.floor(coupon.value), subtotal));
  }

  const rawPercentDiscount = Math.floor((subtotal * coupon.value) / 100);
  const cap = coupon.maxDiscount ?? Infinity;
  return Math.max(0, Math.min(rawPercentDiscount, cap, subtotal));
}

/**
 * Checks whether an already-selected or candidate coupon is currently eligible for the given subtotal.
 */
export function isCouponStillEligible(
  coupon: Coupon | null | undefined,
  sellingSubtotal: number,
  referenceDate: Date = new Date()
): boolean {
  if (!coupon || sellingSubtotal <= 0) {
    return false;
  }
  if (isCouponExpired(coupon, referenceDate)) {
    return false;
  }
  return sellingSubtotal >= coupon.minOrder;
}

/**
 * Partitions coupons into available (highest discount first, first marked isBestOffer)
 * and unavailable (smallest unlock shortfall first, expired coupons last).
 */
export function evaluateCoupons(
  coupons: readonly Coupon[],
  sellingSubtotal: number,
  referenceDate: Date = new Date()
): CouponEvaluationResult {
  const subtotal = Math.max(0, Math.floor(sellingSubtotal));
  const available: CouponEvaluation[] = [];
  const unlockable: Array<{ evaluation: CouponEvaluation; shortfall: number }> = [];
  const expired: CouponEvaluation[] = [];

  for (const coupon of coupons) {
    if (isCouponExpired(coupon, referenceDate)) {
      expired.push({
        coupon,
        isEligible: false,
        discountAmount: 0,
        unavailableReason: 'Coupon expired',
        isBestOffer: false,
      });
      continue;
    }

    if (subtotal < coupon.minOrder) {
      const shortfall = coupon.minOrder - subtotal;
      unlockable.push({
        shortfall,
        evaluation: {
          coupon,
          isEligible: false,
          discountAmount: 0,
          unavailableReason: `Add ${formatInr(shortfall)} more to unlock`,
          isBestOffer: false,
        },
      });
      continue;
    }

    const discountAmount = computeCouponDiscount(coupon, subtotal);
    available.push({
      coupon,
      isEligible: true,
      discountAmount,
      isBestOffer: false,
    });
  }

  available.sort((a, b) => {
    if (b.discountAmount !== a.discountAmount) {
      return b.discountAmount - a.discountAmount;
    }
    if (a.coupon.minOrder !== b.coupon.minOrder) {
      return a.coupon.minOrder - b.coupon.minOrder;
    }
    return a.coupon.code.localeCompare(b.coupon.code);
  });

  if (available.length > 0 && available[0].discountAmount > 0) {
    available[0] = { ...available[0], isBestOffer: true };
  }

  unlockable.sort((a, b) => {
    if (a.shortfall !== b.shortfall) {
      return a.shortfall - b.shortfall;
    }
    return a.evaluation.coupon.code.localeCompare(b.evaluation.coupon.code);
  });

  const unavailable: CouponEvaluation[] = [
    ...unlockable.map((entry) => entry.evaluation),
    ...expired,
  ];

  return {
    available,
    unavailable,
    all: [...available, ...unavailable],
  };
}

/**
 * Validates a manually entered coupon code (trimmed, case-insensitive) against catalog and subtotal.
 */
export function validateManualCoupon(
  rawCode: string,
  coupons: readonly Coupon[],
  sellingSubtotal: number,
  appliedCouponCode: string | null = null,
  referenceDate: Date = new Date()
): ManualCouponValidationResult {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, error: 'Enter a coupon code' };
  }

  const coupon = coupons.find((entry) => entry.code.toUpperCase() === normalized);
  if (!coupon) {
    return { valid: false, error: `Code '${normalized}' is not valid` };
  }

  if (appliedCouponCode && appliedCouponCode.trim().toUpperCase() === coupon.code.toUpperCase()) {
    return { valid: false, error: `${coupon.code} is already applied to your bag` };
  }

  if (isCouponExpired(coupon, referenceDate)) {
    return {
      valid: false,
      error: `This coupon expired on ${formatCouponDate(coupon.expiresAt)}`,
    };
  }

  const subtotal = Math.max(0, Math.floor(sellingSubtotal));
  if (subtotal < coupon.minOrder) {
    const shortfall = coupon.minOrder - subtotal;
    return {
      valid: false,
      error: `Add ${formatInr(shortfall)} more to use ${coupon.code}`,
    };
  }

  return {
    valid: true,
    coupon,
    discountAmount: computeCouponDiscount(coupon, subtotal),
  };
}

/**
 * Standardized auto-invalidation notice when bag mutations push subtotal below an applied coupon's minimum.
 */
export function getCouponRemovalNotice(coupon: Coupon): string {
  return `Coupon ${coupon.code} removed — order dropped below ${formatInr(coupon.minOrder)}.`;
}
