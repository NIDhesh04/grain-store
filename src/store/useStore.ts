import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { DEFAULT_ADDRESSES } from '../data/addresses';
import { COUPONS } from '../data/coupons';
import { PRODUCTS } from '../data/products';
import {
  getCouponRemovalNotice,
  isCouponStillEligible,
  validateManualCoupon,
} from '../domain/coupons';
import { formatInr } from '../domain/currency';
import { calculatePriceBreakdown } from '../domain/pricing';
import type { Address, CartItem, StoreActionResult, StoreContract } from '../types/store';

export const STORE_STORAGE_KEY = 'grain_store_v1';
const MIN_ITEM_QTY = 1;
const MAX_ITEM_QTY = 10;

const fallbackMemoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export function makeLineKey(productId: string, variantId: string): string {
  return `${productId}::${variantId}`;
}

function clampQuantity(qty: number): number {
  return Math.min(MAX_ITEM_QTY, Math.max(MIN_ITEM_QTY, Math.floor(qty)));
}

function findProductAndVariant(productId: string, variantId: string) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return null;
  }
  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) {
    return null;
  }
  return { product, variant };
}

function getSellingSubtotal(items: readonly CartItem[]): number {
  return calculatePriceBreakdown(items, PRODUCTS, null).sellingSubtotal;
}

function reconcileCouponAfterBagMutation(
  nextItems: readonly CartItem[],
  currentAppliedCouponCode: string | null,
  currentCouponNotice: string | null
): { appliedCouponCode: string | null; couponNotice: string | null } {
  if (!currentAppliedCouponCode) {
    return {
      appliedCouponCode: null,
      couponNotice: currentCouponNotice,
    };
  }

  const activeCoupon = COUPONS.find(
    (c) => c.code.toUpperCase() === currentAppliedCouponCode.toUpperCase()
  );
  if (!activeCoupon) {
    return {
      appliedCouponCode: null,
      couponNotice: null,
    };
  }

  const nextSubtotal = getSellingSubtotal(nextItems);
  if (isCouponStillEligible(activeCoupon, nextSubtotal)) {
    return {
      appliedCouponCode: activeCoupon.code,
      couponNotice: currentCouponNotice,
    };
  }

  return {
    appliedCouponCode: null,
    couponNotice: getCouponRemovalNotice(activeCoupon),
  };
}

export const useStore = create<StoreContract>()(
  persist(
    (set, get) => ({
      // Persisted state
      items: [],
      wishlistIds: [],
      appliedCouponCode: null,
      addresses: DEFAULT_ADDRESSES,
      selectedAddressId: DEFAULT_ADDRESSES[0]?.id ?? '',
      lastPaymentMethod: null,
      lastOrder: null,

      // Ephemeral UI feedback state (excluded via partialize)
      couponNotice: null,
      undoSnapshot: null,

      addToBag: (productId, variantId, qty = 1) => {
        if (!Number.isFinite(qty) || qty <= 0) {
          return;
        }
        const resolved = findProductAndVariant(productId, variantId);
        if (!resolved) {
          return;
        }

        set((state) => {
          const lineKey = makeLineKey(productId, variantId);
          const existingIndex = state.items.findIndex((item) => item.lineKey === lineKey);
          const normalizedQty = clampQuantity(qty);

          const nextItems: CartItem[] =
            existingIndex !== -1
              ? state.items.map((item, idx) =>
                  idx === existingIndex
                    ? { ...item, quantity: clampQuantity(item.quantity + normalizedQty) }
                    : item
                )
              : [
                  ...state.items,
                  {
                    lineKey,
                    productId,
                    variantId,
                    quantity: normalizedQty,
                  },
                ];

          const couponState = reconcileCouponAfterBagMutation(
            nextItems,
            state.appliedCouponCode,
            state.couponNotice
          );

          return {
            items: nextItems,
            ...couponState,
          };
        });
      },

      updateQuantity: (lineKey, delta) => {
        if (!Number.isFinite(delta) || delta === 0) {
          return;
        }

        set((state) => {
          const target = state.items.find((item) => item.lineKey === lineKey);
          if (!target) {
            return state;
          }

          const rawNextQty = target.quantity + Math.trunc(delta);
          if (rawNextQty <= 0) {
            const product = PRODUCTS.find((p) => p.id === target.productId);
            const nextItems = state.items.filter((item) => item.lineKey !== lineKey);
            const couponState = reconcileCouponAfterBagMutation(
              nextItems,
              state.appliedCouponCode,
              state.couponNotice
            );

            return {
              items: nextItems,
              undoSnapshot: {
                item: target,
                productName: product ? `${product.brand} ${product.name}` : target.productId,
              },
              ...couponState,
            };
          }

          const clampedQty = clampQuantity(rawNextQty);
          const nextItems = state.items.map((item) =>
            item.lineKey === lineKey ? { ...item, quantity: clampedQty } : item
          );
          const couponState = reconcileCouponAfterBagMutation(
            nextItems,
            state.appliedCouponCode,
            state.couponNotice
          );

          return {
            items: nextItems,
            ...couponState,
          };
        });
      },

      removeFromBag: (lineKey) => {
        set((state) => {
          const target = state.items.find((item) => item.lineKey === lineKey);
          if (!target) {
            return state;
          }

          const product = PRODUCTS.find((p) => p.id === target.productId);
          const nextItems = state.items.filter((item) => item.lineKey !== lineKey);
          const couponState = reconcileCouponAfterBagMutation(
            nextItems,
            state.appliedCouponCode,
            state.couponNotice
          );

          return {
            items: nextItems,
            undoSnapshot: {
              item: target,
              productName: product ? `${product.brand} ${product.name}` : target.productId,
            },
            ...couponState,
          };
        });
      },

      undoRemove: () => {
        set((state) => {
          if (!state.undoSnapshot) {
            return state;
          }

          const restored = state.undoSnapshot.item;
          const existingIndex = state.items.findIndex((item) => item.lineKey === restored.lineKey);

          const nextItems: CartItem[] =
            existingIndex !== -1
              ? state.items.map((item, idx) =>
                  idx === existingIndex
                    ? { ...item, quantity: clampQuantity(item.quantity + restored.quantity) }
                    : item
                )
              : [...state.items, restored];

          const couponState = reconcileCouponAfterBagMutation(
            nextItems,
            state.appliedCouponCode,
            state.couponNotice
          );

          return {
            items: nextItems,
            undoSnapshot: null,
            ...couponState,
          };
        });
      },

      changeVariant: (oldLineKey, newVariantId) => {
        const state = get();
        const currentIndex = state.items.findIndex((item) => item.lineKey === oldLineKey);
        if (currentIndex === -1) {
          return { merged: false };
        }

        const current = state.items[currentIndex];
        if (current.variantId === newVariantId) {
          return { merged: false };
        }

        const resolved = findProductAndVariant(current.productId, newVariantId);
        if (!resolved) {
          return { merged: false };
        }

        const newLineKey = makeLineKey(current.productId, newVariantId);
        const existingIndex = state.items.findIndex((item) => item.lineKey === newLineKey);

        if (existingIndex !== -1) {
          // Collision exists: merge quantities clamped to 10, delete oldLineKey
          const nextItems = state.items
            .map((item, idx) =>
              idx === existingIndex
                ? { ...item, quantity: clampQuantity(item.quantity + current.quantity) }
                : item
            )
            .filter((_, idx) => idx !== currentIndex);

          const couponState = reconcileCouponAfterBagMutation(
            nextItems,
            state.appliedCouponCode,
            state.couponNotice
          );

          set({
            items: nextItems,
            ...couponState,
          });

          return { merged: true };
        }

        // No collision: replace variantId and lineKey in place, preserving list order
        const nextItems = state.items.map((item, idx) =>
          idx === currentIndex
            ? { ...item, variantId: newVariantId, lineKey: newLineKey }
            : item
        );

        const couponState = reconcileCouponAfterBagMutation(
          nextItems,
          state.appliedCouponCode,
          state.couponNotice
        );

        set({
          items: nextItems,
          ...couponState,
        });

        return { merged: false };
      },

      toggleWishlist: (productId) => {
        set((state) => {
          const exists = state.wishlistIds.includes(productId);
          return {
            wishlistIds: exists
              ? state.wishlistIds.filter((id) => id !== productId)
              : [...state.wishlistIds, productId],
          };
        });
      },

      moveToWishlist: (lineKey) => {
        set((state) => {
          const target = state.items.find((item) => item.lineKey === lineKey);
          if (!target) {
            return state;
          }

          const product = PRODUCTS.find((p) => p.id === target.productId);
          const nextItems = state.items.filter((item) => item.lineKey !== lineKey);
          const nextWishlistIds = state.wishlistIds.includes(target.productId)
            ? state.wishlistIds
            : [...state.wishlistIds, target.productId];
          const couponState = reconcileCouponAfterBagMutation(
            nextItems,
            state.appliedCouponCode,
            state.couponNotice
          );

          return {
            items: nextItems,
            wishlistIds: nextWishlistIds,
            undoSnapshot: {
              item: target,
              productName: product ? `${product.brand} ${product.name}` : target.productId,
            },
            ...couponState,
          };
        });
      },

      applyCoupon: (code): StoreActionResult => {
        const state = get();
        const sellingSubtotal = getSellingSubtotal(state.items);
        const result = validateManualCoupon(
          code,
          COUPONS,
          sellingSubtotal,
          state.appliedCouponCode
        );

        if (!result.valid) {
          return {
            ok: false,
            message: result.error,
          };
        }

        set({
          appliedCouponCode: result.coupon.code,
          couponNotice: null,
        });

        return {
          ok: true,
          message: `${result.coupon.code} applied — you saved ${formatInr(result.discountAmount)}`,
        };
      },

      removeCoupon: () => {
        set({
          appliedCouponCode: null,
          couponNotice: null,
        });
      },

      clearCouponNotice: () => {
        set({ couponNotice: null });
      },

      selectAddress: (addressId) => {
        set((state) => {
          const exists = state.addresses.some((addr) => addr.id === addressId);
          if (!exists) {
            return state;
          }
          return { selectedAddressId: addressId };
        });
      },

      addAddress: (addressInput) => {
        const newAddress: Address = {
          ...addressInput,
          id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        };

        set((state) => ({
          addresses: [...state.addresses, newAddress],
          selectedAddressId: newAddress.id,
        }));

        return newAddress;
      },

      setLastPaymentMethod: (method) => {
        set({ lastPaymentMethod: method });
      },

      completeOrder: (snapshot) => {
        set({
          lastOrder: snapshot,
          items: [],
          appliedCouponCode: null,
          couponNotice: null,
          undoSnapshot: null,
        });
      },

      clearBag: () => {
        set({
          items: [],
          appliedCouponCode: null,
          couponNotice: null,
          undoSnapshot: null,
        });
      },
    }),
    {
      name: STORE_STORAGE_KEY,
      storage: createJSONStorage(() =>
        typeof globalThis.localStorage !== 'undefined'
          ? globalThis.localStorage
          : fallbackMemoryStorage
      ),
      partialize: (state) => ({
        items: state.items,
        wishlistIds: state.wishlistIds,
        appliedCouponCode: state.appliedCouponCode,
        addresses: state.addresses,
        selectedAddressId: state.selectedAddressId,
        lastPaymentMethod: state.lastPaymentMethod,
        lastOrder: state.lastOrder,
      }),
    }
  )
);
