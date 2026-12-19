import type { Product, ProductCategory, ProductVariant } from '../types/store';
import { getDiscountPercent } from './currency';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount-desc';

export interface CatalogFilterOptions {
  category?: ProductCategory | 'All' | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  query?: string;
  sortBy?: SortOption;
}

/**
 * Returns the first in-stock variant of a product, falling back to the first variant.
 */
export function getDefaultVariant(product: Product): ProductVariant {
  return product.variants.find((variant) => variant.inStock) ?? product.variants[0];
}

/**
 * Returns the lowest selling price across all variants of a product.
 */
export function getProductMinPrice(product: Product): number {
  return Math.min(...product.variants.map((variant) => variant.price));
}

/**
 * Returns the highest percentage discount across all variants of a product.
 */
export function getProductMaxDiscountPercent(product: Product): number {
  return Math.max(
    ...product.variants.map((variant) => getDiscountPercent(variant.mrp, variant.price))
  );
}

/**
 * Pure category filter. Passing 'All', null, or undefined returns all products.
 */
export function filterByCategory(
  products: readonly Product[],
  category?: ProductCategory | 'All' | null
): Product[] {
  if (!category || category === 'All') {
    return [...products];
  }
  return products.filter((product) => product.category === category);
}

/**
 * Pure inclusive price filter evaluated against each product's starting (minimum) variant price.
 */
export function filterByPriceRange(
  products: readonly Product[],
  minPrice?: number | null,
  maxPrice?: number | null
): Product[] {
  return products.filter((product) => {
    const price = getProductMinPrice(product);
    if (minPrice != null && price < minPrice) {
      return false;
    }
    if (maxPrice != null && price > maxPrice) {
      return false;
    }
    return true;
  });
}

/**
 * Pure case-insensitive multi-token search across brand, name, category, description, and variant labels.
 */
export function searchProducts(products: readonly Product[], query: string): Product[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return [...products];
  }

  return products.filter((product) => {
    const haystack = [
      product.brand,
      product.name,
      product.category,
      product.shortDescription,
      ...product.variants.map((variant) => `${variant.attributeName} ${variant.label}`),
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((token) => haystack.includes(token));
  });
}

/**
 * Pure deterministic sort returning a new array without mutating input.
 */
export function sortProducts(products: readonly Product[], sortBy: SortOption): Product[] {
  const indexed = products.map((product, index) => ({ product, index }));

  indexed.sort((a, b) => {
    if (sortBy === 'price-asc') {
      const diff = getProductMinPrice(a.product) - getProductMinPrice(b.product);
      if (diff !== 0) return diff;
      return a.product.id.localeCompare(b.product.id);
    }

    if (sortBy === 'price-desc') {
      const diff = getProductMinPrice(b.product) - getProductMinPrice(a.product);
      if (diff !== 0) return diff;
      return a.product.id.localeCompare(b.product.id);
    }

    if (sortBy === 'discount-desc') {
      const discountDiff =
        getProductMaxDiscountPercent(b.product) - getProductMaxDiscountPercent(a.product);
      if (discountDiff !== 0) return discountDiff;
      const priceDiff = getProductMinPrice(a.product) - getProductMinPrice(b.product);
      if (priceDiff !== 0) return priceDiff;
      return a.product.id.localeCompare(b.product.id);
    }

    // 'featured': featured products first, preserving deterministic catalog order
    const featuredDiff = Number(Boolean(b.product.isFeatured)) - Number(Boolean(a.product.isFeatured));
    if (featuredDiff !== 0) return featuredDiff;
    return a.index - b.index;
  });

  return indexed.map((entry) => entry.product);
}

/**
 * Composes category filter, price range filter, search query, and sorting in a single pure pass.
 */
export function queryCatalog(
  products: readonly Product[],
  options: CatalogFilterOptions = {}
): Product[] {
  const { category, minPrice, maxPrice, query = '', sortBy = 'featured' } = options;
  const byCategory = filterByCategory(products, category);
  const byPrice = filterByPriceRange(byCategory, minPrice, maxPrice);
  const bySearch = searchProducts(byPrice, query);
  return sortProducts(bySearch, sortBy);
}
