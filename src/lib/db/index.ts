/**
 * Database exports for API routes
 * Re-exports from the main src/db module for backward compatibility
 */

// Re-export the localDb from the main db module
export { localDb } from "@/db/index";

// Re-export all schema items
export { stores, products, pricing, users, scanHistory, scanItems } from "@/db/schema";
export type { Store, Product, Pricing, User, ScanHistory, ScanItem } from "@/db/schema";
