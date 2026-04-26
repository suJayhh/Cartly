/**
 * Type exports for Cartly database schema
 * These are inferred from Drizzle table definitions
 */

import type { InferSelectModel } from "drizzle-orm";

// Import types for seed script - matches JSON data structure
export interface SeedPriceItem {
  upc: string;
  normalized_name: string;
  brand: string;
  generic_name?: string;
  category?: string;
  standard_unit: string;
  price: number;
  source_store: string;
  unit_size?: string;
  unit_price?: number;
  raw_text?: string;
  name?: string;
}

// Infer types from table definitions
export type Store = InferSelectModel<typeof import("./schema").stores>;
export type Product = InferSelectModel<typeof import("./schema").products>;
export type Pricing = InferSelectModel<typeof import("./schema").pricing>;
export type User = InferSelectModel<typeof import("./schema").users>;
export type ScanHistory = InferSelectModel<typeof import("./schema").scanHistory>;
export type ScanItem = InferSelectModel<typeof import("./schema").scanItems>;