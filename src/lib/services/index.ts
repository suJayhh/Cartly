/**
 * Services barrel export
 * 
 * Central import point for all Cartly service modules.
 */

export { matchProduct, matchProducts, type MatchInput, type ProductMatch, type BatchMatchResult } from './product-matching';
export {
  getProductPrices,
  batchComparePrices,
  getFlyerDeals,
  normalizeUnitPrice,
  calculateSavings,
  calculateBatchSavings,
  type StorePrice,
  type ProductPriceComparison,
  type BatchComparisonResult,
  type SavingsResult,
  type BatchSavingsResult,
} from './price-comparison';
