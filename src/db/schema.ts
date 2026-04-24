/**
 * Drizzle ORM schema for Cartly grocery app
 * Defines tables for stores, products, pricing, and scan functionality
 * 
 * Updated: Milestone A1 - Schema Expansion
 * - Removed primaryStoreId from users (per price-matching philosophy: no fixed store)
 * - Added flyerUrl to stores (weekly flyer link for cashier proof)
 * - Added flyerProofUrl, unitSize, unitPrice, validUntil to pricing
 * - Added homeStorePrice, bestStoreId, bestPrice, savings to scan_items
 * - Added usersRelations (was missing)
 */

import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ============================================================================
// USERS TABLE
// ============================================================================

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  deviceId: text("device_id").notNull().unique(),
  homeLocation: text("home_location"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ============================================================================
// STORES TABLE
// ============================================================================

export const stores = sqliteTable("stores", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  flyerUrl: text("flyer_url"),
  createdAt: integer("created_at").notNull().$defaultFn(() => Math.floor(Date.now() / 1000)),
});

// ============================================================================
// PRODUCTS TABLE
// ============================================================================

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  upc: text("upc").notNull().unique(),
  normalizedName: text("normalized_name").notNull(),
  brand: text("brand"),
  standardUnit: text("standard_unit"),
  createdAt: integer("created_at").notNull().$defaultFn(() => Math.floor(Date.now() / 1000)),
});

// ============================================================================
// PRICING TABLE
// ============================================================================

export const pricing = sqliteTable("pricing", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: integer("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  price: real("price").notNull(),
  rawName: text("raw_name").notNull(),
  unitSize: text("unit_size"),
  unitPrice: real("unit_price"),
  flyerProofUrl: text("flyer_proof_url"),
  validUntil: integer("valid_until"),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Math.floor(Date.now() / 1000)),
});

// ============================================================================
// SCAN HISTORY TABLE
// ============================================================================

export const scanHistory = sqliteTable("scan_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  storeId: integer("store_id").references(() => stores.id, { onDelete: "set null" }),
  scannedAt: integer("scanned_at").notNull().$defaultFn(() => Math.floor(Date.now() / 1000)),
});

// ============================================================================
// SCAN ITEMS TABLE
// ============================================================================

export const scanItems = sqliteTable("scan_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  scanId: integer("scan_id").notNull().references(() => scanHistory.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  priceFound: real("price_found"),
  homeStorePrice: real("home_store_price"),
  bestStoreId: integer("best_store_id").references(() => stores.id, { onDelete: "set null" }),
  bestPrice: real("best_price"),
  savings: real("savings"),
});

// ============================================================================
// RELATIONS
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  scanHistory: many(scanHistory),
}));

export const storesRelations = relations(stores, ({ many }) => ({
  pricing: many(pricing),
  scanHistory: many(scanHistory),
  bestScanItems: many(scanItems),
}));

export const productsRelations = relations(products, ({ many }) => ({
  pricing: many(pricing),
  scanItems: many(scanItems),
}));

export const pricingRelations = relations(pricing, ({ one }) => ({
  product: one(products, {
    fields: [pricing.productId],
    references: [products.id],
  }),
  store: one(stores, {
    fields: [pricing.storeId],
    references: [stores.id],
  }),
}));

export const scanHistoryRelations = relations(scanHistory, ({ one, many }) => ({
  user: one(users, {
    fields: [scanHistory.userId],
    references: [users.id],
  }),
  store: one(stores, {
    fields: [scanHistory.storeId],
    references: [stores.id],
  }),
  scanItems: many(scanItems),
}));

export const scanItemsRelations = relations(scanItems, ({ one }) => ({
  scan: one(scanHistory, {
    fields: [scanItems.scanId],
    references: [scanHistory.id],
  }),
  product: one(products, {
    fields: [scanItems.productId],
    references: [products.id],
  }),
  bestStore: one(stores, {
    fields: [scanItems.bestStoreId],
    references: [stores.id],
  }),
}));

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type Store = typeof stores.$inferSelect;
export type NewStore = typeof stores.$inferInsert;

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

export type Pricing = typeof pricing.$inferSelect;
export type NewPricing = typeof pricing.$inferInsert;

export type ScanHistory = typeof scanHistory.$inferSelect;
export type NewScanHistory = typeof scanHistory.$inferInsert;

export type ScanItem = typeof scanItems.$inferSelect;
export type NewScanItem = typeof scanItems.$inferInsert;

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;