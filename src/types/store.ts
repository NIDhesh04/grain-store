export interface StoreActionResult {
    ok: boolean;
    message?: string;
}

export interface StoreContract {
    // Persisted state
    items: CartItem[];
    wishlistIds: string[];
    appliedCouponCode: string | null;
    addresses: Address[];
    selectedAddressId: string;
    lastPaymentMethod: PaymentMethodType | null;
    lastOrder: OrderSnapshot | null;

    // Ephemeral UI feedback state
    couponNotice: string | null;
    undoSnapshot: { item: CartItem; productName: string } | null;

    // Bag actions
    addToBag: (productId: string, variantId: string, qty?: number) => void;
    updateQuantity: (lineKey: string, delta: number) => void;
    removeFromBag: (lineKey: string) => void;
    undoRemove: () => void;
    changeVariant: (oldLineKey: string, newVariantId: string) => { merged: boolean };

    // Wishlist actions
    toggleWishlist: (productId: string) => void;
    moveToWishlist: (lineKey: string) => void;

    // Coupon actions
    applyCoupon: (code: string) => StoreActionResult;
    removeCoupon: () => void;
    clearCouponNotice: () => void;

    // Checkout & order actions
    selectAddress: (addressId: string) => void;
    addAddress: (address: Omit<Address, 'id'>) => Address;
    setLastPaymentMethod: (method: PaymentMethodType) => void;
    completeOrder: (snapshot: OrderSnapshot) => void;
    clearBag: () => void;
}