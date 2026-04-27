import { describe, it, expect } from 'vitest';
import {
  calculateSavings,
  calculateBatchSavings,
  normalizeUnitPrice,
  parseUnitSize,
  type ProductPriceComparison,
} from '@/lib/services/price-comparison';

describe('price-comparison', () => {
  // ─── Helpers ───────────────────────────────────────────────────────────────
  const makeComparison = (overrides: Partial<ProductPriceComparison> = {}): ProductPriceComparison => ({
    productId: 'prod-1',
    productName: 'Test Product',
    brand: 'TestBrand',
    standardUnit: '500g',
    prices: [
      { storeId: 'store-a', storeName: 'Store A', price: 2.99, isFlyerDeal: false, isBestPrice: true },
      { storeId: 'store-b', storeName: 'Store B', price: 3.49, isFlyerDeal: false, isBestPrice: false },
      { storeId: 'store-c', storeName: 'Store C', price: 3.99, isFlyerDeal: true, isBestPrice: false },
    ],
    bestPrice: 2.99,
    bestPriceStore: 'Store A',
    averagePrice: 3.49,
    priceRange: { min: 2.99, max: 3.99 },
    flyerDealsCount: 1,
    ...overrides,
  });

  // ─── calculateSavings ──────────────────────────────────────────────────────
  describe('calculateSavings', () => {
    it('calculates savings when home store is not the cheapest', () => {
      const comp = makeComparison();
      const result = calculateSavings(comp, 'store-b');
      expect(result).not.toBeNull();
      expect(result!.homeStorePrice).toBe(3.49);
      expect(result!.bestPrice).toBe(2.99);
      expect(result!.savings).toBe(0.5);
      expect(result!.savingsPercentage).toBeCloseTo(14.3, 0.1);
      expect(result!.bestPriceStore).toBe('Store A');
      expect(result!.isFlyerDeal).toBe(false);
    });

    it('returns zero savings when home store is already cheapest', () => {
      const comp = makeComparison();
      const result = calculateSavings(comp, 'store-a');
      expect(result).not.toBeNull();
      expect(result!.savings).toBe(0);
      expect(result!.savingsPercentage).toBe(0);
    });

    it('flags flyer deal when best price is a flyer deal', () => {
      const comp = makeComparison({
        prices: [
          { storeId: 'store-c', storeName: 'Store C', price: 2.49, isFlyerDeal: true, isBestPrice: true },
          { storeId: 'store-b', storeName: 'Store B', price: 3.49, isFlyerDeal: false, isBestPrice: false },
        ],
        bestPrice: 2.49,
        bestPriceStore: 'Store C',
        priceRange: { min: 2.49, max: 3.49 },
      });
      const result = calculateSavings(comp, 'store-b');
      expect(result).not.toBeNull();
      expect(result!.isFlyerDeal).toBe(true);
    });

    it('returns null when home store price is missing', () => {
      const comp = makeComparison({
        prices: [
          { storeId: 'store-a', storeName: 'Store A', price: 2.99, isFlyerDeal: false, isBestPrice: true },
        ],
      });
      const result = calculateSavings(comp, 'store-unknown');
      expect(result).toBeNull();
    });

    it('returns null when no best price exists', () => {
      const comp = makeComparison({
        prices: [],
        bestPrice: null,
        bestPriceStore: null,
        priceRange: null,
      });
      const result = calculateSavings(comp, 'store-a');
      expect(result).toBeNull();
    });
  });

  // ─── calculateBatchSavings ─────────────────────────────────────────────────
  describe('calculateBatchSavings', () => {
    it('calculates totals across multiple products', () => {
      const comps: ProductPriceComparison[] = [
        makeComparison({ productId: 'p1', prices: [
          { storeId: 'home', storeName: 'Home', price: 3.49, isFlyerDeal: false, isBestPrice: false },
          { storeId: 'best', storeName: 'Best', price: 2.99, isFlyerDeal: false, isBestPrice: true },
        ], bestPrice: 2.99, priceRange: { min: 2.99, max: 3.49 } }),
        makeComparison({ productId: 'p2', prices: [
          { storeId: 'home', storeName: 'Home', price: 5.99, isFlyerDeal: false, isBestPrice: false },
          { storeId: 'best', storeName: 'Best', price: 4.49, isFlyerDeal: false, isBestPrice: true },
        ], bestPrice: 4.49, priceRange: { min: 4.49, max: 5.99 } }),
      ];
      const result = calculateBatchSavings(comps, 'home');
      expect(result.totalHomeStoreCost).toBe(9.48);
      expect(result.totalBestCost).toBe(7.48);
      expect(result.totalSavings).toBe(2.0);
      expect(result.items.length).toBe(2);
      expect(result.topSavingsItems.length).toBe(2);
      expect(result.topSavingsItems[0].savings).toBeGreaterThanOrEqual(result.topSavingsItems[1].savings);
    });

    it('returns zero savings when no comparisons provided', () => {
      const result = calculateBatchSavings([], 'home');
      expect(result.totalHomeStoreCost).toBe(0);
      expect(result.totalBestCost).toBe(0);
      expect(result.totalSavings).toBe(0);
      expect(result.totalSavingsPercentage).toBe(0);
      expect(result.items).toEqual([]);
    });

    it('handles mixed matched/unmatched (null results filtered)', () => {
      const comps: ProductPriceComparison[] = [
        makeComparison({
          productId: 'p1',
          prices: [
            { storeId: 'home', storeName: 'Home', price: 3.49, isFlyerDeal: false, isBestPrice: false },
            { storeId: 'best', storeName: 'Best', price: 2.99, isFlyerDeal: false, isBestPrice: true },
          ],
          bestPrice: 2.99,
          priceRange: { min: 2.99, max: 3.49 },
        }),
        makeComparison({ productId: 'p2', prices: [], bestPrice: null, priceRange: null }),
      ];
      const result = calculateBatchSavings(comps, 'home');
      expect(result.items.length).toBe(1);
      expect(result.totalSavings).toBe(0.5);
    });

    it('rounds percentages and totals correctly', () => {
      const comps: ProductPriceComparison[] = [
        makeComparison({
          productId: 'p1',
          prices: [
            { storeId: 'home', storeName: 'Home', price: 10.0, isFlyerDeal: false, isBestPrice: false },
            { storeId: 'best', storeName: 'Best', price: 7.333, isFlyerDeal: false, isBestPrice: true },
          ],
          bestPrice: 7.333,
          priceRange: { min: 7.333, max: 10.0 },
        }),
      ];
      const result = calculateBatchSavings(comps, 'home');
      expect(result.totalSavings).toBeCloseTo(2.67, 0.01);
      expect(result.totalSavingsPercentage).toBeCloseTo(26.7, 0.1);
    });
  });

  // ─── normalizeUnitPrice ────────────────────────────────────────────────────
  describe('normalizeUnitPrice', () => {
    it('returns unitPrice directly when available', () => {
      const result = normalizeUnitPrice({ price: 4.99, unitPrice: 0.99, unitSize: '500g', standardUnit: 'per 100g' });
      expect(result).not.toBeNull();
      expect(result!.normalizedPrice).toBe(0.99);
      expect(result!.normalizedUnit).toBe('per 100g');
    });

    it('normalizes by unit size for weight', () => {
      const result = normalizeUnitPrice({ price: 5.99, unitSize: '500g' });
      expect(result).not.toBeNull();
      expect(result!.normalizedPrice).toBeCloseTo(1.2, 0.01); // (5.99/500)*100
      expect(result!.normalizedUnit).toBe('per 100g');
    });

    it('normalizes multi-pack sizes', () => {
      const result = normalizeUnitPrice({ price: 12.99, unitSize: '3 x 500g' });
      expect(result).not.toBeNull();
      expect(result!.normalizedPrice).toBeCloseTo(0.87, 0.01); // (12.99/1500)*100
      expect(result!.normalizedUnit).toBe('per 100g');
    });

    it('converts kg to g', () => {
      const result = normalizeUnitPrice({ price: 9.99, unitSize: '1kg' });
      expect(result).not.toBeNull();
      expect(result!.normalizedPrice).toBeCloseTo(1.0, 0.01); // (9.99/1000)*100
      expect(result!.normalizedUnit).toBe('per 100g');
    });

    it('converts litres to ml', () => {
      const result = normalizeUnitPrice({ price: 3.99, unitSize: '2L' });
      expect(result).not.toBeNull();
      expect(result!.normalizedPrice).toBeCloseTo(0.2, 0.01); // (3.99/2000)*100
      expect(result!.normalizedUnit).toBe('per 100ml');
    });

    it('returns null when no unit info provided', () => {
      const result = normalizeUnitPrice({ price: 4.99 });
      expect(result).toBeNull();
    });

    it('handles count units', () => {
      const result = normalizeUnitPrice({ price: 5.99, unitPrice: 0.5, standardUnit: 'count' });
      expect(result).not.toBeNull();
      expect(result!.normalizedUnit).toBe('per item');
    });
  });

  // ─── parseUnitSize ─────────────────────────────────────────────────────────
  describe('parseUnitSize', () => {
    it('parses simple weight', () => {
      expect(parseUnitSize('500g')).toEqual({ quantity: 500, unit: 'g' });
      expect(parseUnitSize('1kg')).toEqual({ quantity: 1000, unit: 'g' });
    });

    it('parses simple volume', () => {
      expect(parseUnitSize('1l')).toEqual({ quantity: 1000, unit: 'ml' });
      expect(parseUnitSize('500ml')).toEqual({ quantity: 500, unit: 'ml' });
    });

    it('parses multi-pack', () => {
      expect(parseUnitSize('3x500g')).toEqual({ quantity: 1500, unit: 'g' });
      expect(parseUnitSize('2 x 1L')).toEqual({ quantity: 2000, unit: 'ml' });
    });

    it('parses imperial units', () => {
      expect(parseUnitSize('16oz')).toEqual({ quantity: 16, unit: 'oz' });
      expect(parseUnitSize('2lb')).toEqual({ quantity: 2, unit: 'lb' });
    });

    it('returns null for unparseable strings', () => {
      expect(parseUnitSize('each pack')).toBeNull();
      expect(parseUnitSize('')).toBeNull();
    });
  });
});
