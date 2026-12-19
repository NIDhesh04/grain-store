import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FilterSortBar,
  type CategoryFilter,
  type ListingFilterState,
  type PriceRangePreset,
} from '../components/listing/FilterSortBar';
import { ProductCard } from '../components/listing/ProductCard';
import { useToast } from '../components/ui/toastContext';
import { PRODUCTS } from '../data/products';
import { getDefaultVariant, queryCatalog, type SortOption } from '../domain/catalog';
import { useStore } from '../store/useStore';
import type { Product } from '../types/store';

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
  const addToBag = useStore((state) => state.addToBag);

  const [category, setCategory] = useState<CategoryFilter>('All');
  const [priceRange, setPriceRange] = useState<PriceRangePreset>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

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

  const handleSelectProduct = (product: Product) => {
    const defaultVariant = getDefaultVariant(product);
    if (!defaultVariant || !defaultVariant.inStock) {
      pushToast({
        tone: 'info',
        message: `${product.brand} ${product.name} is currently out of stock`,
      });
      return;
    }

    addToBag(product.id, defaultVariant.id, 1);
    pushToast({
      tone: 'success',
      message: `Added ${product.brand} ${product.name} (${defaultVariant.label}) to bag`,
      actionLabel: 'View Bag',
      onAction: () => navigate('/bag'),
    });
  };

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

          <span className="font-tabular text-[11px] font-medium tracking-[0.08em] text-[#111111] uppercase">
            {`${visibleProducts.length} ${visibleProducts.length === 1 ? 'Item' : 'Items'}`}
          </span>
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

      {/* Product Grid */}
      <section aria-label="Product catalog" className="mt-6">
        {visibleProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] px-6 py-16 text-center">
            <h2 className="font-serif text-[26px] leading-tight text-[#111111]">
              {wishlistOnly ? 'No saved items yet' : 'No matching items found'}
            </h2>
            <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#5C5A55]">
              {searchQuery.trim().length > 0
                ? `No catalog entries matched “${searchQuery.trim()}”. Try adjusting your search or clearing filters.`
                : 'Try adjusting your category or price filters to view more analog supplies.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-6 inline-flex min-h-[44px] items-center rounded-lg bg-[#111111] px-5 text-[13px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#262626]"
            >
              Reset filters
            </button>
          </div>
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
                onOpenVariants={handleSelectProduct}
              />
            ))}
          </motion.div>
        )}
      </section>
    </div>
  );
}
