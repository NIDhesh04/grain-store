import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock } from 'lucide-react';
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
  SAVED_MOCK_CARD,
  formatMaskedCardSummary,
  isCodEligible,
  isValidCvv,
  isValidNetBankingSelection,
  isValidUpiId,
  isValidUpiPayment,
  validateCardForm,
  type DeliverySlotOption,
} from '../domain/validation';
import { cn } from '../lib/cn';
import { useStore } from '../store/useStore';
import type { Address, PaymentMethodType } from '../types/store';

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
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>(() => {
    if (lastPaymentMethod === 'COD' && !codAllowed) {
      return 'UPI';
    }
    return lastPaymentMethod ?? 'UPI';
  });
  const [formState, setFormState] =
    useState<PaymentFormState>(INITIAL_PAYMENT_FORM);
  const [errors, setErrors] = useState<PaymentFieldErrors>({});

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
    if (method === 'COD' && !codAllowed) return;
    setSelectedMethod(method);
    setErrors({});
  };

  const validateSelectedPayment = (): {
    valid: boolean;
    nextErrors: PaymentFieldErrors;
    summary: string;
  } => {
    const nextErrors: PaymentFieldErrors = {};

    if (selectedMethod === 'UPI') {
      const trimmedUpi = formState.upiId.trim();
      if (trimmedUpi.length > 0) {
        if (!isValidUpiId(trimmedUpi)) {
          nextErrors.upiId = 'Enter a valid UPI ID (e.g. name@okhdfcbank)';
          return { valid: false, nextErrors, summary: '' };
        }
        return {
          valid: true,
          nextErrors,
          summary: `UPI (${trimmedUpi.toLowerCase()})`,
        };
      }

      if (!isValidUpiPayment(formState.upiApp, trimmedUpi)) {
        nextErrors.upiId = 'Select a UPI app or enter a valid UPI ID';
        return { valid: false, nextErrors, summary: '' };
      }

      return {
        valid: true,
        nextErrors,
        summary: `UPI (${formState.upiApp})`,
      };
    }

    if (selectedMethod === 'CARD') {
      if (formState.cardMode === 'saved') {
        if (!isValidCvv(formState.savedCardCvv)) {
          nextErrors.savedCardCvv = 'Enter a 3-digit CVV';
          return { valid: false, nextErrors, summary: '' };
        }
        return {
          valid: true,
          nextErrors,
          summary: SAVED_MOCK_CARD.label,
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
        return { valid: false, nextErrors, summary: '' };
      }

      return {
        valid: true,
        nextErrors,
        summary: formatMaskedCardSummary(formState.cardNumber),
      };
    }

    if (selectedMethod === 'NETBANKING') {
      if (!isValidNetBankingSelection(formState.selectedBankId, ALLOWED_BANK_IDS)) {
        nextErrors.selectedBankId = 'Select your bank to proceed';
        return { valid: false, nextErrors, summary: '' };
      }
      const bank = ALL_BANKS.find((b) => b.id === formState.selectedBankId);
      return {
        valid: true,
        nextErrors,
        summary: `Net Banking (${bank?.name ?? formState.selectedBankId})`,
      };
    }

    if (!codAllowed) {
      return { valid: false, nextErrors, summary: '' };
    }

    return {
      valid: true,
      nextErrors,
      summary: 'Cash on Delivery',
    };
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedAddress || lines.length === 0) return;

    const result = validateSelectedPayment();
    if (!result.valid) {
      setErrors(result.nextErrors);
      return;
    }

    setErrors({});
    setLastPaymentMethod(selectedMethod);
    pushToast({
      tone: 'success',
      message: `${result.summary} verified for ${formatInr(breakdown.amountPayable)}`,
    });
  };

  const payButtonLabel =
    selectedMethod === 'COD'
      ? `Place Order · ${formatInr(breakdown.amountPayable)}`
      : `Pay ${formatInr(breakdown.amountPayable)}`;

  const canSubmit = lines.length > 0 && selectedAddress !== null;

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
        {/* Left Column: Address + Slot (outside payment form) + Payment Form */}
        <div className="space-y-4">
          <AddressSection
            addresses={addresses}
            selectedAddressId={selectedAddressId}
            selectedSlotId={selectedSlotId}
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
            <PaymentTabs
              selectedMethod={selectedMethod}
              amountPayable={breakdown.amountPayable}
              formState={formState}
              errors={errors}
              onSelectMethod={handleSelectMethod}
              onUpdateForm={handleUpdateForm}
              onClearError={handleClearError}
            />

            {/* Desktop Primary Pay Button */}
            <div className="hidden pt-1 lg:block">
              <motion.button
                type="submit"
                disabled={!canSubmit}
                whileTap={canSubmit ? { scale: 0.98 } : undefined}
                className={cn(
                  'inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-md bg-[#111111] px-6 text-[14.5px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]',
                  !canSubmit &&
                    'cursor-not-allowed opacity-40 hover:bg-[#111111]'
                )}
              >
                <Lock className="h-4 w-4 opacity-80" strokeWidth={1.5} />
                <span className="font-tabular font-medium">
                  {payButtonLabel}
                </span>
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
          disabled={!canSubmit}
          whileTap={canSubmit ? { scale: 0.98 } : undefined}
          className={cn(
            'inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-md bg-[#111111] px-5 text-[14px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]',
            !canSubmit && 'cursor-not-allowed opacity-40 hover:bg-[#111111]'
          )}
        >
          <Lock className="h-4 w-4 opacity-80" strokeWidth={1.5} />
          <span className="font-tabular font-medium">{payButtonLabel}</span>
        </motion.button>
      </div>
    </div>
  );
}
