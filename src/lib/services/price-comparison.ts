/**
 * Price Comparison Service
 *
 * Finds the best price for a product across all stores.
 * Supports batch comparison for shopping lists.
 * Handles unit price normalization and flyer deal detection.
 */

import { db } from '@/db';
import { pricing, stores, products } from '@/db/schema';
import { eq, and, gt, sql } from 'drizzle-orm';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface StorePrice {
  storeId: string;
  storeName: string;
  storeSlug?: string;
  storeLogoUrl?: string | null;
  price: number;
  unitPrice?: number | null;
  unitSize?: string | null;
  rawName?: string | null;
  flyerProofUrl?: string | null;
  validUntil?: Date | null;
  isFlyerDeal: boolean;
  isBestPrice: boolean;
}

export interface ProductPriceComparison {
  productId: string;
  productName: string;
  brand?: string | null;
  standardUnit?: string | null;
  prices: StorePrice[];
  bestPrice: number | null;
  bestPriceStore: string | null;
  averagePrice: number | null;
  priceRange: { min: number; max: number } | null;
  flyerDealsCount: number;
}

export interface BatchComparisonResult {
  comparisons: ProductPriceComparison[];
  totalItems: number;
  itemsWithSavings: number;
  totalPotentialSavings: number;
}

// ─── Core: Get Prices for a Single Product ───────────────────────────────────

/**
 * Get all active prices for a product across stores.
 * Filters out expired pricing (validUntil in the past).
 */
export async function getProductPrices(
  productId: string,
  options?: {
    /** Only include flyer deals */
    flyerDealsOnly?: boolean;
    /** Filter to specific store IDs */
    storeIds?: string[];
  }
): Promise<ProductPriceComparison | null> {
  // Get product info
  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
  });

  if (!product) return null;

  // Build conditions for active pricing
  const now = new Date();
  const conditions = [
    eq(pricing.productId, productId),
    gt(pricing.price, 0),
    // Only include pricing that hasn't expired
    sql`(${pricing.validUntil} IS NULL OR ${pricing.validUntil} > ${now.getTime()})`,
  ];

  if (options?.storeIds?.length) {
    conditions.push(sql`${pricing.storeId} IN (${sql.join(options.storeIds.map(id => sql`${id}`), sql`, `)})`);
  }

  // Fetch pricing with store info
  const pricingRows = await db
    .select({
      pricingId: pricing.id,
      storeId: pricing.storeId,
      price: pricing.price,
      unitPrice: pricing.unitPrice,
      unitSize: pricing.unitSize,
      rawName: pricing.rawName,
      flyerProofUrl: pricing.flyerProofUrl,
      validUntil: pricing.validUntil,
      storeName: stores.name,
      storeSlug: stores.slug,
      storeLogoUrl: stores.logoUrl,
    })
    .from(pricing)
    .innerJoin(stores, eq(pricing.storeId, stores.id))
    .where(and(...conditions))
    .orderBy(pricing.price);

  if (options?.flyerDealsOnly) {
    const filtered = pricingRows.filter(
      (p) => p.flyerProofUrl !== null && p.validUntil !== null
    );
    return buildComparison(product, filtered);
  }

  return buildComparison(product, pricingRows);
}

// ─── Build Comparison Object ─────────────────────────────────────────────────

function buildComparison(
  product: { id: string; normalizedName?: string | null; brand?: string | null; standardUnit?: string | null; upc?: string | null },
  pricingRows: {
    storeId: string; storeName: string; storeSlug?: string; storeLogoUrl?: string | null;
    price: number; unitPrice?: number | null; unitSize?: string | null; rawName?: string | null;
    flyerProofUrl?: string | null; validUntil?: number | null;
  }[]
): ProductPriceComparison {
  const bestPrice = pricingRows.length > 0 ? pricingRows[0].price : null;
  const prices: StorePrice[] = pricingRows.map((row) => ({
    storeId: row.storeId,
    storeName: row.storeName,
    storeSlug: row.storeSlug,
    storeLogoUrl: row.storeLogoUrl,
    price: row.price,
    unitPrice: row.unitPrice,
    unitSize: row.unitSize,
    rawName: row.rawName,
    flyerProofUrl: row.flyerProofUrl,
    validUntil: row.validUntil ? new Date(row.validUntil) : null,
    isFlyerDeal: !!(row.flyerProofUrl && row.validUntil),
    isBestPrice: row.price === bestPrice,
  }));

  const allPrices = prices.map((p) => p.price);
  const flyerDeals = prices.filter((p) => p.isFlyerDeal);

  return {
    productId: product.id,
    productName: product.normalizedName || product.upc || 'Unknown',
    brand: product.brand,
    standardUnit: product.standardUnit,
    prices,
    bestPrice: allPrices.length > 0 ? Math.min(...allPrices) : null,
    bestPriceStore: prices.find((p) => p.isBestPrice)?.storeName || null,
    averagePrice:
      allPrices.length > 0
        ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length
        : null,
    priceRange:
      allPrices.length > 0
        ? { min: Math.min(...allPrices), max: Math.max(...allPrices) }
        : null,
    flyerDealsCount: flyerDeals.length,
  };
}

// ─── Batch Comparison for Shopping Lists ─────────────────────────────────────

/**
 * Compare prices for multiple products at once.
 * Returns per-product comparisons plus aggregate savings data.
 */
export async function batchComparePrices(
  productIds: string[],
  homeStoreId?: string
): Promise<BatchComparisonResult> {
  const comparisons = await Promise.all(
    productIds.map((id) => getProductPrices(id))
  );

  const validComparisons = comparisons.filter(
    (c): c is ProductPriceComparison => c !== null
  );

  let totalPotentialSavings = 0;
  let itemsWithSavings = 0;

  for (const comp of validComparisons) {
    if (homeStoreId && comp.bestPrice !== null) {
      const homeStorePrice = comp.prices.find(
        (p) => p.storeId === homeStoreId
      );
      if (homeStorePrice && homeStorePrice.price > comp.bestPrice) {
        const saving = homeStorePrice.price - comp.bestPrice;
        totalPotentialSavings += saving;
        itemsWithSavings++;
      }
    } else if (comp.priceRange && comp.bestPrice !== null) {
      // No home store specified — savings = max - min
      const saving = comp.priceRange.max - comp.priceRange.min;
      if (saving > 0) {
        totalPotentialSavings += saving;
        itemsWithSavings++;
      }
    }
  }

  return {
    comparisons: validComparisons,
    totalItems: validComparisons.length,
    itemsWithSavings,
    totalPotentialSavings: Math.round(totalPotentialSavings * 100) / 100,
  };
}

// ─── Flyer Deal Detection ────────────────────────────────────────────────────

/**
 * Get all current flyer deals, optionally filtered by store.
 * A flyer deal is a pricing record with both flyerProofUrl and validUntil set,
 * where validUntil is still in the future.
 */
export async function getFlyerDeals(options?: {
  storeId?: string;
  limit?: number;
  offset?: number;
}): Promise<ProductPriceComparison[]> {
  const now = new Date();
  const limit = options?.limit || 50;
  const offset = options?.offset || 0;

  // Get distinct product IDs that have active flyer deals
  const flyerQuery = db
    .selectDistinct({ productId: pricing.productId })
    .from(pricing)
    .where(
      and(
        sql`${pricing.flyerProofUrl} IS NOT NULL`,
        sql`${pricing.validUntil} IS NOT NULL`,
        sql`${pricing.validUntil} > ${now.getTime()}`,
        gt(pricing.price, 0)
      )
    )
    .limit(limit)
    .offset(offset);

  if (options?.storeId) {
    // Add store filter — need to re-query with store condition
    const flyerProductIds = await db
      .selectDistinct({ productId: pricing.productId })
      .from(pricing)
      .innerJoin(stores, eq(pricing.storeId, stores.id))
      .where(
        and(
          eq(pricing.storeId, options.storeId),
          sql`${pricing.flyerProofUrl} IS NOT NULL`,
          sql`${pricing.validUntil} IS NOT NULL`,
          sql`${pricing.validUntil} > ${now.getTime()}`,
          gt(pricing.price, 0)
        )
      )
      .limit(limit)
      .offset(offset);

    const comparisons = await Promise.all(
      flyerProductIds.map((fp) => getProductPrices(fp.productId))
    );
    return comparisons.filter(
      (c): c is ProductPriceComparison => c !== null
    );
  }

  const flyerProductIds = await flyerQuery;
  const comparisons = await Promise.all(
    flyerProductIds.map((fp) => getProductPrices(fp.productId))
  );
  return comparisons.filter((c): c is ProductPriceComparison => c !== null);
}

// ─── Unit Price Normalization ────────────────────────────────────────────────

/**
 * Normalize a price to a per-unit basis for fair comparison.
 */
export function normalizeUnitPrice(params: {
  price: number;
  unitPrice?: number | null;
  unitSize?: string | null;
  standardUnit?: string | null;
}): { normalizedPrice: number; normalizedUnit: string } | null {
  const { price, unitPrice, unitSize, standardUnit } = params;

  if (unitPrice && unitPrice > 0) {
    const unit = standardUnit?.toLowerCase() || '';
    if (unit.includes('ml') || unit.includes('litre')) return { normalizedPrice: unitPrice, normalizedUnit: 'per 100ml' };
    if (unit.includes('g') || unit.includes('kg')) return { normalizedPrice: unitPrice, normalizedUnit: 'per 100g' };
    if (unit.includes('count')) return { normalizedPrice: unitPrice, normalizedUnit: 'per item' };
    return { normalizedPrice: unitPrice, normalizedUnit: 'per 100g' };
  }

  if (unitSize && price > 0) {
    const parsed = parseUnitSize(unitSize);
    if (parsed) {
      const normalizedPrice = (price / parsed.quantity) * 100;
      return { normalizedPrice: Math.round(normalizedPrice * 100) / 100, normalizedUnit: `per 100${parsed.unit}` };
    }
  }

  return null;
}

function parseUnitSize(unitSize: string): { quantity: number; unit: string } | null {
  const normalized = unitSize.toLowerCase().trim();
  const multiPackMatch = normalized.match(/^(\d+)\s*x\s*(\d+\.?\d*)\s*(g|kg|ml|l)$/);
  if (multiPackMatch) {
    const packs = parseFloat(multiPackMatch[1]);
    const packSize = parseFloat(multiPackMatch[2]);
    const unit = multiPackMatch[3];
    let totalQuantity = packs * packSize;
    if (unit === 'kg' || unit === 'l') totalQuantity *= 1000;
    return { quantity: totalQuantity, unit: unit === 'kg' ? 'g' : (unit === 'l' ? 'ml' : unit) };
  }
  const simpleMatch = normalized.match(/^(\d+\.?\d*)\s*(g|kg|ml|l|oz|lb)$/);
  if (simpleMatch) {
    let quantity = parseFloat(simpleMatch[1]);
    const unit = simpleMatch[2];
    if (unit === 'kg' || unit === 'l') quantity *= 1000;
    return { quantity, unit: unit === 'kg' ? 'g' : (unit === 'l' ? 'ml' : unit) };
  }
  return null;
}

// ─── Savings Calculator ──────────────────────────────────────────────────────

export interface SavingsResult {
  productId: string;
  productName: string;
  homeStorePrice: number | null;
  bestPrice: number | null;
  bestPriceStore: string | null;
  savings: number;
  savingsPercentage: number;
  isFlyerDeal: boolean;
}

export interface BatchSavingsResult {
  items: SavingsResult[];
  totalHomeStoreCost: number;
  totalBestCost: number;
  totalSavings: number;
  totalSavingsPercentage: number;
  topSavingsItems: SavingsResult[];
}

export function calculateSavings(
  comparison: ProductPriceComparison,
  homeStoreId: string
): SavingsResult | null {
  const homePrice = comparison.prices.find((p) => p.storeId === homeStoreId);
  if (!homePrice || !comparison.bestPrice) return null;

  const savings = homePrice.price - comparison.bestPrice;
  const savingsPercentage = homePrice.price > 0 ? (savings / homePrice.price) * 100 : 0;
  const bestStore = comparison.prices.find((p) => p.price === comparison.bestPrice);

  return {
    productId: comparison.productId,
    productName: comparison.productName,
    homeStorePrice: homePrice.price,
    bestPrice: comparison.bestPrice,
    bestPriceStore: bestStore?.storeName || comparison.bestPriceStore,
    savings: Math.round(savings * 100) / 100,
    savingsPercentage: Math.round(savingsPercentage * 10) / 10,
    isFlyerDeal: bestStore?.isFlyerDeal || false,
  };
}

export function calculateBatchSavings(
  comparisons: ProductPriceComparison[],
  homeStoreId: string
): BatchSavingsResult {
  const items: SavingsResult[] = [];
  for (const comp of comparisons) {
    const result = calculateSavings(comp, homeStoreId);
    if (result) items.push(result);
  }
  const totalHomeStoreCost = items.reduce((sum, i) => sum + (i.homeStorePrice || 0), 0);
  const totalBestCost = items.reduce((sum, i) => sum + (i.bestPrice || 0), 0);
  const totalSavings = totalHomeStoreCost - totalBestCost;
  const totalSavingsPercentage = totalHomeStoreCost > 0 ? (totalSavings / totalHomeStoreCost) * 100 : 0;
  const topSavingsItems = [...items].sort((a, b) => b.savings - a.savings).slice(0, 3);
  return {
    items,
    totalHomeStoreCost: Math.round(totalHomeStoreCost * 100) / 100,
    totalBestCost: Math.round(totalBestCost * 100) / 100,
    totalSavings: Math.round(totalSavings * 100) / 100,
    totalSavingsPercentage: Math.round(totalSavingsPercentage * 10) / 10,
    topSavingsItems,
  };
}
