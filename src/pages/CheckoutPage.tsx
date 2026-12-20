import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Loader2, Lock, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AddressSection } from '../components/checkout/AddressSection';
import {
  MobileOrderSummaryBar,
  OrderSummaryPanel,
  type CheckoutOrderLine,
} from '../components/checkout/OrderSummaryPanel';
import {
  PaymentTabs,
  type PaymentFieldErrors,
  type PaymentFormState,
} from '../components/checkout/PaymentTabs';
import { useToast } from '../components/ui/toastContext';
import { ALL_BANKS } from '../data/banks';
import { COUPONS } from '../data/coupons';
import { PRODUCTS } from '../data/products';
import { formatInr } from '../domain/currency';
import { calculatePriceBreakdown } from '../domain/pricing';
import {
  FAIL_UPI_ERROR_MESSAGE,
  SAVED_MOCK_CARD,
  computeEstimatedDeliveryDate,
  formatMaskedCardSummary,
  generateOrderId,
  isCodEligible,
  isFailUpi,
  isValidCvv,
  isValidNetBankingSelection,
  isValidUpiId,
  isValidUpiPayment,
  validateCardForm,
  type DeliverySlotOption,
} from '../domain/validation';
import { cn } from '../lib/cn';
import { useStore } from '../store/useStore';
import type {
  Address,
  OrderSnapshot,
  OrderSnapshotItem,
  PaymentMethodType,
} from '../types/store';

const PROCESSING_DURATION_MS = 1500;

const INITIAL_PAYMENT_FORM: PaymentFormState = {
  upiApp: 'Google Pay',
  upiId: '',
  cardMode: 'saved',
  savedCardCvv: '',
  cardNumber: '',
  cardExpiry: '',
  cardCvv: '',
  cardHolderName: '',
  selectedBankId: 'hdfc',
};

const ALLOWED_BANK_IDS = ALL_BANKS.map((bank) => bank.id);

export function CheckoutPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const items = useStore((state) => state.items);
  const appliedCouponCode = useStore((state) => state.appliedCouponCode);
  const addresses = useStore((state) => state.addresses);
  const selectedAddressId = useStore((state) => state.selectedAddressId);
  const lastPaymentMethod = useStore((state) => state.lastPaymentMethod);
  const selectAddress = useStore((state) => state.selectAddress);
  const addAddress = useStore((state) => state.addAddress);
  const setLastPaymentMethod = useStore((state) => state.setLastPaymentMethod);
  const completeOrder = useStore((state) => state.completeOrder);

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

  const codAllowed = isCodEligible(breakdown.amountPayable);

  const [selectedSlotId, setSelectedSlotId] =
    useState<DeliverySlotOption['id']>('standard');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType | null>(
    () => {
      if (lastPaymentMethod === 'COD' && !codAllowed) {
        return null;
      }
      return lastPaymentMethod ?? 'UPI';
    }
  );
  const [formState, setFormState] =
    useState<PaymentFormState>(INITIAL_PAYMENT_FORM);
  const [errors, setErrors] = useState<PaymentFieldErrors>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [declineError, setDeclineError] = useState<string | null>(null);

  // Synchronous double-tap lock ref & processing timer ref
  const isProcessingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  // Derive active method safely so COD is never active at >= ₹5,000
  const activeMethod: PaymentMethodType | null =
    selectedMethod === 'COD' && !codAllowed ? null : selectedMethod;

  const codClearedByThreshold =
    !codAllowed && (selectedMethod === 'COD' || lastPaymentMethod === 'COD') && activeMethod === null;

  // Guard effect: clear COD preference if payable total reaches >= ₹5,000
  useEffect(() => {
    if (!codAllowed && (selectedMethod === 'COD' || lastPaymentMethod === 'COD')) {
      const clearTimer = window.setTimeout(() => {
        setSelectedMethod((prev) => (prev === 'COD' ? null : prev));
      }, 0);
      return () => window.clearTimeout(clearTimer);
    }
  }, [codAllowed, selectedMethod, lastPaymentMethod]);

  // Cleanup any in-flight payment simulation timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0] ?? null;

  const handleAddAddress = (addressInput: Omit<Address, 'id'>): Address => {
    const created = addAddress(addressInput);
    pushToast({
      tone: 'success',
      message: `Saved ${created.label} address for ${created.fullName}`,
    });
    return created;
  };

  const handleUpdateForm = (patch: Partial<PaymentFormState>) => {
    setFormState((prev) => ({ ...prev, ...patch }));
    if (declineError) {
      setDeclineError(null);
    }
  };

  const handleClearError = (field: keyof PaymentFieldErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSelectMethod = (method: PaymentMethodType) => {
    if (isProcessingRef.current) return;
    if (method === 'COD' && !codAllowed) return;
    setSelectedMethod(method);
    setErrors({});
    setDeclineError(null);
  };

  const validateSelectedPayment = (): {
    valid: boolean;
    nextErrors: PaymentFieldErrors;
    summary: string;
    willDecline: boolean;
  } => {
    const nextErrors: PaymentFieldErrors = {};

    if (!activeMethod) {
      return { valid: false, nextErrors, summary: '', willDecline: false };
    }

    if (activeMethod === 'UPI') {
      const trimmedUpi = formState.upiId.trim();
      if (trimmedUpi.length > 0) {
        if (!isValidUpiId(trimmedUpi)) {
          nextErrors.upiId = 'Enter a valid UPI ID (e.g. name@okhdfcbank)';
          return { valid: false, nextErrors, summary: '', willDecline: false };
        }
        return {
          valid: true,
          nextErrors,
          summary: `UPI (${trimmedUpi.toLowerCase()})`,
          willDecline: isFailUpi(trimmedUpi),
        };
      }

      if (!isValidUpiPayment(formState.upiApp, trimmedUpi)) {
        nextErrors.upiId = 'Select a UPI app or enter a valid UPI ID';
        return { valid: false, nextErrors, summary: '', willDecline: false };
      }

      return {
        valid: true,
        nextErrors,
        summary: `UPI (${formState.upiApp})`,
        willDecline: false,
      };
    }

    if (activeMethod === 'CARD') {
      if (formState.cardMode === 'saved') {
        if (!isValidCvv(formState.savedCardCvv)) {
          nextErrors.savedCardCvv = 'Enter a 3-digit CVV';
          return { valid: false, nextErrors, summary: '', willDecline: false };
        }
        return {
          valid: true,
          nextErrors,
          summary: SAVED_MOCK_CARD.label,
          willDecline: false,
        };
      }

      const cardCheck = validateCardForm({
        number: formState.cardNumber,
        expiry: formState.cardExpiry,
        cvv: formState.cardCvv,
        name: formState.cardHolderName,
      });

      if (!cardCheck.valid) {
        if (cardCheck.errors.number) nextErrors.cardNumber = cardCheck.errors.number;
        if (cardCheck.errors.expiry) nextErrors.cardExpiry = cardCheck.errors.expiry;
        if (cardCheck.errors.cvv) nextErrors.cardCvv = cardCheck.errors.cvv;
        if (cardCheck.errors.name) nextErrors.cardHolderName = cardCheck.errors.name;
        return { valid: false, nextErrors, summary: '', willDecline: false };
      }

      return {
        valid: true,
        nextErrors,
        summary: formatMaskedCardSummary(formState.cardNumber),
        willDecline: false,
      };
    }

    if (activeMethod === 'NETBANKING') {
      if (!isValidNetBankingSelection(formState.selectedBankId, ALLOWED_BANK_IDS)) {
        nextErrors.selectedBankId = 'Select your bank to proceed';
        return { valid: false, nextErrors, summary: '', willDecline: false };
      }
      const bank = ALL_BANKS.find((b) => b.id === formState.selectedBankId);
      return {
        valid: true,
        nextErrors,
        summary: `Net Banking (${bank?.name ?? formState.selectedBankId})`,
        willDecline: false,
      };
    }

    if (!codAllowed) {
      return { valid: false, nextErrors, summary: '', willDecline: false };
    }

    return {
      valid: true,
      nextErrors,
      summary: 'Cash on Delivery',
      willDecline: false,
    };
  };

  const triggerPayment = () => {
    // Synchronous double-tap lock prevents duplicate submissions
    if (
      isProcessingRef.current ||
      !selectedAddress ||
      lines.length === 0 ||
      !activeMethod
    ) {
      return;
    }

    const validation = validateSelectedPayment();
    if (!validation.valid) {
      setErrors(validation.nextErrors);
      return;
    }

    setErrors({});
    setDeclineError(null);
    isProcessingRef.current = true;
    setIsProcessing(true);

    timerRef.current = window.setTimeout(() => {
      isProcessingRef.current = false;
      setIsProcessing(false);
      timerRef.current = null;

      if (validation.willDecline) {
        setDeclineError(FAIL_UPI_ERROR_MESSAGE);
        return;
      }

      const snapshotItems: OrderSnapshotItem[] = lines.map(
        ({ item, product, variant }) => ({
          productId: item.productId,
          variantId: item.variantId,
          name: product.name,
          brand: product.brand,
          variantLabel: variant.label,
          image: product.images[0],
          unitPrice: variant.price,
          quantity: item.quantity,
        })
      );

      const now = new Date();
      const snapshot: OrderSnapshot = {
        orderId: generateOrderId(now),
        createdAtIso: now.toISOString(),
        estimatedDeliveryDate: computeEstimatedDeliveryDate(now),
        paymentMethodSummary: validation.summary,
        address: selectedAddress,
        items: snapshotItems,
        appliedCouponCode,
        breakdown,
      };

      // Clear sensitive card/CVV inputs from memory (never persisted)
      setFormState((prev) => ({
        ...prev,
        savedCardCvv: '',
        cardNumber: '',
        cardExpiry: '',
        cardCvv: '',
      }));

      setLastPaymentMethod(activeMethod);
      completeOrder(snapshot);
      navigate('/success', { replace: true });
    }, PROCESSING_DURATION_MS);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    triggerPayment();
  };

  const payButtonLabel =
    activeMethod === 'COD'
      ? `Place Order · ${formatInr(breakdown.amountPayable)}`
      : `Pay ${formatInr(breakdown.amountPayable)}`;

  const canPay =
    !isProcessing &&
    lines.length > 0 &&
    selectedAddress !== null &&
    activeMethod !== null;

  if (lines.length === 0) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 lg:px-8">
      {/* Calm Utility Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/[0.09] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => navigate('/bag')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md pr-2 text-[13px] font-medium text-[#52525B] transition-colors duration-150 hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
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
        {/* Left Column: Address + Slot (outside payment form) + Payment Form */}
        <div className="space-y-4">
          <AddressSection
            addresses={addresses}
            selectedAddressId={selectedAddressId}
            selectedSlotId={selectedSlotId}
            disabled={isProcessing}
            onSelectAddress={selectAddress}
            onAddAddress={handleAddAddress}
            onSelectSlot={setSelectedSlotId}
          />

          <form
            id="checkout-payment-form"
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4"
          >
            {codClearedByThreshold && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-lg border border-[#111111]/[0.14] bg-[#FFFFFF] px-4 py-3 text-[13px] text-[#52525B]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>
                  Cash on Delivery was cleared because your order total is
                  ₹5,000 or more. Select UPI, Card, or Net Banking to continue.
                </span>
              </div>
            )}

            <PaymentTabs
              selectedMethod={activeMethod}
              amountPayable={breakdown.amountPayable}
              formState={formState}
              errors={errors}
              isProcessing={isProcessing}
              onSelectMethod={handleSelectMethod}
              onUpdateForm={handleUpdateForm}
              onClearError={handleClearError}
            />

            {/* fail@upi Crimson Decline Alert & Recovery Banner */}
            <AnimatePresence>
              {declineError && (
                <motion.div
                  key="payment-decline"
                  role="alert"
                  aria-live="assertive"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] p-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#B91C1C]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-[#B91C1C]">
                        Payment Declined
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-[#7F1D1D]">
                        {declineError}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={triggerPayment}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#B91C1C] px-3.5 text-[12.5px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#991B1B]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Retry Payment</span>
                        </motion.button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeclineError(null);
                            setSelectedMethod('CARD');
                          }}
                          className="inline-flex min-h-[44px] items-center rounded-md border border-[#B91C1C]/25 bg-[#FFFFFF] px-3.5 text-[12.5px] font-medium text-[#B91C1C] transition-colors duration-150 hover:bg-[#FEF2F2]"
                        >
                          Switch Method
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Desktop Primary Pay Button */}
            <div className="hidden pt-1 lg:block">
              <motion.button
                type="submit"
                disabled={!canPay}
                whileTap={canPay ? { scale: 0.98 } : undefined}
                className={cn(
                  'inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-md bg-[#111111] px-6 text-[14.5px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]',
                  !canPay && 'cursor-not-allowed opacity-40 hover:bg-[#111111]'
                )}
              >
                {isProcessing ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.75}
                    />
                    <span>Verifying with bank...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 opacity-80" strokeWidth={1.5} />
                    <span className="font-tabular font-medium">
                      {payButtonLabel}
                    </span>
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </div>

        {/* Right Column: Desktop Sticky Order Summary */}
        <OrderSummaryPanel
          lines={lines}
          breakdown={breakdown}
          appliedCouponCode={appliedCouponCode}
        />
      </div>

      {/* Mobile Sticky Pay CTA Bar — linked via form attribute so GlobalFooter is NEVER covered */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-[#111111]/[0.12] bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
        <motion.button
          type="submit"
          form="checkout-payment-form"
          disabled={!canPay}
          whileTap={canPay ? { scale: 0.98 } : undefined}
          className={cn(
            'inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-md bg-[#111111] px-5 text-[14px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]',
            !canPay && 'cursor-not-allowed opacity-40 hover:bg-[#111111]'
          )}
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              <span>Verifying with bank...</span>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 opacity-80" strokeWidth={1.5} />
              <span className="font-tabular font-medium">{payButtonLabel}</span>
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}
