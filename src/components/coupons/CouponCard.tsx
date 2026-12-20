import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Copy, Lock } from 'lucide-react';
import { formatCouponDate } from '../../domain/coupons';
import { formatInr } from '../../domain/currency';
import { cn } from '../../lib/cn';
import type { CouponEvaluation } from '../../types/store';

export interface CouponCardProps {
  evaluation: CouponEvaluation;
  isApplied: boolean;
  onApply: (code: string) => void;
}

export function CouponCard({ evaluation, isApplied, onApply }: CouponCardProps) {
  const { coupon, isEligible, discountAmount, unavailableReason, isBestOffer } =
    evaluation;

  const [termsOpen, setTermsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(coupon.code);
      }
    } catch {
      // Clipboard API may be restricted in non-secure contexts; still confirm copy state cleanly
    }
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
  };

  const formattedExpiry = formatCouponDate(coupon.expiresAt);

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-lg border transition-colors duration-200',
        isEligible
          ? isApplied
            ? 'border-[#15803D]/40 bg-[#FFFFFF]'
            : 'border-[#111111]/[0.11] bg-[#FFFFFF] hover:border-[#111111]/[0.26]'
          : 'border-dashed border-[#111111]/[0.16] bg-[#EFECE4]/60 opacity-80'
      )}
    >
      {/* Subtle 2px top accent hairline on Best Offer */}
      {isEligible && isBestOffer && (
        <div aria-hidden="true" className="h-[2px] w-full bg-[#D9381E]" />
      )}

      {/* Top Ticket Stub: Monospace Code + Copy + Best Offer / Applied Status */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'font-tabular inline-flex items-center rounded border px-2.5 py-1 text-[13px] font-semibold tracking-[0.08em]',
              isEligible
                ? 'border-[#111111]/[0.16] bg-[#F7F5F0] text-[#111111]'
                : 'border-[#111111]/[0.12] bg-[#EFECE4] text-[#5C5A55]'
            )}
          >
            {coupon.code}
          </span>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleCopy}
            aria-label={`Copy coupon code ${coupon.code}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#111111]/[0.09] bg-[#FFFFFF] px-2.5 text-[11.5px] font-medium text-[#5C5A55] transition-colors duration-150 hover:border-[#111111]/[0.22] hover:bg-[#F2EFE9] hover:text-[#111111] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#15803D]" strokeWidth={1.75} />
                <span className="text-[#15803D]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Copy</span>
              </>
            )}
          </motion.button>

          {isEligible && isBestOffer && (
            <span className="font-tabular rounded bg-[#D9381E]/10 px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.08em] text-[#D9381E] uppercase">
              BEST OFFER
            </span>
          )}
        </div>

        {/* Apply / Applied / Locked Action */}
        <div className="shrink-0">
          {isApplied ? (
            <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#15803D]/25 bg-[#ECFDF5] px-4 text-[13px] font-medium text-[#15803D] whitespace-nowrap">
              <Check className="h-4 w-4" strokeWidth={1.75} />
              <span>Applied</span>
            </span>
          ) : (
            <motion.button
              type="button"
              whileTap={isEligible ? { scale: 0.98 } : undefined}
              disabled={!isEligible}
              onClick={() => onApply(coupon.code)}
              className={cn(
                'inline-flex min-h-[44px] items-center justify-center rounded-lg px-5 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap',
                isEligible
                  ? isBestOffer
                    ? 'bg-[#D9381E] text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#BF2E16]'
                    : 'bg-[#111111] text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:bg-[#262626]'
                  : 'cursor-not-allowed border border-[#111111]/[0.1] bg-[#EFECE4] text-[#5C5A55]'
              )}
            >
              Apply
            </motion.button>
          )}
        </div>
      </div>

      {/* Physical Perforation Divider with subtle side cutouts */}
      <div className="relative flex items-center" aria-hidden="true">
        <span className="-ml-2 h-4 w-4 shrink-0 rounded-full border border-[#111111]/[0.11] bg-[#F7F5F0]" />
        <div className="w-full border-t border-dashed border-[#111111]/[0.16]" />
        <span className="-mr-2 h-4 w-4 shrink-0 rounded-full border border-[#111111]/[0.11] bg-[#F7F5F0]" />
      </div>

      {/* Offer Body */}
      <div className="px-4 pt-3.5 pb-4 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[16px] font-semibold text-[#111111]">
            {coupon.title}
          </h3>

          {isEligible && discountAmount > 0 && (
            <span className="font-tabular text-[12.5px] font-medium text-[#15803D]">
              Save {formatInr(discountAmount)} on this order
            </span>
          )}
        </div>

        <p className="mt-1 text-[13px] leading-relaxed text-[#5C5A55]">
          {coupon.description}
        </p>

        {/* Unavailable Reason Callout */}
        {!isEligible && unavailableReason && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#111111]/[0.12] bg-[#FFFFFF]/80 px-2.5 py-1 text-[12px] font-medium text-[#111111]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#5C5A55]" strokeWidth={1.5} />
            <span>{unavailableReason}</span>
          </div>
        )}

        {/* Metadata Strip + Expandable Terms Trigger */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#111111]/[0.07] pt-3">
          <div className="font-tabular flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#5C5A55]">
            <span>Min. {formatInr(coupon.minOrder)}</span>
            {coupon.type === 'PERCENT' && typeof coupon.maxDiscount === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Cap {formatInr(coupon.maxDiscount)}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Expires {formattedExpiry}</span>
          </div>

          <button
            type="button"
            aria-expanded={termsOpen}
            onClick={() => setTermsOpen((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-[12px] font-medium text-[#5C5A55] transition-colors duration-150 hover:bg-[#F2EFE9] hover:text-[#111111] whitespace-nowrap"
          >
            <span>{termsOpen ? 'Hide terms' : 'View terms'}</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-200',
                termsOpen && 'rotate-180'
              )}
              strokeWidth={1.5}
            />
          </button>
        </div>

        {/* Smooth Expandable Terms Accordion */}
        <AnimatePresence initial={false}>
          {termsOpen && (
            <motion.div
              key="terms"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <ul className="mt-3 space-y-1.5 border-t border-[#111111]/[0.07] pt-3 text-[12px] leading-relaxed text-[#5C5A55]">
                {coupon.terms.map((term, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="font-tabular mt-0.5 text-[10px] text-[#5C5A55]/80"
                    >
                      0{idx + 1}.
                    </span>
                    <span>{term}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </article>
  );
}
