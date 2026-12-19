import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_ADDRESSES } from '../../data/addresses';
import { makeLineKey, STORE_STORAGE_KEY, useStore } from '../useStore';

function resetStore() {
  useStore.setState({
    items: [],
    wishlistIds: [],
    appliedCouponCode: null,
    addresses: DEFAULT_ADDRESSES,
    selectedAddressId: DEFAULT_ADDRESSES[0].id,
    lastPaymentMethod: null,
    lastOrder: null,
    couponNotice: null,
    undoSnapshot: null,
  });
}

describe('useStore', () => {
  beforeEach(() => {
    resetStore();
  });

  it('merges duplicate line items on variant collision (clamped to 10) and preserves order when non-colliding', () => {
    const store = useStore.getState();

    // Add two variants of Kodak Gold 200 plus another product in between
    store.addToBag('kodak-gold-200', 'kodak-gold-24', 6);
    store.addToBag('grain-braided-wrist-strap', 'wrist-obsidian', 1);
    store.addToBag('kodak-gold-200', 'kodak-gold-36', 7);

    // Non-colliding swap preserves list position
    const nonCollision = useStore
      .getState()
      .changeVariant(makeLineKey('grain-braided-wrist-strap', 'wrist-obsidian'), 'wrist-vermilion');

    expect(nonCollision).toEqual({ merged: false });
    expect(useStore.getState().items[1]).toEqual({
      lineKey: 'grain-braided-wrist-strap::wrist-vermilion',
      productId: 'grain-braided-wrist-strap',
      variantId: 'wrist-vermilion',
      quantity: 1,
    });

    // Colliding swap: 24-exp (qty 6) -> 36-exp (existing qty 7) => merged qty clamped to 10, old line removed
    const collision = useStore
      .getState()
      .changeVariant(makeLineKey('kodak-gold-200', 'kodak-gold-24'), 'kodak-gold-36');

    expect(collision).toEqual({ merged: true });
    expect(useStore.getState().items).toEqual([
      {
        lineKey: 'grain-braided-wrist-strap::wrist-vermilion',
        productId: 'grain-braided-wrist-strap',
        variantId: 'wrist-vermilion',
        quantity: 1,
      },
      {
        lineKey: 'kodak-gold-200::kodak-gold-36',
        productId: 'kodak-gold-200',
        variantId: 'kodak-gold-36',
        quantity: 10,
      },
    ]);
  });

  it('automatically detaches applied coupon and sets couponNotice when updateQuantity drops subtotal below minOrder', () => {
    const store = useStore.getState();

    // 2 x Kodak Gold 200 (36 Exp, ₹999 each) = ₹1,998 -> qualifies for GRAIN200 (min ₹1,499)
    store.addToBag('kodak-gold-200', 'kodak-gold-36', 2);
    const applied = useStore.getState().applyCoupon('GRAIN200');
    expect(applied.ok).toBe(true);
    expect(useStore.getState().appliedCouponCode).toBe('GRAIN200');
    expect(useStore.getState().couponNotice).toBeNull();

    // Decrement quantity by 1 -> subtotal drops to ₹999 (< ₹1,499)
    useStore.getState().updateQuantity(makeLineKey('kodak-gold-200', 'kodak-gold-36'), -1);

    expect(useStore.getState().appliedCouponCode).toBeNull();
    expect(useStore.getState().couponNotice).toBe(
      'Coupon GRAIN200 removed — order dropped below ₹1,499.'
    );

    useStore.getState().clearCouponNotice();
    expect(useStore.getState().couponNotice).toBeNull();
  });

  it('automatically detaches applied coupon when changeVariant swaps to a lower-priced variant below minOrder', () => {
    const store = useStore.getState();

    // Kodak Gold 200 3-Pack (₹2,799) -> qualifies for GRAIN200 (min ₹1,499)
    store.addToBag('kodak-gold-200', 'kodak-gold-3pack', 1);
    const applied = useStore.getState().applyCoupon('grain200');
    expect(applied.ok).toBe(true);
    expect(useStore.getState().appliedCouponCode).toBe('GRAIN200');

    // Swap 3-Pack (₹2,799) -> 36 Exp (₹999)
    const result = useStore
      .getState()
      .changeVariant(makeLineKey('kodak-gold-200', 'kodak-gold-3pack'), 'kodak-gold-36');

    expect(result).toEqual({ merged: false });
    expect(useStore.getState().appliedCouponCode).toBeNull();
    expect(useStore.getState().couponNotice).toBe(
      'Coupon GRAIN200 removed — order dropped below ₹1,499.'
    );
  });

  it('detaches coupon on removeFromBag, supports undoRemove, and excludes ephemeral state from persist partialize', () => {
    const store = useStore.getState();

    // CineStill 800T 35mm (₹1,649) -> qualifies for FILM15 (min ₹1,200)
    store.addToBag('cinestill-800t', 'cinestill-800t-35mm', 1);
    expect(useStore.getState().applyCoupon('FILM15').ok).toBe(true);

    const lineKey = makeLineKey('cinestill-800t', 'cinestill-800t-35mm');
    useStore.getState().removeFromBag(lineKey);

    expect(useStore.getState().items).toHaveLength(0);
    expect(useStore.getState().appliedCouponCode).toBeNull();
    expect(useStore.getState().couponNotice).toBe(
      'Coupon FILM15 removed — order dropped below ₹1,200.'
    );
    expect(useStore.getState().undoSnapshot).toEqual({
      item: {
        lineKey,
        productId: 'cinestill-800t',
        variantId: 'cinestill-800t-35mm',
        quantity: 1,
      },
      productName: 'CineStill 800T Tungsten Motion Film',
    });

    // Verify persist configuration key & partialize exclusions
    const persistOptions = useStore.persist.getOptions();
    expect(persistOptions.name).toBe(STORE_STORAGE_KEY);
    const persistedSlice = persistOptions.partialize?.(useStore.getState()) as Record<
      string,
      unknown
    >;
    expect(persistedSlice).not.toHaveProperty('couponNotice');
    expect(persistedSlice).not.toHaveProperty('undoSnapshot');
    expect(persistedSlice).toHaveProperty('items');
    expect(persistedSlice).toHaveProperty('appliedCouponCode');

    // Undo restores the removed item and clears undoSnapshot
    useStore.getState().undoRemove();
    expect(useStore.getState().items).toHaveLength(1);
    expect(useStore.getState().items[0].lineKey).toBe(lineKey);
    expect(useStore.getState().undoSnapshot).toBeNull();
  });
});
