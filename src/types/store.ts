export type ProductCategory = 'Film Rolls' | 'Cameras' | 'Straps & Bags' | 'Darkroom';

export interface ProductVariant {
  id: string;                 // e.g., "kodak-gold-36"
  label: string;              // e.g., "35mm · 36 Exp" or "Matte Black"
  attributeName: string;      // e.g., "Format" | "Finish" | "Edition"
  price: number;              // Integer INR (selling price)
  mrp: number;                // Integer INR (mrp >= price)
  inStock: boolean;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  images: [string, string];   // Primary + secondary hover/swipe image
  variants: ProductVariant[]; // Minimum 2 variants per product
  isFeatured?: boolean;
}

export interface CartItem {
  lineKey: string;            // Deterministic key: `${productId}::${variantId}`
  productId: string;
  variantId: string;
  quantity: number;           // Integer clamped to [1, 10]
}

export type CouponType = 'FLAT' | 'PERCENT';

export interface Coupon {
  code: string;               // Uppercase, e.g., "GRAIN200"
  title: string;              // e.g., "Flat ₹200 off"
  description: string;
  type: CouponType;
  value: number;              // Flat INR amount OR percentage (e.g., 15)
  maxDiscount?: number;       // Required when type === 'PERCENT'
  minOrder: number;           // Minimum sellingSubtotal in INR
  expiresAt: string;          // ISO date "YYYY-MM-DD"
  terms: string[];
}

export interface CouponEvaluation {
  coupon: Coupon;
  isEligible: boolean;
  discountAmount: number;     // Integer INR (0 if ineligible)
  unavailableReason?: string; // e.g., "Add ₹240 more to unlock" or "Coupon expired"
  isBestOffer: boolean;
}

export interface PriceBreakdown {
  itemCount: number;
  totalMrp: number;
  sellingSubtotal: number;
  productDiscount: number;
  couponDiscount: number;
  deliveryFee: number;           // ₹0 if empty OR sellingSubtotal > 999, else ₹49
  amountForFreeDelivery: number; // max(0, 1000 - sellingSubtotal), 0 if empty
  amountPayable: number;         // max(0, sellingSubtotal - couponDiscount) + deliveryFee
  totalSavings: number;          // productDiscount + couponDiscount
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;              // 10-digit Indian mobile number
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;            // 6-digit Indian PIN
  label: 'Home' | 'Studio' | 'Office';
}

export type PaymentMethodType = 'UPI' | 'CARD' | 'NETBANKING' | 'COD';
export type CardNetwork = 'VISA' | 'MASTERCARD' | 'RUPAY' | 'UNKNOWN';

export interface OrderSnapshotItem {
  productId: string;
  variantId: string;
  name: string;
  brand: string;
  variantLabel: string;
  image: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderSnapshot {
  orderId: string;              // e.g., "GRN-2026-847291"
  createdAtIso: string;
  estimatedDeliveryDate: string;
  paymentMethodSummary: string; // e.g., "UPI (Google Pay)" or "Visa •••• 4242"
  address: Address;
  items: OrderSnapshotItem[];
  appliedCouponCode: string | null;
  breakdown: PriceBreakdown;
}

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
