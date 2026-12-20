import { useRef, useState, type TouchEvent } from 'react';
import { motion } from 'framer-motion';
import { Heart, Plus } from 'lucide-react';
import { getDefaultVariant } from '../../domain/catalog';
import { formatInr, getDiscountPercent } from '../../domain/currency';
import { cn } from '../../lib/cn';
import type { Product, ProductVariant } from '../../types/store';

export interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenVariants: (product: Product) => void;
}

const cardMotionVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
};

function getDisplayVariant(product: Product): ProductVariant {
  const inStock = product.variants.filter((v) => v.inStock);
  const pool = inStock.length > 0 ? inStock : product.variants;
  return pool.reduce(
    (lowest, curr) => (curr.price < lowest.price ? curr : lowest),
    getDefaultVariant(product)
  );
}

function formatVariantCountLabel(variants: readonly ProductVariant[]): string {
  const count = variants.length;
  const rawAttr = (variants[0]?.attributeName || 'Option').toLowerCase();
  if (count === 1) return `1 ${rawAttr}`;
  if (rawAttr.endsWith('y') && !/[aeiou]y$/.test(rawAttr)) {
    return `${count} ${rawAttr.slice(0, -1)}ies`;
  }
  if (rawAttr.endsWith('sh') || rawAttr.endsWith('ch') || rawAttr.endsWith('s')) {
    return `${count} ${rawAttr}es`;
  }
  return `${count} ${rawAttr}s`;
}

function ImageFallbackPlate({ brand, name }: { brand: string; name: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#EFECE4] p-6 text-center">
      <svg
        width="36"
        height="28"
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
        className="mb-3 text-[#5C5A55]/70"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="26"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <circle cx="18" cy="14" r="6" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="18" cy="14" r="2" fill="#D9381E" />
      </svg>
      <span className="font-tabular text-[10px] tracking-[0.1em] text-[#5C5A55] uppercase">
        {brand}
      </span>
      <span className="mt-1 font-serif text-[18px] leading-tight text-[#111111]">
        {name}
      </span>
    </div>
  );
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenVariants,
}: ProductCardProps) {
  const [activeImageIndex, setActiveImageIndex] = useState<0 | 1>(0);
  const [isHovered, setIsHovered] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const primaryVariant = getDisplayVariant(product);
  const discountPct = getDiscountPercent(primaryVariant.mrp, primaryVariant.price);
  const inStock = product.variants.some((variant) => variant.inStock);
  const variantCountText = formatVariantCountLabel(product.variants);

  const showingIndex: 0 | 1 = isHovered ? 1 : activeImageIndex;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    if (Math.abs(deltaX) > 36) {
      setActiveImageIndex((prev) => (prev === 0 ? 1 : 0));
    }
    touchStartX.current = null;
  };

  return (
    <motion.article
      variants={cardMotionVariants}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] transition-colors duration-200 hover:border-[#111111]/[0.24]"
    >
      {/* 4:5 Photographic Frame */}
      <div
        className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFECE4]"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          onClick={() => onOpenVariants(product)}
          aria-label={`Inspect options for ${product.brand} ${product.name}`}
          className="relative block h-full w-full cursor-pointer text-left focus-visible:outline-offset-[-2px]"
        >
          {/* Primary Image */}
          {failedImages[0] ? (
            <ImageFallbackPlate brand={product.brand} name={product.name} />
          ) : (
            <img
              src={product.images[0]}
              alt={`${product.brand} ${product.name} studio photograph`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setFailedImages((prev) => ({ ...prev, 0: true }))}
              className={cn(
                'h-full w-full object-cover transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                showingIndex === 1
                  ? 'scale-[1.02] opacity-0'
                  : 'scale-100 opacity-100'
              )}
            />
          )}

          {/* Secondary Hover / Swipe View */}
          {!failedImages[1] && (
            <img
              src={product.images[1]}
              alt={`${product.brand} ${product.name} alternate view`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setFailedImages((prev) => ({ ...prev, 1: true }))}
              className={cn(
                'absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                showingIndex === 1 ? 'opacity-100' : 'opacity-0'
              )}
            />
          )}
        </button>

        {/* Top-Left Monospace Micro-Badge: Discount or Sold Out */}
        {(!inStock || discountPct > 0) && (
          <span
            className={cn(
              'font-tabular pointer-events-none absolute top-3 left-3 rounded px-2 py-0.5 text-[11px] font-medium tracking-[0.02em]',
              !inStock
                ? 'bg-[#111111]/85 text-[#F7F5F0]'
                : 'border border-[#D9381E]/20 bg-[#FFFFFF]/92 text-[#D9381E] backdrop-blur-xs'
            )}
          >
            {!inStock ? 'SOLD OUT' : `-${discountPct}%`}
          </span>
        )}

        {/* Top-Right Wishlist Toggle (44x44 hit target) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.brand} ${product.name} from wishlist`
              : `Add ${product.brand} ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className="absolute top-1.5 right-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#111111] transition-colors duration-150 hover:bg-[#FFFFFF]/80"
        >
          <span
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full border transition-colors duration-150',
              isWishlisted
                ? 'border-[#D9381E]/25 bg-[#FFFFFF]/95 text-[#D9381E]'
                : 'border-[#111111]/[0.09] bg-[#FFFFFF]/88 text-[#111111] group-hover:bg-[#FFFFFF]'
            )}
          >
            <Heart
              className="h-4 w-4"
              strokeWidth={1.5}
              fill={isWishlisted ? '#D9381E' : 'none'}
            />
          </span>
        </motion.button>

        {/* Tactile Image Indicator Dots (44x44 touch target around crisp visual dot) */}
        <div
          role="group"
          className="absolute inset-x-0 bottom-0 flex items-center justify-center"
          aria-label="Product image view"
        >
          {([0, 1] as const).map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveImageIndex(idx);
              }}
              aria-label={idx === 0 ? 'Show primary photo' : 'Show alternate view'}
              aria-pressed={showingIndex === idx}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full"
            >
              <span
                className={cn(
                  'h-1.5 rounded-full transition-all duration-200',
                  showingIndex === idx
                    ? 'w-4 bg-[#111111]'
                    : 'w-1.5 bg-[#111111]/30 hover:bg-[#111111]/60'
                )}
              />
            </button>
          ))}
        </div>
      </div>

      {/* 3-Row Editorial Metadata Footer */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-medium tracking-[0.09em] text-[#5C5A55] uppercase">
            {product.brand}
          </span>
          <span className="font-tabular shrink-0 truncate text-[10.5px] text-[#5C5A55]">
            {primaryVariant.label.split('·')[0]?.trim()}
          </span>
        </div>

        <h3 className="mt-1 line-clamp-2 text-[15px] leading-snug font-medium text-[#111111]">
          <button
            type="button"
            onClick={() => onOpenVariants(product)}
            className="text-left transition-colors duration-150 hover:text-[#D9381E]"
          >
            {product.name}
          </button>
        </h3>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2 border-t border-[#111111]/[0.07] pt-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-tabular text-[15px] font-medium text-[#111111]">
                  {formatInr(primaryVariant.price)}
                </span>
                {primaryVariant.mrp > primaryVariant.price && (
                  <span className="font-tabular text-[12px] text-[#5C5A55] line-through">
                    {formatInr(primaryVariant.mrp)}
                  </span>
                )}
              </div>
              <p className="font-tabular mt-0.5 text-[11px] text-[#5C5A55]">
                {variantCountText}
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onOpenVariants(product)}
              className={cn(
                'inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border px-3 text-[12px] font-medium transition-colors duration-150 whitespace-nowrap',
                inStock
                  ? 'border-[#111111]/[0.14] bg-[#FFFFFF] text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF]'
                  : 'border-[#111111]/[0.09] bg-[#F2EFE9] text-[#5C5A55] hover:border-[#111111]/[0.2]'
              )}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{inStock ? 'Select' : 'View'}</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
