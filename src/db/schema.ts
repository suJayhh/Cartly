import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  deviceId: text("device_id").notNull().unique(),
  homeLocation: text("home_location"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const stores = sqliteTable("stores", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  flyerUrl: text("flyer_url"),
  lat: real("lat"),
  lng: real("lng"),
  postalCode: text("postal_code"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  upc: text("upc").notNull().unique(),
  normalizedName: text("normalized_name").notNull(),
  genericName: text("generic_name"), // e.g., "peanut butter creamy" (product type without brand)
  brand: text("brand"),
  category: text("category"), // e.g., 'produce', 'dairy', 'pantry'
  standardUnit: text("standard_unit").notNull(), // e.g., '100g', '100ml', 'each', '12-count'
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const pricing = sqliteTable("pricing", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull().references(() => products.id),
  storeId: text("store_id").notNull().references(() => stores.id),
  price: real("price").notNull(),
  rawName: text("raw_name").notNull(),
  unitSize: text("unit_size"),
  unitPrice: real("unit_price"),
  flyerProofUrl: text("flyer_proof_url"),
  validUntil: integer("valid_until", { mode: "timestamp" }),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const scanHistory = sqliteTable("scan_history", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  storeId: text("store_id").notNull().references(() => stores.id),
  scannedAt: integer("scanned_at", { mode: "timestamp" }).notNull(),
});

export const scanItems = sqliteTable("scan_items", {
  id: text("id").primaryKey(),
  scanId: text("scan_id").notNull().references(() => scanHistory.id),
  productId: text("product_id").notNull().references(() => products.id),
  priceFound: real("price_found").notNull(),
  homeStorePrice: real("home_store_price"),
  bestStoreId: text("best_store_id").references(() => stores.id),
  bestPrice: real("best_price"),
  savings: real("savings"),
});
