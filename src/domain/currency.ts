const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats an integer INR amount using Indian digit grouping (e.g., ₹1,299, ₹1,04,999).
 */
export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return inrFormatter.format(normalized);
}

/**
 * Computes the rounded percentage discount from MRP to selling price.
 * Returns 0 if MRP is non-positive or price is not below MRP.
 */
export function getDiscountPercent(mrp: number, price: number): number {
  if (mrp <= 0 || price >= mrp) {
    return 0;
  }
  const percent = Math.round(((mrp - price) / mrp) * 100);
  return Math.min(100, Math.max(0, percent));
}
