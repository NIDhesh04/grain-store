import { useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Lock,
  Smartphone,
} from 'lucide-react';
import { ALL_BANKS, POPULAR_BANKS } from '../../data/banks';
import { formatInr } from '../../domain/currency';
import {
  COD_UNAVAILABLE_REASON,
  SAVED_MOCK_CARD,
  UPI_QUICK_APPS,
  detectCardNetwork,
  formatCardExpiry,
  formatCardNumber,
  isCodEligible,
  isFailUpi,
  isValidUpiId,
  stripNonDigits,
  type UpiQuickApp,
} from '../../domain/validation';
import { cn } from '../../lib/cn';
import type { CardNetwork, PaymentMethodType } from '../../types/store';

export interface PaymentFormState {
  upiApp: UpiQuickApp | null;
  upiId: string;
  cardMode: 'saved' | 'new';
  savedCardCvv: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  cardHolderName: string;
  selectedBankId: string;
}

export interface PaymentFieldErrors {
  upiId?: string;
  savedCardCvv?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  cardHolderName?: string;
  selectedBankId?: string;
}

export interface PaymentTabsProps {
  selectedMethod: PaymentMethodType | null;
  amountPayable: number;
  formState: PaymentFormState;
  errors: PaymentFieldErrors;
  isProcessing?: boolean;
  onSelectMethod: (method: PaymentMethodType) => void;
  onUpdateForm: (patch: Partial<PaymentFormState>) => void;
  onClearError: (field: keyof PaymentFieldErrors) => void;
}

function CardNetworkBadge({ network }: { network: CardNetwork }) {
  if (network === 'UNKNOWN') return null;

  return (
    <span className="font-tabular inline-flex items-center rounded border border-[#111111]/[0.14] bg-[#F4F4F5] px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.08em] text-[#111111]">
      {network}
    </span>
  );
}

const METHOD_META: readonly {
  id: PaymentMethodType;
  title: string;
  subtitle: string;
  icon: typeof Smartphone;
}[] = [
  {
    id: 'UPI',
    title: 'UPI',
    subtitle: 'Google Pay, PhonePe, Paytm or any VPA',
    icon: Smartphone,
  },
  {
    id: 'CARD',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay',
    icon: CreditCard,
  },
  {
    id: 'NETBANKING',
    title: 'Net Banking',
    subtitle: 'All major Indian banks',
    icon: Building2,
  },
  {
    id: 'COD',
    title: 'Cash on Delivery',
    subtitle: 'Pay in cash or UPI at your doorstep',
    icon: Banknote,
  },
] as const;

export function PaymentTabs({
  selectedMethod,
  amountPayable,
  formState,
  errors,
  isProcessing = false,
  onSelectMethod,
  onUpdateForm,
  onClearError,
}: PaymentTabsProps) {
  const idPrefix = useId();
  const codAllowed = isCodEligible(amountPayable);
  const detectedNetwork = detectCardNetwork(formState.cardNumber);
  const upiFormatValid =
    formState.upiId.trim().length > 0 &&
    isValidUpiId(formState.upiId) &&
    !isFailUpi(formState.upiId);

  return (
    <section
      aria-labelledby="checkout-payment-heading"
      className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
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

        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#15803D]">
          <Lock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span className="font-medium">Encrypted</span>
        </span>
      </div>

      {/* Vertical Radio Accordion */}
      <div
        role="radiogroup"
        aria-label="Choose payment method"
        className="space-y-2.5"
      >
        {METHOD_META.map((method) => {
          const Icon = method.icon;
          const isCodBlocked = method.id === 'COD' && !codAllowed;
          const isDisabled = isProcessing || isCodBlocked;
          const isSelected = selectedMethod === method.id && !isCodBlocked;

          return (
            <div
              key={method.id}
              className={cn(
                'relative overflow-hidden rounded-lg border transition-colors duration-150',
                isCodBlocked
                  ? 'border-[#111111]/[0.08] bg-[#F4F4F5]'
                  : isSelected
                    ? 'border-[#111111] bg-[#FFFFFF] ring-1 ring-[#111111]/10'
                    : 'border-[#111111]/[0.09] bg-[#FFFFFF] hover:border-[#111111]/[0.24] hover:bg-[#F7F7F8]'
              )}
            >
              {/* Active Sliding Indicator Bar */}
              {isSelected && (
                <motion.div
                  layoutId="checkout-payment-active-bar"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  aria-hidden="true"
                  className="h-[2px] w-full bg-[#111111]"
                />
              )}

              {/* Accordion Row Trigger */}
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isDisabled}
                onClick={() => onSelectMethod(method.id)}
                className={cn(
                  'flex min-h-[60px] w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left',
                  isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      isSelected
                        ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                        : 'border-[#111111]/30 bg-[#FFFFFF]'
                    )}
                  >
                    {isSelected && (
                      <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                    )}
                  </span>

                  <Icon
                    className={cn(
                      'h-[18px] w-[18px] shrink-0',
                      isCodBlocked ? 'text-[#52525B]/60' : 'text-[#111111]'
                    )}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />

                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-[14px] font-medium',
                        isCodBlocked ? 'text-[#52525B]' : 'text-[#111111]'
                      )}
                    >
                      {method.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#52525B]">
                      {method.subtitle}
                    </p>
                  </div>
                </div>

                {isCodBlocked && (
                  <span className="shrink-0 rounded-md border border-[#111111]/[0.1] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#52525B]">
                    {COD_UNAVAILABLE_REASON}
                  </span>
                )}
              </button>

              {/* Expanded Payment Panel */}
              <AnimatePresence initial={false}>
                {isSelected && (
                  <motion.div
                    key={`${method.id}-panel`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden border-t border-[#111111]/[0.08]"
                  >
                    <div className="space-y-4 bg-[#FAFAFA]/60 p-4">
                      {/* 1. UPI PANEL */}
                      {method.id === 'UPI' && (
                        <>
                          <div>
                            <p className="mb-2 text-[12px] font-medium text-[#52525B]">
                              Quick-pay with UPI app
                            </p>
                            <div className="grid grid-cols-3 gap-2">
                              {UPI_QUICK_APPS.map((app) => {
                                const active =
                                  formState.upiApp === app &&
                                  formState.upiId.trim().length === 0;
                                return (
                                  <motion.button
                                    key={app}
                                    type="button"
                                    disabled={isProcessing}
                                    whileTap={
                                      isProcessing ? undefined : { scale: 0.98 }
                                    }
                                    aria-pressed={active}
                                    onClick={() => {
                                      onUpdateForm({ upiApp: app, upiId: '' });
                                      onClearError('upiId');
                                    }}
                                    className={cn(
                                      'flex min-h-[48px] flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
                                      active
                                        ? 'border-[#111111] bg-[#FFFFFF] text-[#111111] ring-1 ring-[#111111]/10'
                                        : 'border-[#111111]/[0.1] bg-[#FFFFFF] text-[#52525B] hover:border-[#111111]/[0.24] hover:bg-[#F7F7F8] hover:text-[#111111]'
                                    )}
                                  >
                                    <span className="text-[12.5px] font-medium text-[#111111]">
                                      {app}
                                    </span>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="relative flex items-center py-0.5">
                            <div className="w-full border-t border-[#111111]/[0.09]" />
                            <span className="shrink-0 bg-[#FAFAFA] px-3 text-[11.5px] text-[#52525B]">
                              or enter UPI ID
                            </span>
                            <div className="w-full border-t border-[#111111]/[0.09]" />
                          </div>

                          <div>
                            <label
                              htmlFor={`${idPrefix}-upi-id`}
                              className="mb-1.5 flex items-center justify-between text-[12px] font-medium text-[#111111]"
                            >
                              <span>UPI ID / VPA</span>
                              {upiFormatValid && (
                                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#15803D]">
                                  <CheckCircle2
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.75}
                                  />
                                  Verified format
                                </span>
                              )}
                            </label>
                            <input
                              id={`${idPrefix}-upi-id`}
                              type="text"
                              disabled={isProcessing}
                              value={formState.upiId}
                              onChange={(e) => {
                                onUpdateForm({
                                  upiId: e.target.value,
                                  upiApp: e.target.value.trim()
                                    ? null
                                    : formState.upiApp,
                                });
                                onClearError('upiId');
                              }}
                              placeholder="nidhesh@okhdfcbank"
                              autoComplete="off"
                              spellCheck={false}
                              aria-invalid={Boolean(errors.upiId)}
                              aria-describedby={
                                errors.upiId
                                  ? `${idPrefix}-upi-err`
                                  : `${idPrefix}-upi-hint`
                              }
                              className={cn(
                                'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/60 disabled:cursor-not-allowed disabled:bg-[#F4F4F5]',
                                errors.upiId
                                  ? 'border-[#B91C1C]'
                                  : 'border-[#111111]/[0.14] focus:border-[#111111]'
                              )}
                            />
                            {errors.upiId ? (
                              <p
                                id={`${idPrefix}-upi-err`}
                                role="alert"
                                className="mt-1.5 text-[12px] text-[#B91C1C]"
                              >
                                {errors.upiId}
                              </p>
                            ) : (
                              <p
                                id={`${idPrefix}-upi-hint`}
                                className="mt-1.5 text-[11.5px] text-[#52525B]"
                              >
                                Tip: enter{' '}
                                <span className="font-tabular font-medium text-[#111111]">
                                  fail@upi
                                </span>{' '}
                                to test declined payment recovery.
                              </p>
                            )}
                          </div>
                        </>
                      )}

                      {/* 2. CREDIT / DEBIT CARD PANEL */}
                      {method.id === 'CARD' && (
                        <div
                          role="radiogroup"
                          aria-label="Choose saved card or enter a new card"
                          className="space-y-3.5"
                        >
                          {/* Saved Masked Card Quick-Select */}
                          <div
                            className={cn(
                              'rounded-md border p-3.5 transition-colors duration-150',
                              formState.cardMode === 'saved'
                                ? 'border-[#111111] bg-[#FFFFFF]'
                                : 'border-[#111111]/[0.1] bg-[#FFFFFF] hover:border-[#111111]/[0.24]'
                            )}
                          >
                            <button
                              type="button"
                              role="radio"
                              aria-checked={formState.cardMode === 'saved'}
                              disabled={isProcessing}
                              onClick={() => {
                                onUpdateForm({ cardMode: 'saved' });
                                onClearError('savedCardCvv');
                              }}
                              className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                                    formState.cardMode === 'saved'
                                      ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                                      : 'border-[#111111]/30 bg-[#FFFFFF]'
                                  )}
                                >
                                  {formState.cardMode === 'saved' && (
                                    <Check
                                      className="h-2.5 w-2.5"
                                      strokeWidth={2.5}
                                    />
                                  )}
                                </span>
                                <div>
                                  <p className="font-tabular text-[13px] font-medium text-[#111111]">
                                    {SAVED_MOCK_CARD.label}
                                  </p>
                                  <p className="font-tabular text-[11.5px] text-[#52525B]">
                                    Expires {SAVED_MOCK_CARD.expiry} · Saved card
                                  </p>
                                </div>
                              </div>
                              <CardNetworkBadge network={SAVED_MOCK_CARD.network} />
                            </button>

                            {formState.cardMode === 'saved' && (
                              <div className="mt-3 max-w-[160px] border-t border-[#111111]/[0.07] pt-3">
                                <label
                                  htmlFor={`${idPrefix}-saved-cvv`}
                                  className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                                >
                                  CVV
                                </label>
                                <input
                                  id={`${idPrefix}-saved-cvv`}
                                  type="password"
                                  inputMode="numeric"
                                  maxLength={3}
                                  disabled={isProcessing}
                                  value={formState.savedCardCvv}
                                  onChange={(e) => {
                                    onUpdateForm({
                                      savedCardCvv: stripNonDigits(
                                        e.target.value
                                      ).slice(0, 3),
                                    });
                                    onClearError('savedCardCvv');
                                  }}
                                  placeholder="•••"
                                  aria-invalid={Boolean(errors.savedCardCvv)}
                                  aria-describedby={
                                    errors.savedCardCvv
                                      ? `${idPrefix}-saved-cvv-err`
                                      : undefined
                                  }
                                  className={cn(
                                    'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] tracking-[0.2em] text-[#111111] disabled:bg-[#F4F4F5]',
                                    errors.savedCardCvv
                                      ? 'border-[#B91C1C]'
                                      : 'border-[#111111]/[0.14] focus:border-[#111111]'
                                  )}
                                />
                                {errors.savedCardCvv && (
                                  <p
                                    id={`${idPrefix}-saved-cvv-err`}
                                    role="alert"
                                    className="mt-1 text-[12px] text-[#B91C1C]"
                                  >
                                    {errors.savedCardCvv}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Use a New Card Option */}
                          <div
                            className={cn(
                              'rounded-md border p-3.5 transition-colors duration-150',
                              formState.cardMode === 'new'
                                ? 'border-[#111111] bg-[#FFFFFF]'
                                : 'border-[#111111]/[0.1] bg-[#FFFFFF] hover:border-[#111111]/[0.24]'
                            )}
                          >
                            <button
                              type="button"
                              role="radio"
                              aria-checked={formState.cardMode === 'new'}
                              disabled={isProcessing}
                              onClick={() => onUpdateForm({ cardMode: 'new' })}
                              className="flex min-h-[44px] w-full items-center gap-2.5 text-left"
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                                  formState.cardMode === 'new'
                                    ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                                    : 'border-[#111111]/30 bg-[#FFFFFF]'
                                )}
                              >
                                {formState.cardMode === 'new' && (
                                  <Check
                                    className="h-2.5 w-2.5"
                                    strokeWidth={2.5}
                                  />
                                )}
                              </span>
                              <span className="text-[13px] font-medium text-[#111111]">
                                Use a new card
                              </span>
                            </button>

                            {formState.cardMode === 'new' && (
                              <div className="mt-3.5 space-y-3.5 border-t border-[#111111]/[0.07] pt-3.5">
                                {/* Card Number with Live Detected BIN Network Badge */}
                                <div>
                                  <label
                                    htmlFor={`${idPrefix}-card-num`}
                                    className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                                  >
                                    Card Number
                                  </label>
                                  <div className="relative">
                                    <input
                                      id={`${idPrefix}-card-num`}
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="cc-number"
                                      disabled={isProcessing}
                                      value={formState.cardNumber}
                                      onChange={(e) => {
                                        onUpdateForm({
                                          cardNumber: formatCardNumber(
                                            e.target.value
                                          ),
                                        });
                                        onClearError('cardNumber');
                                      }}
                                      placeholder="4242 4242 4242 4242"
                                      aria-invalid={Boolean(errors.cardNumber)}
                                      aria-describedby={
                                        errors.cardNumber
                                          ? `${idPrefix}-card-num-err`
                                          : undefined
                                      }
                                      className={cn(
                                        'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] pr-28 pl-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/55 disabled:bg-[#F4F4F5]',
                                        errors.cardNumber
                                          ? 'border-[#B91C1C]'
                                          : 'border-[#111111]/[0.14] focus:border-[#111111]'
                                      )}
                                    />
                                    <div className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
                                      <CardNetworkBadge network={detectedNetwork} />
                                    </div>
                                  </div>
                                  {errors.cardNumber && (
                                    <p
                                      id={`${idPrefix}-card-num-err`}
                                      role="alert"
                                      className="mt-1 text-[12px] text-[#B91C1C]"
                                    >
                                      {errors.cardNumber}
                                    </p>
                                  )}
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  {/* Expiry MM/YY */}
                                  <div>
                                    <label
                                      htmlFor={`${idPrefix}-card-exp`}
                                      className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                                    >
                                      Expiry (MM/YY)
                                    </label>
                                    <input
                                      id={`${idPrefix}-card-exp`}
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="cc-exp"
                                      maxLength={5}
                                      disabled={isProcessing}
                                      value={formState.cardExpiry}
                                      onChange={(e) => {
                                        onUpdateForm({
                                          cardExpiry: formatCardExpiry(
                                            e.target.value
                                          ),
                                        });
                                        onClearError('cardExpiry');
                                      }}
                                      placeholder="08/28"
                                      aria-invalid={Boolean(errors.cardExpiry)}
                                      aria-describedby={
                                        errors.cardExpiry
                                          ? `${idPrefix}-card-exp-err`
                                          : undefined
                                      }
                                      className={cn(
                                        'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/55 disabled:bg-[#F4F4F5]',
                                        errors.cardExpiry
                                          ? 'border-[#B91C1C]'
                                          : 'border-[#111111]/[0.14] focus:border-[#111111]'
                                      )}
                                    />
                                    {errors.cardExpiry && (
                                      <p
                                        id={`${idPrefix}-card-exp-err`}
                                        role="alert"
                                        className="mt-1 text-[12px] text-[#B91C1C]"
                                      >
                                        {errors.cardExpiry}
                                      </p>
                                    )}
                                  </div>

                                  {/* CVV */}
                                  <div>
                                    <label
                                      htmlFor={`${idPrefix}-card-cvv`}
                                      className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                                    >
                                      CVV
                                    </label>
                                    <input
                                      id={`${idPrefix}-card-cvv`}
                                      type="password"
                                      inputMode="numeric"
                                      autoComplete="cc-csc"
                                      maxLength={3}
                                      disabled={isProcessing}
                                      value={formState.cardCvv}
                                      onChange={(e) => {
                                        onUpdateForm({
                                          cardCvv: stripNonDigits(
                                            e.target.value
                                          ).slice(0, 3),
                                        });
                                        onClearError('cardCvv');
                                      }}
                                      placeholder="123"
                                      aria-invalid={Boolean(errors.cardCvv)}
                                      aria-describedby={
                                        errors.cardCvv
                                          ? `${idPrefix}-card-cvv-err`
                                          : undefined
                                      }
                                      className={cn(
                                        'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] tracking-[0.18em] text-[#111111] placeholder:tracking-normal placeholder:text-[#52525B]/55 disabled:bg-[#F4F4F5]',
                                        errors.cardCvv
                                          ? 'border-[#B91C1C]'
                                          : 'border-[#111111]/[0.14] focus:border-[#111111]'
                                      )}
                                    />
                                    {errors.cardCvv && (
                                      <p
                                        id={`${idPrefix}-card-cvv-err`}
                                        role="alert"
                                        className="mt-1 text-[12px] text-[#B91C1C]"
                                      >
                                        {errors.cardCvv}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Cardholder Name */}
                                <div>
                                  <label
                                    htmlFor={`${idPrefix}-card-holder`}
                                    className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                                  >
                                    Cardholder Name
                                  </label>
                                  <input
                                    id={`${idPrefix}-card-holder`}
                                    type="text"
                                    autoComplete="cc-name"
                                    disabled={isProcessing}
                                    value={formState.cardHolderName}
                                    onChange={(e) => {
                                      onUpdateForm({
                                        cardHolderName: e.target.value,
                                      });
                                      onClearError('cardHolderName');
                                    }}
                                    placeholder="Aarav Mehta"
                                    aria-invalid={Boolean(errors.cardHolderName)}
                                    aria-describedby={
                                      errors.cardHolderName
                                        ? `${idPrefix}-card-holder-err`
                                        : undefined
                                    }
                                    className={cn(
                                      'h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/55 disabled:bg-[#F4F4F5]',
                                      errors.cardHolderName
                                        ? 'border-[#B91C1C]'
                                        : 'border-[#111111]/[0.14] focus:border-[#111111]'
                                    )}
                                  />
                                  {errors.cardHolderName && (
                                    <p
                                      id={`${idPrefix}-card-holder-err`}
                                      role="alert"
                                      className="mt-1 text-[12px] text-[#B91C1C]"
                                    >
                                      {errors.cardHolderName}
                                    </p>
                                  )}
                                </div>

                                <p className="text-[11.5px] text-[#52525B]">
                                  Card numbers and CVV are validated locally and
                                  never stored.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 3. NET BANKING PANEL */}
                      {method.id === 'NETBANKING' && (
                        <div className="space-y-3.5">
                          <div>
                            <p className="mb-2 text-[12px] font-medium text-[#52525B]">
                              Popular Indian banks
                            </p>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                              {POPULAR_BANKS.map((bank) => {
                                const active =
                                  formState.selectedBankId === bank.id;
                                return (
                                  <motion.button
                                    key={bank.id}
                                    type="button"
                                    disabled={isProcessing}
                                    whileTap={
                                      isProcessing ? undefined : { scale: 0.98 }
                                    }
                                    aria-pressed={active}
                                    onClick={() => {
                                      onUpdateForm({ selectedBankId: bank.id });
                                      onClearError('selectedBankId');
                                    }}
                                    className={cn(
                                      'flex min-h-[48px] items-center justify-center rounded-md border px-2 text-center text-[12.5px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
                                      active
                                        ? 'border-[#111111] bg-[#FFFFFF] text-[#111111] ring-1 ring-[#111111]/10'
                                        : 'border-[#111111]/[0.1] bg-[#FFFFFF] text-[#52525B] hover:border-[#111111]/[0.24] hover:bg-[#F7F7F8] hover:text-[#111111]'
                                    )}
                                  >
                                    {bank.shortName}
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor={`${idPrefix}-bank-select`}
                              className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                            >
                              All other banks
                            </label>
                            <div className="relative">
                              <select
                                id={`${idPrefix}-bank-select`}
                                disabled={isProcessing}
                                value={formState.selectedBankId}
                                onChange={(e) => {
                                  onUpdateForm({
                                    selectedBankId: e.target.value,
                                  });
                                  onClearError('selectedBankId');
                                }}
                                aria-invalid={Boolean(errors.selectedBankId)}
                                aria-describedby={
                                  errors.selectedBankId
                                    ? `${idPrefix}-bank-err`
                                    : undefined
                                }
                                className={cn(
                                  'h-11 w-full cursor-pointer appearance-none rounded-md border bg-[#FFFFFF] pr-9 pl-3 text-[13.5px] text-[#111111] disabled:cursor-not-allowed disabled:bg-[#F4F4F5]',
                                  errors.selectedBankId
                                    ? 'border-[#B91C1C]'
                                    : 'border-[#111111]/[0.14] hover:border-[#111111]/[0.28] focus:border-[#111111]'
                                )}
                              >
                                <option value="">Select your bank...</option>
                                {ALL_BANKS.map((bank) => (
                                  <option key={bank.id} value={bank.id}>
                                    {bank.name}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown
                                aria-hidden="true"
                                strokeWidth={1.5}
                                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#52525B]"
                              />
                            </div>
                            {errors.selectedBankId && (
                              <p
                                id={`${idPrefix}-bank-err`}
                                role="alert"
                                className="mt-1.5 text-[12px] text-[#B91C1C]"
                              >
                                {errors.selectedBankId}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 4. CASH ON DELIVERY PANEL */}
                      {method.id === 'COD' && codAllowed && (
                        <div className="rounded-md border border-[#111111]/[0.08] bg-[#FFFFFF] p-3.5 text-[13px] leading-relaxed text-[#52525B]">
                          Pay{' '}
                          <span className="font-tabular font-semibold text-[#111111]">
                            {formatInr(amountPayable)}
                          </span>{' '}
                          in cash or UPI upon delivery. No extra Cash on
                          Delivery handling fee applies on orders below ₹5,000.
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
