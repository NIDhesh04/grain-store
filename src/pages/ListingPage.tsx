import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FilterSortBar,
  type CategoryFilter,
  type ListingFilterState,
  type PriceRangePreset,
} from '../components/listing/FilterSortBar';
import { ProductCard } from '../components/listing/ProductCard';
import { VariantSheet } from '../components/listing/VariantSheet';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/SkeletonCard';
import { useToast } from '../components/ui/toastContext';
import { PRODUCTS } from '../data/products';
import { queryCatalog, type SortOption } from '../domain/catalog';
import { useStore } from '../store/useStore';
import type { Product, ProductVariant } from '../types/store';

const HYDRATION_MS = 450;

const gridContainerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
    },
  },
};

function resolvePriceBounds(preset: PriceRangePreset): {
  minPrice: number | null;
  maxPrice: number | null;
} {
  switch (preset) {
    case 'under-1000':
      return { minPrice: null, maxPrice: 999 };
    case '1000-3000':
      return { minPrice: 1000, maxPrice: 3000 };
    case 'above-3000':
      return { minPrice: 3001, maxPrice: null };
    case 'all':
    default:
      return { minPrice: null, maxPrice: null };
  }
}

export function ListingPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { pushToast } = useToast();

  const wishlistIds = useStore((state) => state.wishlistIds);
  const toggleWishlist = useStore((state) => state.toggleWishlist);

  const [isLoading, setIsLoading] = useState(true);
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [priceRange, setPriceRange] = useState<PriceRangePreset>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const loadingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    loadingTimerRef.current = window.setTimeout(() => {
      setIsLoading(false);
    }, HYDRATION_MS);
    return () => {
      if (loadingTimerRef.current !== null) {
        window.clearTimeout(loadingTimerRef.current);
      }
    };
  }, []);

  const handleReplayLoading = () => {
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
    }
    setIsLoading(true);
    loadingTimerRef.current = window.setTimeout(() => {
      setIsLoading(false);
    }, HYDRATION_MS);
  };

  const wishlistOnly = searchParams.get('wishlist') === '1';

  const filters: ListingFilterState = {
    category,
    priceRange,
    searchQuery,
    sortBy,
    wishlistOnly,
  };

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const visibleProducts = useMemo(() => {
    const baseProducts = wishlistOnly
      ? PRODUCTS.filter((product) => wishlistSet.has(product.id))
      : PRODUCTS;
    const { minPrice, maxPrice } = resolvePriceBounds(priceRange);

    return queryCatalog(baseProducts, {
      category,
      minPrice,
      maxPrice,
      query: searchQuery,
      sortBy,
    });
  }, [category, priceRange, searchQuery, sortBy, wishlistOnly, wishlistSet]);

  const handleResetFilters = () => {
    setCategory('All');
    setPriceRange('all');
    setSearchQuery('');
    setSortBy('featured');
    if (wishlistOnly) {
      setSearchParams({});
    }
  };

  const handleToggleWishlist = (productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    const alreadySaved = wishlistSet.has(productId);
    toggleWishlist(productId);
    if (product) {
      pushToast({
        tone: 'info',
        message: alreadySaved
          ? `Removed ${product.brand} ${product.name} from wishlist`
          : `Saved ${product.brand} ${product.name} to wishlist`,
      });
    }
  };

  const handleCloseVariants = useCallback(() => {
    setActiveProduct(null);
  }, []);

  const handleVariantAdded = useCallback(
    (product: Product, variant: ProductVariant, quantity: number) => {
      const qtyPrefix = quantity > 1 ? `${quantity}× ` : '';
      pushToast({
        tone: 'success',
        message: `Added ${qtyPrefix}${product.brand} ${product.name} (${variant.label}) to bag`,
        actionLabel: 'View Bag',
        onAction: () => navigate('/bag'),
      });
    },
    [navigate, pushToast]
  );

  const gridKey = `${category}-${priceRange}-${sortBy}-${wishlistOnly ? 'w' : 'a'}`;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 lg:px-8">
      {/* Compact Editorial Masthead Strip */}
      <header className="pb-5 sm:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="font-tabular flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] tracking-[0.1em] text-[#5C5A55] uppercase">
            <span>Catalog 04</span>
            <span aria-hidden="true">·</span>
            <span>Fresh Emulsion</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden text-[#111111] sm:inline">
              Free shipping above ₹999
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-tabular text-[11px] font-medium tracking-[0.08em] text-[#111111] uppercase">
              {isLoading
                ? 'Loading...'
                : `${visibleProducts.length} ${visibleProducts.length === 1 ? 'Item' : 'Items'}`}
            </span>

            <button
              type="button"
              onClick={handleReplayLoading}
              disabled={isLoading}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[#111111]/[0.1] bg-[#FFFFFF] px-2.5 text-[11px] font-medium text-[#5C5A55] transition-colors duration-150 hover:border-[#111111]/[0.24] hover:bg-[#F2EFE9] hover:text-[#111111] disabled:opacity-50 whitespace-nowrap"
              title="Preview skeleton loading state"
            >
              <RefreshCw
                className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`}
                strokeWidth={1.5}
              />
              <span className="hidden sm:inline">Skeleton preview</span>
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="max-w-2xl font-serif text-[32px] leading-[1.06] tracking-[-0.02em] text-[#111111] text-balance sm:text-[42px]">
            {wishlistOnly
              ? 'Your saved film stocks & camera picks.'
              : 'Analog film, tested optics, and darkroom tools.'}
          </h1>
          <p className="font-tabular text-[11px] tracking-[0.06em] text-[#5C5A55] uppercase sm:hidden">
            Free shipping above ₹999
          </p>
        </div>
      </header>

      {/* Filter, Search & Sort Control Bar */}
      <FilterSortBar
        filters={filters}
        resultCount={visibleProducts.length}
        totalCount={PRODUCTS.length}
        onCategoryChange={setCategory}
        onPriceRangeChange={setPriceRange}
        onSearchChange={setSearchQuery}
        onSortChange={setSortBy}
        onResetFilters={handleResetFilters}
      />

      {/* Catalog Grid / Skeleton Loaders / Empty State */}
      <section aria-label="Product catalog" className="mt-6">
        {isLoading ? (
          <div
            aria-label="Loading products"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <EmptyState
            searchQuery={searchQuery}
            wishlistOnly={wishlistOnly}
            onClearFilters={handleResetFilters}
          />
        ) : (
          <motion.div
            key={gridKey}
            variants={gridContainerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
          >
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistSet.has(product.id)}
                onToggleWishlist={handleToggleWishlist}
                onOpenVariants={setActiveProduct}
              />
            ))}
          </motion.div>
        )}
      </section>

      {/* Responsive Variant Picker Bottom Sheet / Modal */}
      <VariantSheet
        product={activeProduct}
        onClose={handleCloseVariants}
        onAdded={handleVariantAdded}
      />
    </div>
  );
}
