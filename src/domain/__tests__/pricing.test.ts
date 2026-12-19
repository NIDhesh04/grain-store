import { describe, expect, it } from 'vitest';
import { COUPONS } from '../../data/coupons';
import { PRODUCTS } from '../../data/products';
import type { CartItem, Coupon, Product } from '../../types/store';
import { formatInr, getDiscountPercent } from '../currency';
import {
  calculatePriceBreakdown,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
} from '../pricing';

const REF_DATE = new Date(2026, 11, 20); // 2026-12-20

function makeProduct(price: number, mrp: number, id = 'test-prod', variantId = 'test-var'): Product {
  return {
    id,
    brand: 'GRAIN',
    name: 'Test Item',
    category: 'Film Rolls',
    shortDescription: 'Test product for pricing boundaries.',
    images: [
      'https://images.unsplash.com/photo-1495121553079-4c61bcce1894?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: variantId,
        label: '35mm · 36 Exp',
        attributeName: 'Format',
        price,
        mrp,
        inStock: true,
      },
    ],
  };
}

describe('currency helpers', () => {
  it('formats INR with en-IN grouping and zero fraction digits', () => {
    expect(formatInr(0)).toBe('₹0');
    expect(formatInr(-0)).toBe('₹0');
    expect(formatInr(449)).toBe('₹449');
    expect(formatInr(999)).toBe('₹999');
    expect(formatInr(1299)).toBe('₹1,299');
    expect(formatInr(12499)).toBe('₹12,499');
    expect(formatInr(104999)).toBe('₹1,04,999');
  });

  it('computes rounded discount percentage and handles edge cases', () => {
    expect(getDiscountPercent(1000, 800)).toBe(20);
    expect(getDiscountPercent(1199, 999)).toBe(17);
    expect(getDiscountPercent(599, 449)).toBe(25);
    expect(getDiscountPercent(1000, 1000)).toBe(0);
    expect(getDiscountPercent(1000, 1200)).toBe(0);
    expect(getDiscountPercent(0, 0)).toBe(0);
    expect(getDiscountPercent(-100, 50)).toBe(0);
  });
});

describe('calculatePriceBreakdown', () => {
  it('returns zero totals and ₹0 delivery fee for an empty bag (₹0 boundary)', () => {
    const first100 = COUPONS.find((c) => c.code === 'FIRST100')!;
    const breakdown = calculatePriceBreakdown([], PRODUCTS, first100, REF_DATE);

    expect(breakdown).toEqual({
      itemCount: 0,
      totalMrp: 0,
      sellingSubtotal: 0,
      productDiscount: 0,
      couponDiscount: 0,
      deliveryFee: 0,
      amountForFreeDelivery: 0,
      amountPayable: 0,
      totalSavings: 0,
    });
  });

  it('charges ₹49 delivery at exactly ₹999 and requires ₹1 more for free delivery', () => {
    const items: CartItem[] = [
      {
        lineKey: 'kodak-gold-200::kodak-gold-36',
        productId: 'kodak-gold-200',
        variantId: 'kodak-gold-36',
        quantity: 1, // ₹999 selling, ₹1,199 MRP
      },
    ];

    const breakdown = calculatePriceBreakdown(items, PRODUCTS, null, REF_DATE);

    expect(FREE_DELIVERY_THRESHOLD).toBe(999);
    expect(STANDARD_DELIVERY_FEE).toBe(49);
    expect(breakdown.itemCount).toBe(1);
    expect(breakdown.totalMrp).toBe(1199);
    expect(breakdown.sellingSubtotal).toBe(999);
    expect(breakdown.productDiscount).toBe(200);
    expect(breakdown.couponDiscount).toBe(0);
    expect(breakdown.deliveryFee).toBe(49);
    expect(breakdown.amountForFreeDelivery).toBe(1);
    expect(breakdown.amountPayable).toBe(1048);
    expect(breakdown.totalSavings).toBe(200);
  });

  it('grants ₹0 free delivery at exactly ₹1,000', () => {
    const products = [makeProduct(1000, 1250)];
    const items: CartItem[] = [
      { lineKey: 'test-prod::test-var', productId: 'test-prod', variantId: 'test-var', quantity: 1 },
    ];

    const breakdown = calculatePriceBreakdown(items, products, null, REF_DATE);

    expect(breakdown.sellingSubtotal).toBe(1000);
    expect(breakdown.deliveryFee).toBe(0);
    expect(breakdown.amountForFreeDelivery).toBe(0);
    expect(breakdown.amountPayable).toBe(1000);
    expect(breakdown.totalSavings).toBe(250);
  });

  it('evaluates free delivery against sellingSubtotal (pre-coupon) so promo codes never add ₹49 shipping', () => {
    const products = [makeProduct(1000, 1200)];
    const items: CartItem[] = [
      { lineKey: 'test-prod::test-var', productId: 'test-prod', variantId: 'test-var', quantity: 1 },
    ];
    const first100 = COUPONS.find((c) => c.code === 'FIRST100')!;

    const breakdown = calculatePriceBreakdown(items, products, first100, REF_DATE);

    // sellingSubtotal is ₹1,000 (> ₹999) -> free delivery even though post-coupon net is ₹900
    expect(breakdown.couponDiscount).toBe(100);
    expect(breakdown.deliveryFee).toBe(0);
    expect(breakdown.amountForFreeDelivery).toBe(0);
    expect(breakdown.amountPayable).toBe(900);
    expect(breakdown.totalSavings).toBe(300);
  });

  it('applies integer floor and maxDiscount cap for PERCENT coupons', () => {
    // 15% of ₹1,201 = 180.15 -> floored to ₹180
    const prodUncapped = [makeProduct(1201, 1500)];
    const itemUncapped: CartItem[] = [
      { lineKey: 'test-prod::test-var', productId: 'test-prod', variantId: 'test-var', quantity: 1 },
    ];
    const film15 = COUPONS.find((c) => c.code === 'FILM15')!; // 15% up to ₹300, min ₹1,200

    const uncapped = calculatePriceBreakdown(itemUncapped, prodUncapped, film15, REF_DATE);
    expect(uncapped.couponDiscount).toBe(180);
    expect(uncapped.amountPayable).toBe(1021);

    // 15% of ₹2,500 = 375 -> capped at ₹300
    const prodCapped = [makeProduct(2500, 3000)];
    const capped = calculatePriceBreakdown(itemUncapped, prodCapped, film15, REF_DATE);
    expect(capped.couponDiscount).toBe(300);
    expect(capped.amountPayable).toBe(2200);
    expect(capped.totalSavings).toBe(800);
  });

  it('aggregates multiple line items and quantities accurately', () => {
    const items: CartItem[] = [
      {
        lineKey: 'grain-archival-sleeves::sleeves-35mm-25',
        productId: 'grain-archival-sleeves',
        variantId: 'sleeves-35mm-25',
        quantity: 2, // 2 x ₹449 = ₹898, MRP 2 x ₹599 = ₹1,198
      },
      {
        lineKey: 'kodak-gold-200::kodak-gold-36',
        productId: 'kodak-gold-200',
        variantId: 'kodak-gold-36',
        quantity: 1, // ₹999, MRP ₹1,199
      },
    ];
    const grain200 = COUPONS.find((c) => c.code === 'GRAIN200')!; // Flat ₹200 off, min ₹1,499

    const breakdown = calculatePriceBreakdown(items, PRODUCTS, grain200, REF_DATE);

    expect(breakdown.itemCount).toBe(3);
    expect(breakdown.totalMrp).toBe(2397);
    expect(breakdown.sellingSubtotal).toBe(1897);
    expect(breakdown.productDiscount).toBe(500);
    expect(breakdown.couponDiscount).toBe(200);
    expect(breakdown.deliveryFee).toBe(0);
    expect(breakdown.amountPayable).toBe(1697);
    expect(breakdown.totalSavings).toBe(700);
  });

  it('ignores expired or ineligible coupons when computing couponDiscount', () => {
    const products = [makeProduct(2000, 2400)];
    const items: CartItem[] = [
      { lineKey: 'test-prod::test-var', productId: 'test-prod', variantId: 'test-var', quantity: 1 },
    ];
    const summer25 = COUPONS.find((c) => c.code === 'SUMMER25')!; // expired 2026-08-31
    const studio500 = COUPONS.find((c) => c.code === 'STUDIO500')!; // min ₹4,500

    expect(calculatePriceBreakdown(items, products, summer25, REF_DATE).couponDiscount).toBe(0);
    expect(calculatePriceBreakdown(items, products, studio500, REF_DATE).couponDiscount).toBe(0);
  });

  it('clamps flat coupon discount to sellingSubtotal and skips missing products safely', () => {
    const products = [makeProduct(300, 400)];
    const bigCoupon: Coupon = {
      code: 'BIG500',
      title: 'Flat ₹500 off',
      description: 'Test clamp',
      type: 'FLAT',
      value: 500,
      minOrder: 100,
      expiresAt: '2027-12-31',
      terms: [],
    };
    const items: CartItem[] = [
      { lineKey: 'test-prod::test-var', productId: 'test-prod', variantId: 'test-var', quantity: 1 },
      { lineKey: 'ghost::var', productId: 'ghost', variantId: 'var', quantity: 3 },
    ];

    const breakdown = calculatePriceBreakdown(items, products, bigCoupon, REF_DATE);

    expect(breakdown.itemCount).toBe(1);
    expect(breakdown.couponDiscount).toBe(300);
    expect(breakdown.deliveryFee).toBe(49);
    expect(breakdown.amountPayable).toBe(49);
  });
});
