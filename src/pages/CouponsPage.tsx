import { useId, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CouponCard } from '../components/coupons/CouponCard';
import { useToast } from '../components/ui/toastContext';
import { COUPONS } from '../data/coupons';
import { PRODUCTS } from '../data/products';
import { evaluateCoupons, validateManualCoupon } from '../domain/coupons';
import { formatInr } from '../domain/currency';
import { calculatePriceBreakdown } from '../domain/pricing';
import { cn } from '../lib/cn';
import { useStore } from '../store/useStore';

export function CouponsPage() {
  const inputId = useId();
  const errorId = useId();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const items = useStore((state) => state.items);
  const appliedCouponCode = useStore((state) => state.appliedCouponCode);
  const applyCoupon = useStore((state) => state.applyCoupon);

  const [manualCode, setManualCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sellingSubtotal = useMemo(
    () => calculatePriceBreakdown(items, PRODUCTS, null).sellingSubtotal,
    [items]
  );

  const { available: availableOffers, unavailable: unavailableOffers } = useMemo(
    () => evaluateCoupons(COUPONS, sellingSubtotal),
    [sellingSubtotal]
  );

  const handleManualSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateManualCoupon(
      manualCode,
      COUPONS,
      sellingSubtotal,
      appliedCouponCode
    );

    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    const result = applyCoupon(validation.coupon.code);
    if (!result.ok) {
      setErrorMessage(result.message ?? 'Unable to apply this coupon code.');
      return;
    }

    setErrorMessage(null);
    setManualCode('');
    pushToast({
      tone: 'success',
      message:
        result.message ??
        `${validation.coupon.code} applied — you saved ${formatInr(validation.discountAmount)}`,
    });
    navigate('/bag');
  };

  const handleCardApply = (code: string) => {
    const result = applyCoupon(code);
    if (!result.ok) {
      setErrorMessage(result.message ?? 'Unable to apply this coupon code.');
      return;
    }

    setErrorMessage(null);
    pushToast({
      tone: 'success',
      message: result.message ?? `Applied coupon ${code}`,
    });
    navigate('/bag');
  };

  const handleCardCopy = (code: string) => {
    pushToast({
      tone: 'info',
      message: `Copied ${code} to clipboard`,
    });
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      {/* Top Context Header */}
      <header className="border-b border-[#111111]/[0.09] pb-5">
        <button
          type="button"
          onClick={() => navigate('/bag')}
          className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg pr-3 text-[13px] font-medium text-[#5C5A55] transition-colors duration-150 hover:text-[#111111]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          <span>Back to Bag</span>
        </button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[34px] leading-[1.06] tracking-[-0.02em] text-[#111111] sm:text-[42px]">
              Coupons &amp; Offers
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[#5C5A55]">
              Select an archival offer or enter a promo code manually.
            </p>
          </div>

          <div className="font-tabular inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-[#111111]/[0.1] bg-[#FFFFFF] px-3.5 py-2 text-[12px] text-[#111111] sm:self-auto">
            <span className="text-[#5C5A55]">Bag Subtotal</span>
            <span aria-hidden="true" className="text-[#111111]/25">
              ·
            </span>
            <span className="font-semibold">{formatInr(sellingSubtotal)}</span>
          </div>
        </div>
      </header>

      {/* Manual Coupon Code Entry Bar */}
      <section aria-label="Enter coupon code manually" className="mt-6">
        <form onSubmit={handleManualSubmit} noValidate>
          <label
            htmlFor={inputId}
            className="mb-2 block text-[12px] font-medium tracking-[0.06em] text-[#5C5A55] uppercase"
          >
            Have a code?
          </label>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              id={inputId}
              type="text"
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value.toUpperCase());
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Enter coupon code, e.g. FILM15"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={errorMessage !== null}
              aria-describedby={errorMessage ? errorId : undefined}
              className={cn(
                'font-tabular h-12 flex-1 rounded-lg border bg-[#FFFFFF] px-4 text-[13.5px] tracking-[0.06em] text-[#111111] uppercase transition-colors duration-150 placeholder:font-sans placeholder:tracking-normal placeholder:normal-case placeholder:text-[#5C5A55]/75',
                errorMessage
                  ? 'border-[#D9381E] focus:border-[#D9381E]'
                  : 'border-[#111111]/[0.14] hover:border-[#111111]/[0.28] focus:border-[#111111]'
              )}
            />

            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-[#111111] px-7 text-[13.5px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626] whitespace-nowrap"
            >
              Apply
            </motion.button>
          </div>

          {errorMessage && (
            <p
              id={errorId}
              role="alert"
              aria-live="polite"
              className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-[#D9381E]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{errorMessage}</span>
            </p>
          )}
        </form>
      </section>

      {/* Section 1: Available for Your Bag */}
      <section aria-labelledby="available-offers-heading" className="mt-8">
        <div className="mb-3.5 flex items-baseline justify-between gap-4">
          <h2
            id="available-offers-heading"
            className="font-serif text-[26px] leading-tight tracking-[-0.015em] text-[#111111]"
          >
            Available for Your Bag
          </h2>
          <span className="font-tabular text-[11.5px] text-[#5C5A55]">
            {availableOffers.length}{' '}
            {availableOffers.length === 1 ? 'offer' : 'offers'}
          </span>
        </div>

        {availableOffers.length === 0 ? (
          <div className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] px-5 py-6 text-[13.5px] text-[#5C5A55]">
            {sellingSubtotal === 0
              ? 'Add film rolls, cameras, or accessories to your bag to unlock archival offers.'
              : 'No offers are unlocked at your current subtotal yet. Check the offers below to see how much more unlocks savings.'}
          </div>
        ) : (
          <div className="space-y-3.5">
            {availableOffers.map((evaluation) => (
              <CouponCard
                key={evaluation.coupon.code}
                evaluation={evaluation}
                isApplied={appliedCouponCode === evaluation.coupon.code}
                onApply={handleCardApply}
                onCopied={handleCardCopy}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Unavailable */}
      {unavailableOffers.length > 0 && (
        <section aria-labelledby="unavailable-offers-heading" className="mt-9">
          <div className="mb-3.5 flex items-baseline justify-between gap-4">
            <h2
              id="unavailable-offers-heading"
              className="font-serif text-[24px] leading-tight tracking-[-0.015em] text-[#5C5A55]"
            >
              Unavailable
            </h2>
            <span className="font-tabular text-[11.5px] text-[#5C5A55]">
              {unavailableOffers.length}{' '}
              {unavailableOffers.length === 1 ? 'offer' : 'offers'}
            </span>
          </div>

          <div className="space-y-3.5">
            {unavailableOffers.map((evaluation) => (
              <CouponCard
                key={evaluation.coupon.code}
                evaluation={evaluation}
                isApplied={false}
                onApply={handleCardApply}
                onCopied={handleCardCopy}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
