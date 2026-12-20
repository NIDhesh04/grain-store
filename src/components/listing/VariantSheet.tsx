import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  X,
  XCircle,
} from 'lucide-react';
import { getDefaultVariant } from '../../domain/catalog';
import { formatInr, getDiscountPercent } from '../../domain/currency';
import { cn } from '../../lib/cn';
import { useStore } from '../../store/useStore';
import type { Product, ProductVariant } from '../../types/store';

const MIN_ITEM_QTY = 1;
const MAX_ITEM_QTY = 10;

export interface VariantSheetProps {
  product: Product | null;
  onClose: () => void;
  onAdded?: (product: Product, variant: ProductVariant, quantity: number) => void;
}

function getInitialVariant(product: Product): ProductVariant {
  const inStock = product.variants.filter((v) => v.inStock);
  const pool = inStock.length > 0 ? inStock : product.variants;
  return pool.reduce(
    (lowest, curr) => (curr.price < lowest.price ? curr : lowest),
    getDefaultVariant(product)
  );
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px)').matches
      : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isDesktop;
}

interface VariantSheetDialogProps {
  product: Product;
  onClose: () => void;
  onAdded?: (product: Product, variant: ProductVariant, quantity: number) => void;
}

function VariantSheetDialog({
  product,
  onClose,
  onAdded,
}: VariantSheetDialogProps) {
  const titleId = useId();
  const isDesktop = useIsDesktop();
  const addToBag = useStore((s) => s.addToBag);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => getInitialVariant(product).id
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [thumbError, setThumbError] = useState<boolean>(false);

  // Body scroll lock, Escape handling, focus trap, and focus restoration
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (!panelRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [onClose]);

  const selectedVariant = useMemo(() => {
    return (
      product.variants.find((v) => v.id === selectedVariantId) ??
      getInitialVariant(product)
    );
  }, [product, selectedVariantId]);

  const groupedVariants = useMemo(() => {
    const map = new Map<string, ProductVariant[]>();
    for (const variant of product.variants) {
      const list = map.get(variant.attributeName) ?? [];
      list.push(variant);
      map.set(variant.attributeName, list);
    }
    return Array.from(map.entries());
  }, [product]);

  const discountPct = getDiscountPercent(
    selectedVariant.mrp,
    selectedVariant.price
  );
  const liveLineTotal = selectedVariant.price * quantity;

  const handleConfirmAddToBag = () => {
    if (!selectedVariant.inStock) return;
    addToBag(product.id, selectedVariant.id, quantity);
    onAdded?.(product, selectedVariant, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#111111]/45 backdrop-blur-[3px]"
      />

      {/* Responsive Sheet (Mobile Bottom Sheet / Desktop Centered Modal) */}
      <motion.div
        ref={panelRef}
        initial={
          isDesktop
            ? { opacity: 0, scale: 0.96, y: 12 }
            : { opacity: 0.9, y: '100%' }
        }
        animate={
          isDesktop ? { opacity: 1, scale: 1, y: 0 } : { opacity: 1, y: 0 }
        }
        exit={
          isDesktop
            ? { opacity: 0, scale: 0.97, y: 8 }
            : { opacity: 0.9, y: '100%' }
        }
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className={cn(
          'relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden border border-[#111111]/[0.12] bg-[#FFFFFF] shadow-[0_24px_60px_rgba(17,17,17,0.18)]',
          isDesktop ? 'max-w-lg rounded-xl' : 'rounded-t-2xl'
        )}
      >
        {/* Mobile Drag Handle Bar */}
        {!isDesktop && (
          <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-[#111111]/15" />
          </div>
        )}

        {/* Header: Thumbnail + Brand/Title + Close */}
        <div className="flex items-start gap-3.5 border-b border-[#111111]/[0.09] px-4 pt-4 pb-4 sm:px-6">
          <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md border border-[#111111]/[0.08] bg-[#EFECE4]">
            {thumbError ? (
              <div className="flex h-full w-full items-center justify-center font-serif text-[13px] text-[#5C5A55]">
                {product.brand.slice(0, 3)}
              </div>
            ) : (
              <img
                src={product.images[0]}
                alt={`${product.brand} ${product.name}`}
                referrerPolicy="no-referrer"
                onError={() => setThumbError(true)}
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="min-w-0 flex-1 pr-2">
            <p className="text-[11px] font-medium tracking-[0.09em] text-[#5C5A55] uppercase">
              {product.brand} · {product.category}
            </p>
            <h2
              id={titleId}
              className="mt-0.5 font-serif text-[23px] leading-tight tracking-[-0.015em] text-[#111111] sm:text-[25px]"
            >
              {product.name}
            </h2>
            <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#5C5A55]">
              {product.shortDescription}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close variant picker"
            className="-mt-1 -mr-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#5C5A55] transition-colors duration-150 hover:bg-[#EFECE4] hover:text-[#111111]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Scrollable Body: Price + Stock + Variant Tiles */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          {/* Live Price & Stock Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#111111]/[0.07] bg-[#F7F5F0] px-4 py-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-tabular text-[22px] font-medium text-[#111111]">
                {formatInr(selectedVariant.price)}
              </span>
              {selectedVariant.mrp > selectedVariant.price && (
                <span className="font-tabular text-[13px] text-[#5C5A55] line-through">
                  {formatInr(selectedVariant.mrp)}
                </span>
              )}
              {discountPct > 0 && (
                <span className="font-tabular rounded bg-[#D9381E]/10 px-1.5 py-0.5 text-[11px] font-medium text-[#D9381E]">
                  -{discountPct}%
                </span>
              )}
            </div>

            <div
              className={cn(
                'inline-flex items-center gap-1.5 text-[12px] font-medium',
                selectedVariant.inStock ? 'text-[#111111]' : 'text-[#D9381E]'
              )}
            >
              {selectedVariant.inStock ? (
                <>
                  <CheckCircle2
                    className="h-4 w-4 text-[#2E6F40]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>In stock · Ships in 24h</span>
                </>
              ) : (
                <>
                  <XCircle
                    className="h-4 w-4 text-[#D9381E]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Out of stock</span>
                </>
              )}
            </div>
          </div>

          {/* Variant Option Groups */}
          {groupedVariants.map(([attributeName, variants]) => (
            <fieldset key={attributeName} className="space-y-2.5">
              <legend className="flex w-full items-center justify-between text-[12px] font-medium text-[#111111]">
                <span>Select {attributeName}</span>
                <span className="font-tabular text-[11px] font-normal text-[#5C5A55]">
                  {variants.length}{' '}
                  {variants.length === 1 ? 'option' : 'options'}
                </span>
              </legend>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  const isDisabled = !variant.inStock;

                  return (
                    <motion.button
                      key={variant.id}
                      type="button"
                      disabled={isDisabled}
                      whileTap={isDisabled ? undefined : { scale: 0.98 }}
                      onClick={() => setSelectedVariantId(variant.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'relative flex min-h-[56px] flex-col items-start justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors duration-150',
                        isDisabled
                          ? 'cursor-not-allowed border-[#111111]/[0.07] bg-[#F7F5F0] opacity-55'
                          : isSelected
                            ? 'border-[#111111] bg-[#FFFFFF] ring-1 ring-[#111111]'
                            : 'border-[#111111]/[0.12] bg-[#FFFFFF] hover:border-[#111111]/[0.28] hover:bg-[#F2EFE9]'
                      )}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <span
                          className={cn(
                            'text-[13px] leading-snug font-medium text-[#111111]',
                            isDisabled && 'text-[#5C5A55] line-through'
                          )}
                        >
                          {variant.label}
                        </span>
                        {isSelected && !isDisabled && (
                          <span
                            aria-hidden="true"
                            className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
                          >
                            <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex w-full items-center justify-between gap-2">
                        <span className="font-tabular text-[12px] text-[#5C5A55]">
                          {formatInr(variant.price)}
                        </span>
                        {isDisabled && (
                          <span className="font-tabular text-[10px] tracking-[0.06em] text-[#5C5A55] uppercase">
                            Sold out
                          </span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        {/* Footer: Quantity Stepper + Live Total Primary Vermilion CTA */}
        <div className="border-t border-[#111111]/[0.09] bg-[#F7F5F0] px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Inline Quantity Stepper (1 to 10) */}
            <div
              role="group"
              aria-label="Quantity"
              className="inline-flex h-12 shrink-0 items-center rounded-lg border border-[#111111]/[0.12] bg-[#FFFFFF]"
            >
              <button
                type="button"
                disabled={quantity <= MIN_ITEM_QTY || !selectedVariant.inStock}
                onClick={() =>
                  setQuantity((q) => Math.max(MIN_ITEM_QTY, q - 1))
                }
                aria-label="Decrease quantity"
                className="inline-flex h-11 w-11 items-center justify-center rounded-l-lg text-[#111111] transition-colors duration-150 hover:bg-[#F2EFE9] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus className="h-4 w-4" strokeWidth={1.5} />
              </button>

              <span
                aria-live="polite"
                className="font-tabular min-w-[28px] text-center text-[14px] font-medium text-[#111111] sm:min-w-[32px]"
              >
                {quantity}
              </span>

              <button
                type="button"
                disabled={quantity >= MAX_ITEM_QTY || !selectedVariant.inStock}
                onClick={() =>
                  setQuantity((q) => Math.min(MAX_ITEM_QTY, q + 1))
                }
                aria-label="Increase quantity"
                className="inline-flex h-11 w-11 items-center justify-center rounded-r-lg text-[#111111] transition-colors duration-150 hover:bg-[#F2EFE9] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Primary Add to Bag Confirmation CTA */}
            <motion.button
              type="button"
              whileTap={selectedVariant.inStock ? { scale: 0.98 } : undefined}
              disabled={!selectedVariant.inStock}
              onClick={handleConfirmAddToBag}
              className={cn(
                'inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap sm:gap-2 sm:px-4 sm:text-[14px]',
                selectedVariant.inStock
                  ? 'bg-[#D9381E] text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#BF2E16]'
                  : 'cursor-not-allowed bg-[#111111]/20 text-[#5C5A55]'
              )}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>
                {selectedVariant.inStock ? 'Add to Bag' : 'Out of Stock'}
              </span>
              {selectedVariant.inStock && (
                <>
                  <span aria-hidden="true" className="opacity-60">
                    ·
                  </span>
                  <span className="font-tabular">
                    {formatInr(liveLineTotal)}
                  </span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function VariantSheet({ product, onClose, onAdded }: VariantSheetProps) {
  return (
    <AnimatePresence>
      {product && (
        <VariantSheetDialog
          key={product.id}
          product={product}
          onClose={onClose}
          onAdded={onAdded}
        />
      )}
    </AnimatePresence>
  );
}
