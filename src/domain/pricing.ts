import type { CartItem, Coupon, PriceBreakdown, Product } from '../types/store';
import { computeCouponDiscount, isCouponStillEligible } from './coupons';

export const FREE_DELIVERY_THRESHOLD = 999;
export const STANDARD_DELIVERY_FEE = 49;

/**
 * Computes the complete integer-INR PriceBreakdown per ARCHITECTURE.md Section 5.2.
 *
 * Rules:
 * - Empty bag -> deliveryFee = 0, amountForFreeDelivery = 0.
 * - Free delivery strictly above ₹999 on sellingSubtotal (₹1,000+ qualifies), else ₹49.
 * - Evaluated pre-coupon so applying a valid promo never re-triggers shipping fees.
 */
export function calculatePriceBreakdown(
  items: readonly CartItem[],
  products: readonly Product[],
  appliedCoupon: Coupon | null = null,
  referenceDate: Date = new Date()
): PriceBreakdown {
  const productMap = new Map(products.map((product) => [product.id, product]));

  let itemCount = 0;
  let totalMrp = 0;
  let sellingSubtotal = 0;

  for (const item of items) {
    const quantity = Math.floor(item.quantity);
    if (quantity <= 0) {
      continue;
    }

    const product = productMap.get(item.productId);
    if (!product) {
      continue;
    }

    const variant = product.variants.find((entry) => entry.id === item.variantId);
    if (!variant) {
      continue;
    }

    itemCount += quantity;
    totalMrp += variant.mrp * quantity;
    sellingSubtotal += variant.price * quantity;
  }

  if (itemCount === 0) {
    return {
      itemCount: 0,
      totalMrp: 0,
      sellingSubtotal: 0,
      productDiscount: 0,
      couponDiscount: 0,
      deliveryFee: 0,
      amountForFreeDelivery: 0,
      amountPayable: 0,
      totalSavings: 0,
    };
  }

  const productDiscount = Math.max(0, totalMrp - sellingSubtotal);

  const couponDiscount =
    appliedCoupon && isCouponStillEligible(appliedCoupon, sellingSubtotal, referenceDate)
      ? computeCouponDiscount(appliedCoupon, sellingSubtotal)
      : 0;

  const qualifiesForFreeDelivery = sellingSubtotal > FREE_DELIVERY_THRESHOLD;
  const deliveryFee = qualifiesForFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;
  const amountForFreeDelivery =
    sellingSubtotal === 0 || qualifiesForFreeDelivery
      ? 0
      : FREE_DELIVERY_THRESHOLD + 1 - sellingSubtotal;

  const amountPayable = Math.max(0, sellingSubtotal - couponDiscount) + deliveryFee;
  const totalSavings = productDiscount + couponDiscount;

  return {
    itemCount,
    totalMrp,
    sellingSubtotal,
    productDiscount,
    couponDiscount,
    deliveryFee,
    amountForFreeDelivery,
    amountPayable,
    totalSavings,
  };
}
