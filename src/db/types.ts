/**
 * TypeScript types that mirror the unified_prices_normalized.json schema
 * Used for type safety when working with scraped/normalized price data
 */

export interface UnifiedPriceMetadata {
  generated_at: string;
  postal_code: string;
  stores_included: string[];
  total_items: number;
  normalized_at: string;
}

export interface UnifiedPriceItem {
  item_id: number;
  name: string;
  brand: string | null;
  price: number;
  image_url: string | null;
  valid_to: string | null;
  multi_buy: string | null;
  purchase_limit: string | null;
  standard_unit: string | null;
  raw_text: string;
  source_store: string;
  upc: string;
  normalized_name: string;
}

export interface UnifiedPriceData {
  metadata: UnifiedPriceMetadata;
  items: UnifiedPriceItem[];
}

/**
 * Simplified type for seed script mapping
 */
export interface SeedPriceItem {
  item_id: number;
  name: string;
  brand: string | null;
  price: number;
  standard_unit: string | null;
  raw_text: string;
  source_store: string;
  upc: string;
  normalized_name: string;
}
