/**
 * Seed script for Cartly database
 * Reads unified_prices_normalized.json and upserts data into the database
 * Uses batch inserts with INSERT OR REPLACE for handling duplicates
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { stores, products, pricing } from "./schema";
import type { SeedPriceItem } from "./types";
import { eq, sql } from "drizzle-orm";
import { readFileSync } from "fs";
import { join } from "path";
import crypto from "crypto";

const DATA_FILE = join(__dirname, "../../scraper/data/unified_prices_normalized.json");

// Known store configurations
const STORE_CONFIG = [
  { slug: "walmart", name: "Walmart" },
  { slug: "no_frills", name: "No Frills" },
  { slug: "loblaws", name: "Loblaws" },
] as const;

async function seed() {
  console.log("🚀 Starting Cartly database seed...\n");

  // Read and parse the data file
  console.log("📂 Reading data from:", DATA_FILE);
  const rawData = readFileSync(DATA_FILE, "utf-8");
  const data = JSON.parse(rawData);
  const items: SeedPriceItem[] = data.items;

  console.log(`📊 Found ${items.length} items in data file\n`);

  // ========================================================================
  // STEP 1: UPSERT STORES
  // ========================================================================
  console.log("🏪 Step 1/5: Upserting stores...");

  const localDb = drizzle(new Database("./local.db"), { schema: { stores, products, pricing } });

  for (const store of STORE_CONFIG) {
    const existingStore = await localDb
      .select()
      .from(stores)
      .where(eq(stores.slug, store.slug))
      .get();

    if (!existingStore) {
      await localDb.insert(stores).values({
        id: crypto.randomUUID(),
        name: store.name,
        slug: store.slug,
        createdAt: new Date(),
      });
      console.log(`   ✓ Created store: ${store.name}`);
    } else {
      console.log(`   → Store exists: ${store.name}`);
    }
  }

  // Get store IDs for mapping
  const storeMap = new Map<string, string>();
  for (const store of STORE_CONFIG) {
    const result = await localDb
      .select({ id: stores.id, slug: stores.slug })
      .from(stores)
      .where(eq(stores.slug, store.slug))
      .get();
    if (result) {
      storeMap.set(store.slug, result.id);
    }
  }

  console.log(`   ✓ Stores ready: ${storeMap.size}\n`);

  // ========================================================================
  // STEP 2: UPSERT PRODUCTS
  // ========================================================================
  console.log("🛒 Step 2/5: Upserting products...");

  // Deduplicate products by UPC (same product may appear at multiple stores)
  // Only include valid products with UPCs
  const uniqueProducts = new Map<string, SeedPriceItem>();
  for (const item of items) {
    if (item.upc && !uniqueProducts.has(item.upc)) {
      uniqueProducts.set(item.upc, item);
    }
  }

  const productList = Array.from(uniqueProducts.values());
  console.log(`   Found ${productList.length} unique products (by UPC)`);

  // Batch upsert products
  const BATCH_SIZE = 100;
  let productsUpserted = 0;
  let productsSkipped = 0;

  for (let i = 0; i < productList.length; i += BATCH_SIZE) {
    const batch = productList.slice(i, i + BATCH_SIZE);

    for (const item of batch) {
      const existingProduct = await localDb
        .select()
        .from(products)
        .where(eq(products.upc, item.upc))
        .get();

      if (!existingProduct) {
        await localDb.insert(products).values({
          id: crypto.randomUUID(),
          upc: item.upc,
          normalizedName: item.normalized_name,
          brand: item.brand || null,
          standardUnit: item.standard_unit || "unit",
          createdAt: new Date(),
        });
        productsUpserted++;
      } else {
        productsSkipped++;
      }
    }

    // Print progress every 500 items
    if ((i + BATCH_SIZE) % 500 === 0 || i + BATCH_SIZE >= productList.length) {
      console.log(`   Progress: ${Math.min(i + BATCH_SIZE, productList.length)}/${productList.length} products checked`);
    }
  }

  console.log(`   ✓ ${productsUpserted} new products inserted`);
  console.log(`   → ${productsSkipped} existing products skipped\n`);

  // ========================================================================
  // STEP 3: GET PRODUCT ID MAP
  // ========================================================================
  console.log("🔗 Step 3/5: Building product ID map...");

  const productMap = new Map<string, string>();
  const allProducts = await localDb.select({ id: products.id, upc: products.upc }).from(products);

  for (const product of allProducts) {
    productMap.set(product.upc, product.id);
  }

  console.log(`   ✓ Mapped ${productMap.size} products to IDs\n`);

  // ========================================================================
  // STEP 4: DELETE EXISTING PRICING RECORDS AND INSERT NEW
  // ========================================================================
  console.log("💰 Step 4/5: Processing pricing records...\n");

  // Delete ALL existing pricing records first to ensure clean state
  console.log("   🗑️  Deleting existing pricing records...");
  await localDb.delete(pricing);
  console.log("   ✓ Deleted all existing pricing records\n");

  // Filter to only valid items with price > 0 and valid UPC
  const validItems = items.filter(item => 
    item.upc && 
    item.price > 0 && 
    item.source_store && 
    productMap.has(item.upc) && 
    storeMap.has(item.source_store)
  );

  console.log(`   📋 Valid items to insert: ${validItems.length}`);
  console.log(`   ⚠️  Skipped items (null/zero price or invalid): ${items.length - validItems.length}\n`);

  // Build pricing data using raw SQL for INSERT OR REPLACE (handles duplicates)
  const rawDb = new Database("./local.db");
  const now = Math.floor(Date.now() / 1000);

  // Create unique index if it doesn't exist
  try {
    rawDb.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_pricing_product_store ON pricing(product_id, store_id)');
  } catch (e) {
    // Index may already exist
  }

  // Use transaction for performance
  const insert = rawDb.prepare('INSERT OR REPLACE INTO pricing (id, product_id, store_id, price, raw_name, updated_at) VALUES (?, ?, ?, ?, ?, ?)');
  
  const insertAll = rawDb.transaction((itemsToInsert: SeedPriceItem[]) => {
    for (const item of itemsToInsert) {
      const pid = productMap.get(item.upc);
      const sid = storeMap.get(item.source_store);
      if (pid && sid) {
        insert.run(crypto.randomUUID(), pid, sid, item.price, item.raw_text || item.name || item.normalized_name || 'Unknown', now);
      }
    }
  });

  insertAll(validItems);
  
  const finalPricingCount = rawDb.prepare('SELECT COUNT(*) as c FROM pricing').get() as { c: number };
  console.log(`   ✓ Inserted ${finalPricingCount.c} pricing records\n`);

  // ========================================================================
  // STEP 5: VERIFY FINAL COUNTS
  // ========================================================================
  console.log("🔍 Step 5/5: Verifying final database state...\n");

  const finalProductsCount = await localDb.select().from(products);
  const finalStoresCount = await localDb.select().from(stores);

  console.log(`   📊 Final counts:`);
  console.log(`      • Stores: ${finalStoresCount.length}`);
  console.log(`      • Products: ${finalProductsCount.length}`);
  console.log(`      • Pricing records: ${finalPricingCount.c}\n`);

  // ========================================================================
  // SUMMARY
  // ========================================================================
  console.log("✨ Seed completed successfully!\n");
  console.log("📈 Summary:");
  console.log(`   • Stores: ${storeMap.size}`);
  console.log(`   • Products: ${productsUpserted} new, ${productsSkipped} existing`);
  console.log(`   • Pricing records: ${finalPricingCount.c} total`);

  // Close connections
  rawDb.close();
}

// Run the seed
seed().catch((error) => {
  console.error("❌ Seed failed:", error);
  process.exit(1);
});
