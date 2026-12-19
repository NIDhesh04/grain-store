import { motion } from 'framer-motion';
import { ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import type { SortOption } from '../../domain/catalog';
import { cn } from '../../lib/cn';
import type { ProductCategory } from '../../types/store';

export type CategoryFilter = 'All' | ProductCategory;
export type PriceRangePreset = 'all' | 'under-1000' | '1000-3000' | 'above-3000';

export interface ListingFilterState {
  category: CategoryFilter;
  priceRange: PriceRangePreset;
  searchQuery: string;
  sortBy: SortOption;
  wishlistOnly: boolean;
}

const CATEGORY_OPTIONS: readonly CategoryFilter[] = [
  'All',
  'Film Rolls',
  'Cameras',
  'Straps & Bags',
  'Darkroom',
];

const PRICE_RANGE_OPTIONS: readonly { value: PriceRangePreset; label: string }[] = [
  { value: 'all', label: 'All Prices' },
  { value: 'under-1000', label: 'Under ₹1,000' },
  { value: '1000-3000', label: '₹1,000–₹3,000' },
  { value: 'above-3000', label: 'Above ₹3,000' },
];

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount-desc', label: 'Highest Discount' },
];

export interface FilterSortBarProps {
  filters: ListingFilterState;
  resultCount: number;
  totalCount: number;
  onCategoryChange: (category: CategoryFilter) => void;
  onPriceRangeChange: (priceRange: PriceRangePreset) => void;
  onSearchChange: (query: string) => void;
  onSortChange: (sortBy: SortOption) => void;
  onResetFilters: () => void;
}

export function FilterSortBar({
  filters,
  resultCount,
  totalCount,
  onCategoryChange,
  onPriceRangeChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
}: FilterSortBarProps) {
  const filtersActive =
    filters.category !== 'All' ||
    filters.priceRange !== 'all' ||
    filters.searchQuery.trim().length > 0 ||
    filters.sortBy !== 'featured' ||
    filters.wishlistOnly;

  return (
    <section
      aria-label="Catalog filters and sorting"
      className="space-y-3 border-y border-[#111111]/[0.09] py-4"
    >
      {/* Row 1: Category Sliding Tabs + Search Input */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Product categories"
          className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto rounded-lg bg-[#EFECE4] p-1 sm:mx-0"
        >
          {CATEGORY_OPTIONS.map((category) => {
            const isSelected = filters.category === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => onCategoryChange(category)}
                className={cn(
                  'relative min-h-[38px] shrink-0 rounded-md px-3.5 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap',
                  isSelected
                    ? 'text-[#111111]'
                    : 'text-[#5C5A55] hover:text-[#111111]'
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="grain-active-category-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-[#FFFFFF] shadow-[0_1px_2px_rgba(17,17,17,0.06)] ring-1 ring-[#111111]/[0.06]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>

        {/* Real-time Search Input */}
        <div className="relative w-full lg:max-w-xs">
          <label htmlFor="catalog-search" className="sr-only">
            Search catalog
          </label>
          <Search
            aria-hidden="true"
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5C5A55]"
          />
          <input
            id="catalog-search"
            type="search"
            value={filters.searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search film, cameras, Kodak..."
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-[#111111]/[0.09] bg-[#EFECE4] pr-11 pl-10 text-[13px] text-[#111111] placeholder:text-[#5C5A55]/80 transition-colors duration-150 hover:border-[#111111]/[0.18] focus:border-[#111111]/[0.35] focus:bg-[#FFFFFF] [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search query"
              className="absolute top-1/2 right-0.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-[#5C5A55] transition-colors duration-150 hover:bg-[#111111]/[0.06] hover:text-[#111111]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Price Range Filter Controls + Sort Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter by price range"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
        >
          {PRICE_RANGE_OPTIONS.map((option) => {
            const isSelected = filters.priceRange === option.value;
            return (
              <motion.button
                key={option.value}
                type="button"
                whileTap={{ scale: 0.98 }}
                aria-pressed={isSelected}
                onClick={() => onPriceRangeChange(option.value)}
                className={cn(
                  'min-h-[38px] shrink-0 rounded-lg border px-3 text-[12px] font-medium transition-colors duration-150 whitespace-nowrap',
                  isSelected
                    ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                    : 'border-[#111111]/[0.11] bg-[#FFFFFF] text-[#5C5A55] hover:border-[#111111]/[0.24] hover:bg-[#F2EFE9] hover:text-[#111111]'
                )}
              >
                {option.label}
              </motion.button>
            );
          })}
        </div>

        {/* Sort Selector */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
          <label
            htmlFor="catalog-sort"
            className="font-tabular text-[11px] tracking-[0.06em] text-[#5C5A55] uppercase whitespace-nowrap"
          >
            Sort
          </label>
          <div className="relative min-w-[184px]">
            <select
              id="catalog-sort"
              value={filters.sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-[#111111]/[0.11] bg-[#FFFFFF] pr-9 pl-3 text-[13px] font-medium text-[#111111] transition-colors duration-150 hover:border-[#111111]/[0.24] hover:bg-[#F2EFE9]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#5C5A55]"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Active Filter Indicator & One-Click Reset */}
      {filtersActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#5C5A55]">
            <span className="font-tabular font-medium text-[#111111]">
              Showing {resultCount} of {totalCount}
            </span>
            {filters.wishlistOnly && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#D9381E]">Saved wishlist only</span>
              </>
            )}
            {filters.category !== 'All' && (
              <>
                <span aria-hidden="true">·</span>
                <span>{filters.category}</span>
              </>
            )}
            {filters.priceRange !== 'all' && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {PRICE_RANGE_OPTIONS.find((p) => p.value === filters.priceRange)?.label}
                </span>
              </>
            )}
            {filters.searchQuery.trim().length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>“{filters.searchQuery.trim()}”</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-[#D9381E] transition-colors duration-150 hover:bg-[#D9381E]/[0.08] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            Reset filters
          </button>
        </div>
      )}
    </section>
  );
}
