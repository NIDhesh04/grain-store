import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Heart, Trash2 } from 'lucide-react';
import { formatInr } from '../../domain/currency';
import type { CartItem, Product, ProductVariant } from '../../types/store';
import { QuantityStepper } from '../ui/QuantityStepper';

export interface BagItemRowProps {
  item: CartItem;
  product: Product;
  variant: ProductVariant;
  lineTotal: number;
  lineMrp: number;
  onUpdateQuantity: (lineKey: string, delta: number) => void;
  onChangeVariant: (oldLineKey: string, newVariantId: string) => void;
  onMoveToWishlist: (lineKey: string) => void;
  onRemove: (lineKey: string) => void;
}

export function BagItemRow({
  item,
  product,
  variant,
  lineTotal,
  lineMrp,
  onUpdateQuantity,
  onChangeVariant,
  onMoveToWishlist,
  onRemove,
}: BagItemRowProps) {
  const variantSelectId = useId();
  const [imgFailed, setImgFailed] = useState(false);

  const hasDiscount = lineMrp > lineTotal;
  const itemLabel = `${product.brand} ${product.name}`;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        x: -16,
        transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
      }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-4 transition-colors duration-200 hover:border-[#111111]/[0.2] sm:p-5"
    >
      <div className="flex gap-4">
        {/* 4:5 Inset Thumbnail Frame */}
        <div className="h-[106px] w-[84px] shrink-0 overflow-hidden rounded-md border border-[#111111]/[0.07] bg-[#EFECE4] sm:h-[124px] sm:w-[98px]">
          {imgFailed ? (
            <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
              <span className="font-tabular text-[9px] tracking-[0.08em] text-[#5C5A55] uppercase">
                {product.brand}
              </span>
            </div>
          ) : (
            <img
              src={product.images[0]}
              alt={`${itemLabel} — ${variant.label}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        {/* Item Metadata, Variant Switcher & Line Price */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-[0.09em] text-[#5C5A55] uppercase">
                {product.brand}
              </p>
              <h3 className="mt-0.5 text-[15px] leading-snug font-medium text-[#111111] sm:text-[16px]">
                {product.name}
              </h3>
              <p className="font-tabular mt-1 text-[12px] text-[#5C5A55]">
                {formatInr(variant.price)} each
              </p>
            </div>

            {/* Line Selling Price & Struck-Through Line MRP */}
            <div className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5">
              <motion.span
                key={lineTotal}
                initial={{ opacity: 0.6, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="font-tabular text-[16px] font-semibold text-[#111111]"
              >
                {formatInr(lineTotal)}
              </motion.span>
              {hasDiscount && (
                <span className="font-tabular text-[12px] text-[#5C5A55] line-through">
                  {formatInr(lineMrp)}
                </span>
              )}
            </div>
          </div>

          {/* Inline Variant Switcher */}
          <div className="mt-3 max-w-sm">
            <label
              htmlFor={variantSelectId}
              className="mb-1 block text-[11px] font-medium text-[#5C5A55]"
            >
              {variant.attributeName}
            </label>
            <div className="relative">
              <select
                id={variantSelectId}
                value={variant.id}
                onChange={(e) => onChangeVariant(item.lineKey, e.target.value)}
                className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-[#111111]/[0.12] bg-[#F7F5F0] pr-9 pl-3 text-[12.5px] font-medium text-[#111111] transition-colors duration-150 hover:border-[#111111]/[0.24] hover:bg-[#F2EFE9]"
              >
                {product.variants.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                    disabled={!option.inStock}
                  >
                    {option.label} — {formatInr(option.price)}
                    {!option.inStock ? ' (Out of stock)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#5C5A55]"
              />
            </div>
          </div>

          {/* Bottom Controls Row: Stepper + Move to Wishlist + Remove */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/[0.07] pt-3.5">
            <QuantityStepper
              quantity={item.quantity}
              itemLabel={itemLabel}
              onDecrement={() => onUpdateQuantity(item.lineKey, -1)}
              onIncrement={() => onUpdateQuantity(item.lineKey, 1)}
            />

            <div className="flex flex-wrap items-center gap-1 sm:gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onMoveToWishlist(item.lineKey)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-[#5C5A55] transition-colors duration-150 hover:bg-[#F2EFE9] hover:text-[#111111] whitespace-nowrap"
              >
                <Heart className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Move to wishlist</span>
              </motion.button>

              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-[#111111]/[0.12] sm:inline-block"
              />

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onRemove(item.lineKey)}
                aria-label={`Remove ${itemLabel} (${variant.label}) from bag`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-[#5C5A55] transition-colors duration-150 hover:bg-[#D9381E]/[0.08] hover:text-[#D9381E] whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Remove</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </motion.li>
  );
}
