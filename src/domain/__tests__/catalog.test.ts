import { describe, expect, it } from 'vitest';
import { DEFAULT_ADDRESSES } from '../../data/addresses';
import { ALL_BANKS, POPULAR_BANKS } from '../../data/banks';
import { PRODUCT_CATEGORIES, PRODUCTS } from '../../data/products';
import {
  filterByCategory,
  filterByPriceRange,
  getDefaultVariant,
  getProductMaxDiscountPercent,
  getProductMinPrice,
  queryCatalog,
  searchProducts,
  sortProducts,
} from '../catalog';

describe('seeded catalog, banks & addresses integrity', () => {
  it('seeds 14 products spanning ₹449 to ₹8,499 across all 4 categories with 2–3 valid variants each', () => {
    expect(PRODUCTS).toHaveLength(14);

    const categories = new Set(PRODUCTS.map((p) => p.category));
    expect(categories.size).toBe(4);
    for (const cat of PRODUCT_CATEGORIES) {
      expect(categories.has(cat)).toBe(true);
    }

    const allPrices: number[] = [];
    for (const product of PRODUCTS) {
      expect(product.variants.length).toBeGreaterThanOrEqual(2);
      expect(product.variants.length).toBeLessThanOrEqual(3);
      expect(product.images).toHaveLength(2);
      for (const img of product.images) {
        expect(img).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
      }
      for (const variant of product.variants) {
        expect(Number.isInteger(variant.price)).toBe(true);
        expect(Number.isInteger(variant.mrp)).toBe(true);
        expect(variant.mrp).toBeGreaterThanOrEqual(variant.price);
        allPrices.push(variant.price);
      }
      expect(getDefaultVariant(product).inStock).toBe(true);
    }

    expect(Math.min(...allPrices)).toBe(449);
    expect(Math.max(...allPrices)).toBe(8499);
  });

  it('seeds 5 popular banks, extended bank list, and 2 valid Indian addresses', () => {
    expect(POPULAR_BANKS.map((b) => b.id)).toEqual(['hdfc', 'icici', 'sbi', 'axis', 'kotak']);
    expect(ALL_BANKS.length).toBeGreaterThan(POPULAR_BANKS.length);

    expect(DEFAULT_ADDRESSES).toHaveLength(2);
    for (const addr of DEFAULT_ADDRESSES) {
      expect(addr.phone).toMatch(/^\d{10}$/);
      expect(addr.pincode).toMatch(/^\d{6}$/);
    }
  });
});

describe('catalog pure sort, filter & search helpers', () => {
  it('sorts by price ascending and descending without mutating the source array', () => {
    const originalOrder = PRODUCTS.map((p) => p.id);

    const asc = sortProducts(PRODUCTS, 'price-asc');
    expect(PRODUCTS.map((p) => p.id)).toEqual(originalOrder);
    for (let i = 1; i < asc.length; i += 1) {
      expect(getProductMinPrice(asc[i])).toBeGreaterThanOrEqual(getProductMinPrice(asc[i - 1]));
    }
    expect(getProductMinPrice(asc[0])).toBe(449);

    const desc = sortProducts(PRODUCTS, 'price-desc');
    for (let i = 1; i < desc.length; i += 1) {
      expect(getProductMinPrice(desc[i])).toBeLessThanOrEqual(getProductMinPrice(desc[i - 1]));
    }
    expect(getProductMinPrice(desc[0])).toBe(7999);
  });

  it('sorts by highest discount percentage descending', () => {
    const sorted = sortProducts(PRODUCTS, 'discount-desc');
    for (let i = 1; i < sorted.length; i += 1) {
      expect(getProductMaxDiscountPercent(sorted[i])).toBeLessThanOrEqual(
        getProductMaxDiscountPercent(sorted[i - 1]),
      );
    }
  });

  it('filters by category, price range, and case-insensitive search query', () => {
    const darkroom = filterByCategory(PRODUCTS, 'Darkroom');
    expect(darkroom).toHaveLength(3);
    expect(darkroom.every((p) => p.category === 'Darkroom')).toBe(true);
    expect(filterByCategory(PRODUCTS, 'All')).toHaveLength(14);

    const under1000 = filterByPriceRange(PRODUCTS, null, 999);
    expect(under1000.every((p) => getProductMinPrice(p) <= 999)).toBe(true);
    expect(under1000.length).toBeGreaterThan(0);

    const kodak = searchProducts(PRODUCTS, '  kodak ');
    expect(kodak.every((p) => p.brand === 'Kodak')).toBe(true);
    expect(kodak).toHaveLength(2);

    const combined = queryCatalog(PRODUCTS, {
      category: 'Film Rolls',
      minPrice: 700,
      maxPrice: 1000,
      sortBy: 'price-asc',
    });
    expect(combined.map((p) => p.id)).toEqual([
      'ilford-hp5-plus',
      'kodak-gold-200',
      'fujifilm-c200',
    ]);
  });
});
