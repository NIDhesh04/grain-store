import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Printer, Share2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ReceiptCard } from '../components/success/ReceiptCard';
import { useToast } from '../components/ui/toastContext';
import { useStore } from '../store/useStore';

export function SuccessPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const snapshot = useStore((state) => state.lastOrder);
  const clearBag = useStore((state) => state.clearBag);

  const [sharedCopied, setSharedCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!snapshot) {
    return null;
  }

  const handlePrint = () => {
    window.print();
  };

  const handleShareOrderId = async () => {
    const shareText = `GRAIN Order ${snapshot.orderId} confirmed — Est. delivery ${snapshot.estimatedDeliveryDate}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // Clipboard may be restricted in non-secure contexts
    }
    setSharedCopied(true);
    pushToast({
      tone: 'info',
      message: `Copied order reference ${snapshot.orderId}`,
    });
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setSharedCopied(false), 1800);
  };

  const handleContinueShopping = () => {
    clearBag();
    navigate('/');
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-10 pb-12 sm:px-6 sm:pt-12 lg:px-8">
      {/* Animated Confirmation Header */}
      <header className="mb-8 flex flex-col items-center text-center">
        <div
          key={snapshot.orderId}
          className="relative mb-5 flex h-16 w-16 items-center justify-center"
        >
          {/* Expanding emerald confirmation halo ripple */}
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{
              scale: [0.85, 1.05, 1.52],
              opacity: [0, 0.45, 0],
            }}
            transition={{
              duration: 0.95,
              delay: 0.28,
              times: [0, 0.25, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#15803D]"
          />

          {/* Main circular badge: draws ring -> fills solid emerald -> settles to calm neutral */}
          <motion.div
            initial={{ scale: 0.82, opacity: 0 }}
            animate={{
              scale: [0.82, 1.06, 1, 1],
              opacity: 1,
            }}
            transition={{
              duration: 0.65,
              times: [0, 0.55, 0.82, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative flex h-16 w-16 items-center justify-center"
          >
            <svg
              width="64"
              height="64"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="h-16 w-16"
            >
              <motion.circle
                cx="32"
                cy="32"
                r="29"
                initial={{ fill: '#15803D', fillOpacity: 0 }}
                animate={{
                  fill: ['#15803D', '#15803D', '#15803D', '#FFFFFF'],
                  fillOpacity: [0, 1, 1, 1],
                }}
                transition={{
                  duration: 2.05,
                  times: [0, 0.18, 0.68, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
              />

              <motion.circle
                cx="32"
                cy="32"
                r="29"
                strokeWidth="2"
                initial={{ pathLength: 0, stroke: '#15803D', strokeOpacity: 1 }}
                animate={{
                  pathLength: [0, 1, 1, 1],
                  stroke: ['#15803D', '#15803D', '#15803D', '#111111'],
                  strokeOpacity: [1, 1, 1, 0.16],
                }}
                transition={{
                  duration: 2.05,
                  times: [0, 0.22, 0.68, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
              />

              <motion.path
                d="M21 33L28.5 40.5L43.5 24.5"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, stroke: '#FFFFFF' }}
                animate={{
                  pathLength: [0, 0, 1, 1, 1],
                  stroke: [
                    '#FFFFFF',
                    '#FFFFFF',
                    '#FFFFFF',
                    '#FFFFFF',
                    '#111111',
                  ],
                }}
                transition={{
                  duration: 2.05,
                  times: [0, 0.18, 0.42, 0.68, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </svg>
          </motion.div>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="font-serif text-[36px] leading-[1.08] tracking-[-0.02em] text-[#111111] sm:text-[44px]"
        >
          Order Confirmed
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="mt-2.5 max-w-md text-[14px] leading-relaxed text-[#52525B]"
        >
          Thank you — your film and gear are queued for dispatch from Jaipur.
        </motion.p>
      </header>

      {/* Archival Dispatch Receipt Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <ReceiptCard snapshot={snapshot} />
      </motion.div>

      {/* Footer Action Buttons (Hidden on Print) */}
      <div className="no-print mx-auto mt-7 flex w-full max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handlePrint}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md border border-[#111111]/[0.14] bg-[#FFFFFF] px-4 text-[13.5px] font-medium text-[#111111] transition-colors duration-150 hover:border-[#111111]/[0.3] hover:bg-[#F7F7F8] whitespace-nowrap"
          >
            <Printer className="h-4 w-4" strokeWidth={1.5} />
            <span>Download / Print Receipt</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleShareOrderId}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md border border-[#111111]/[0.12] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#52525B] transition-colors duration-150 hover:border-[#111111]/[0.26] hover:bg-[#F7F7F8] hover:text-[#111111] whitespace-nowrap"
          >
            {sharedCopied ? (
              <>
                <Check className="h-4 w-4 text-[#15803D]" strokeWidth={1.75} />
                <span className="text-[#15803D]">Order ID Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" strokeWidth={1.5} />
                <span>Copy Order Ref</span>
              </>
            )}
          </motion.button>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={handleContinueShopping}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-[#111111] px-6 text-[14px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626] whitespace-nowrap"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
        </motion.button>
      </div>
    </div>
  );
}
