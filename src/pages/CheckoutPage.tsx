import { useMemo, useState } from 'react';
import { ArrowLeft, CreditCard, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AddressSection } from '../components/checkout/AddressSection';
import {
  MobileOrderSummaryBar,
  OrderSummaryPanel,
  type CheckoutOrderLine,
} from '../components/checkout/OrderSummaryPanel';
import { useToast } from '../components/ui/toastContext';
import { COUPONS } from '../data/coupons';
import { PRODUCTS } from '../data/products';
import { formatInr } from '../domain/currency';
import { calculatePriceBreakdown } from '../domain/pricing';
import type { DeliverySlotOption } from '../domain/validation';
import { useStore } from '../store/useStore';
import type { Address } from '../types/store';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const items = useStore((state) => state.items);
  const appliedCouponCode = useStore((state) => state.appliedCouponCode);
  const addresses = useStore((state) => state.addresses);
  const selectedAddressId = useStore((state) => state.selectedAddressId);
  const selectAddress = useStore((state) => state.selectAddress);
  const addAddress = useStore((state) => state.addAddress);

  const [selectedSlotId, setSelectedSlotId] =
    useState<DeliverySlotOption['id']>('standard');

  const lines = useMemo<CheckoutOrderLine[]>(() => {
    const resolved: CheckoutOrderLine[] = [];
    for (const item of items) {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) continue;
      resolved.push({
        item,
        product,
        variant,
        lineTotal: variant.price * item.quantity,
        lineMrp: variant.mrp * item.quantity,
      });
    }
    return resolved;
  }, [items]);

  const appliedCoupon = useMemo(
    () =>
      appliedCouponCode
        ? (COUPONS.find(
            (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()
          ) ?? null)
        : null,
    [appliedCouponCode]
  );

  const breakdown = useMemo(
    () => calculatePriceBreakdown(items, PRODUCTS, appliedCoupon),
    [items, appliedCoupon]
  );

  const handleAddAddress = (addressInput: Omit<Address, 'id'>): Address => {
    const created = addAddress(addressInput);
    pushToast({
      tone: 'success',
      message: `Saved ${created.label} address for ${created.fullName}`,
    });
    return created;
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 lg:px-8">
      {/* Calm Utility Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/[0.09] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/bag')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md pr-2 text-[13px] font-medium text-[#52525B] transition-colors duration-150 hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Bag</span>
          </button>
          <span aria-hidden="true" className="text-[#111111]/20">
            /
          </span>
          <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-[#111111] sm:text-[22px]">
            Checkout
          </h1>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-md border border-[#15803D]/20 bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-medium text-[#15803D]">
          <Lock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span>Secure Checkout</span>
        </div>
      </header>

      {/* Mobile Top Collapsible Order Summary (< 1024px) */}
      <MobileOrderSummaryBar
        lines={lines}
        breakdown={breakdown}
        appliedCouponCode={appliedCouponCode}
      />

      {/* Desktop 60% / 40% Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start xl:grid-cols-[minmax(0,1fr)_430px] xl:gap-8">
        {/* Left Column: Address + Slot + Payment Step Shell */}
        <div className="space-y-4">
          <AddressSection
            addresses={addresses}
            selectedAddressId={selectedAddressId}
            selectedSlotId={selectedSlotId}
            onSelectAddress={selectAddress}
            onAddAddress={handleAddAddress}
            onSelectSlot={setSelectedSlotId}
          />

          {/* Step 3 Payment Method Shell (Commit 16 mounts PaymentTabs here) */}
          <section
            aria-labelledby="checkout-payment-heading"
            className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="font-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-medium text-[#FFFFFF]">
                3
              </span>
              <h2
                id="checkout-payment-heading"
                className="text-[15px] font-semibold text-[#111111]"
              >
                Payment Method
              </h2>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-md border border-dashed border-[#111111]/[0.14] bg-[#FAFAFA] px-4 py-5 text-[13px] text-[#52525B]">
              <CreditCard
                className="h-4 w-4 shrink-0 text-[#52525B]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>
                Select UPI, Card, Net Banking, or Cash on Delivery to pay{' '}
                <strong className="font-tabular font-semibold text-[#111111]">
                  {formatInr(breakdown.amountPayable)}
                </strong>
                .
              </span>
            </div>
          </section>
        </div>

        {/* Right Column: Desktop Sticky Order Summary */}
        <OrderSummaryPanel
          lines={lines}
          breakdown={breakdown}
          appliedCouponCode={appliedCouponCode}
        />
      </div>
    </div>
  );
}
