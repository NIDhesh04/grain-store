import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, X } from 'lucide-react';
import type { ToastMessage } from './toastContext';

export type { ToastMessage } from './toastContext';

export interface ToastHostProps {
  toasts: readonly ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2.5 md:inset-x-auto md:right-6 md:bottom-6 md:w-[390px]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            role="status"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex items-center gap-3 rounded-lg border border-[#111111]/[0.14] bg-[#FFFFFF] py-2.5 pr-2 pl-3.5 shadow-[0_8px_24px_rgba(17,17,17,0.08)]"
          >
            <span
              aria-hidden="true"
              className={
                toast.tone === 'info'
                  ? 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFECE4] text-[#111111]'
                  : 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D9381E]/10 text-[#D9381E]'
              }
            >
              {toast.tone === 'info' ? (
                <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
              )}
            </span>

            <p className="min-w-0 flex-1 text-[13px] leading-snug text-[#111111]">
              {toast.message}
            </p>

            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss(toast.id);
                }}
                className="min-h-[44px] shrink-0 rounded-md px-2.5 text-[12px] font-medium text-[#D9381E] transition-colors duration-150 hover:bg-[#D9381E]/[0.08] whitespace-nowrap"
              >
                {toast.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#5C5A55] transition-colors duration-150 hover:bg-[#EFECE4] hover:text-[#111111]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
