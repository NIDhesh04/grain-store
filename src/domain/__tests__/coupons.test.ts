import { describe, expect, it } from 'vitest';
import { COUPONS } from '../../data/coupons';
import type { Coupon } from '../../types/store';
import {
  computeCouponDiscount,
  evaluateCoupons,
  getCouponRemovalNotice,
  isCouponExpired,
  isCouponStillEligible,
  validateManualCoupon,
} from '../coupons';

const REF_DATE = new Date(2026, 11, 20); // 20 Dec 2026

function getCoupon(code: string): Coupon {
  const found = COUPONS.find((c) => c.code === code);
  if (!found) {
    throw new Error(`Missing seeded coupon: ${code}`);
  }
  return found;
}

describe('seeded coupon catalog', () => {
  it('contains all 6 required coupons including flat, capped %, high-threshold, and expired', () => {
    expect(COUPONS).toHaveLength(6);
    expect(new Set(COUPONS.map((c) => c.code))).toEqual(
      new Set(['FIRST100', 'GRAIN200', 'FILM15', 'DARKROOM20', 'STUDIO500', 'SUMMER25']),
    );
    expect(isCouponExpired(getCoupon('SUMMER25'), REF_DATE)).toBe(true);
    expect(isCouponExpired(getCoupon('FIRST100'), REF_DATE)).toBe(false);
  });
});

describe('computeCouponDiscount (cap & integer floor math)', () => {
  it('computes uncapped and capped percentage discounts with Math.floor', () => {
    const film15 = getCoupon('FILM15'); // 15% up to ₹300
    expect(computeCouponDiscount(film15, 1200)).toBe(180);
    expect(computeCouponDiscount(film15, 1201)).toBe(180); // floor(180.15)
    expect(computeCouponDiscount(film15, 2000)).toBe(300); // exact cap
    expect(computeCouponDiscount(film15, 3500)).toBe(300); // capped

    const darkroom20 = getCoupon('DARKROOM20'); // 20% up to ₹750
    expect(computeCouponDiscount(darkroom20, 3000)).toBe(600);
    expect(computeCouponDiscount(darkroom20, 3750)).toBe(750); // exact cap
    expect(computeCouponDiscount(darkroom20, 5000)).toBe(750); // capped
  });

  it('computes flat discounts clamped to sellingSubtotal', () => {
    const studio500 = getCoupon('STUDIO500');
    expect(computeCouponDiscount(studio500, 4500)).toBe(500);
    expect(computeCouponDiscount(studio500, 300)).toBe(300);
    expect(computeCouponDiscount(studio500, 0)).toBe(0);
  });
});

describe('evaluateCoupons', () => {
  it('partitions available (sorted by discount desc) and unavailable (sorted by smallest shortfall asc, expired last)', () => {
    // At ₹1,600:
    // Available: FILM15 (15% = ₹240), GRAIN200 (₹200), FIRST100 (₹100)
    // Unavailable shortfall: DARKROOM20 (min 3000 -> shortfall 1400), STUDIO500 (min 4500 -> shortfall 2900)
    // Unavailable expired: SUMMER25
    const result = evaluateCoupons(COUPONS, 1600, REF_DATE);

    expect(result.available.map((e) => e.coupon.code)).toEqual([
      'FILM15',
      'GRAIN200',
      'FIRST100',
    ]);
    expect(result.available.map((e) => e.discountAmount)).toEqual([240, 200, 100]);
    expect(result.available[0].isBestOffer).toBe(true);
    expect(result.available[1].isBestOffer).toBe(false);
    expect(result.available[2].isBestOffer).toBe(false);

    expect(result.unavailable.map((e) => e.coupon.code)).toEqual([
      'DARKROOM20',
      'STUDIO500',
      'SUMMER25',
    ]);
    expect(result.unavailable[0].unavailableReason).toBe('Add ₹1,400 more to unlock');
    expect(result.unavailable[1].unavailableReason).toBe('Add ₹2,900 more to unlock');
    expect(result.unavailable[2].unavailableReason).toBe('Coupon expired');
    expect(
      result.unavailable.every((e) => !e.isEligible && !e.isBestOffer && e.discountAmount === 0),
    ).toBe(true);
  });

  it('highlights DARKROOM20 over STUDIO500 as Best Offer at ₹5,000 (₹750 vs ₹500)', () => {
    const result = evaluateCoupons(COUPONS, 5000, REF_DATE);

    expect(result.available[0].coupon.code).toBe('DARKROOM20');
    expect(result.available[0].discountAmount).toBe(750);
    expect(result.available[0].isBestOffer).toBe(true);
    expect(result.available[1].coupon.code).toBe('STUDIO500');
    expect(result.available[1].discountAmount).toBe(500);
    expect(result.available[1].isBestOffer).toBe(false);
    expect(result.unavailable.map((e) => e.coupon.code)).toEqual(['SUMMER25']);
  });

  it('marks no coupon as Best Offer when cart subtotal unlocks nothing', () => {
    const result = evaluateCoupons(COUPONS, 449, REF_DATE);

    expect(result.available).toHaveLength(0);
    expect(result.unavailable).toHaveLength(6);
    expect(result.unavailable[0].coupon.code).toBe('FIRST100');
    expect(result.unavailable[0].unavailableReason).toBe('Add ₹250 more to unlock');
    expect(result.all.some((e) => e.isBestOffer)).toBe(false);
  });
});

describe('validateManualCoupon', () => {
  it('rejects empty or whitespace-only input', () => {
    expect(validateManualCoupon('   ', COUPONS, 2000, null, REF_DATE)).toEqual({
      valid: false,
      error: 'Enter a coupon code',
    });
  });

  it('rejects unknown code with uppercase normalized code in message', () => {
    expect(validateManualCoupon('  bogus99 ', COUPONS, 2000, null, REF_DATE)).toEqual({
      valid: false,
      error: "Code 'BOGUS99' is not valid",
    });
  });

  it('rejects expired coupon with formatted expiry date', () => {
    const result = validateManualCoupon('summer25', COUPONS, 3000, null, REF_DATE);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toBe('This coupon expired on 31 Aug 2026');
    }
  });

  it('rejects coupon below minOrder with exact shortfall', () => {
    const result = validateManualCoupon('grain200', COUPONS, 1259, null, REF_DATE);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toBe('Add ₹240 more to use GRAIN200');
    }
  });

  it('rejects coupon that is already applied (case-insensitive)', () => {
    const result = validateManualCoupon('first100', COUPONS, 1000, 'FIRST100', REF_DATE);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toBe('FIRST100 is already applied to your bag');
    }
  });

  it('accepts valid coupon case-insensitively and returns computed discount', () => {
    const result = validateManualCoupon('  film15 ', COUPONS, 1600, null, REF_DATE);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.coupon.code).toBe('FILM15');
      expect(result.discountAmount).toBe(240);
    }
  });
});

describe('isCouponStillEligible & expiry date boundaries', () => {
  it('remains valid on the exact expiry date and expires the next day', () => {
    const summer = getCoupon('SUMMER25');
    const onExpiryDay = new Date(2026, 7, 31); // 31 Aug 2026
    const dayAfterExpiry = new Date(2026, 8, 1); // 1 Sep 2026

    expect(isCouponStillEligible(summer, 2000, onExpiryDay)).toBe(true);
    expect(isCouponStillEligible(summer, 2000, dayAfterExpiry)).toBe(false);
  });

  it('returns false when cart subtotal drops below minOrder and formats invalidation notice', () => {
    const grain200 = getCoupon('GRAIN200');
    expect(isCouponStillEligible(grain200, 1499, REF_DATE)).toBe(true);
    expect(isCouponStillEligible(grain200, 1498, REF_DATE)).toBe(false);
    expect(isCouponStillEligible(null, 2000, REF_DATE)).toBe(false);
    expect(getCouponRemovalNotice(grain200)).toBe(
      'Coupon GRAIN200 removed — order dropped below ₹1,499.',
    );
  });
});
