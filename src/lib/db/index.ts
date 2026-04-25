/**
 * Database exports for API routes
 * Re-exports from the main src/db module for backward compatibility
 */

// Re-export the db from the main db module
export { db } from "@/db/index";

// Re-export all schema items
export { stores, products, pricing, users, scanHistory, scanItems } from "@/db/schema";

// Re-export inferred types from types file
export type { 
  Store, Product, Pricing, User, ScanHistory, ScanItem 
} from "@/db/types";