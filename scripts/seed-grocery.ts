import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import path from "path";
import fs from "fs";

const dbPath = path.join(__dirname, "..", "local.db");
const dataPath = path.join(__dirname, "..", "scraper", "data", "grocery_essentials.json");

interface GroceryEssential {
  upc: string;
  normalized_name: string;
  brand: string | null;
  generic_name?: string;
  category: string;
  standard_unit: string;
  store_prices: Record<string, number>;
}

async function seedGrocery() {
  console.log("🛒 Starting grocery essentials seed...\n");

  if (!fs.existsSync(dataPath)) {
    console.error(`❌ Data file not found: ${dataPath}`);
    process.exit(1);
  }

  const essentials: GroceryEssential[] = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  console.log(`📋 Loaded ${essentials.length} grocery essentials`);

  // Connect to database
  const sqlite = new Database(dbPath);
  const db = drizzle(sqlite, { schema });
  const now = new Date();

  // Collect category distribution for summary
  const categoryCounts: Record<string, number> = {};

  // 1. Insert products
  let productsInserted = 0;
  let productsSkipped = 0;

  for (const item of essentials) {
    const productId = `essential-${item.upc}`;
    
    // Check if product already exists
    const existing = await db.query.products.findFirst({
      where: eq(schema.products.id, productId),
    });

    if (existing) {
      // Update category if not set
      if (!existing.category || existing.category === "") {
        await db
          .update(schema.products)
          .set({ category: item.category, brand: item.brand || existing.brand, genericName: item.generic_name || existing.genericName, standardUnit: item.standard_unit })
          .where(eq(schema.products.id, productId));
        console.log(`  🔄 Updated category for: ${item.normalized_name}`);
      }
      productsSkipped++;
      continue;
    }

    await db.insert(schema.products).values({
      id: productId,
      upc: item.upc,
      normalizedName: item.normalized_name,
      brand: item.brand,
      genericName: item.generic_name || null,
      standardUnit: item.standard_unit,
      category: item.category,
      createdAt: now,
    });

    productsInserted++;
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
  }

  console.log(`\n📦 Products: ${productsInserted} inserted, ${productsSkipped} already existed`);
  
  // Print category breakdown
  console.log("   Categories:");
  for (const [cat, count] of Object.entries(categoryCounts).sort()) {
    console.log(`     ${cat}: ${count}`);
  }

  // 2. Insert pricing for each store
  console.log("\n💰 Inserting pricing...");
  const storeIds = Object.keys(essentials[0]?.store_prices || {});
  let pricingInserted = 0;

  for (const storeId of storeIds) {
    let storeCount = 0;
    
    for (const item of essentials) {
      const price = item.store_prices[storeId];
      if (price == null) continue;

      const productId = `essential-${item.upc}`;
      const pricingId = `essential-${storeId}-${item.upc}`;

      // Skip if pricing already exists
      const existingPricing = await db.query.pricing.findFirst({
        where: eq(schema.pricing.id, pricingId),
      });

      if (existingPricing) {
        // Update price if it changed
        if (existingPricing.price !== price) {
          await db
            .update(schema.pricing)
            .set({ price, updatedAt: now })
            .where(eq(schema.pricing.id, pricingId));
        }
        continue;
      }

      await db.insert(schema.pricing).values({
        id: pricingId,
        productId,
        storeId,
        price,
        rawName: item.normalized_name,
        updatedAt: now,
      });

      storeCount++;
    }

    console.log(`  ✅ ${storeId}: ${storeCount} prices`);
    pricingInserted += storeCount;
  }

  // Summary
  console.log(`\n✨ Grocery seed complete!`);
  console.log(`   - ${essentials.length} grocery essential products`);
  console.log(`   - ${pricingInserted} pricing records across ${storeIds.length} stores`);

  sqlite.close();
}

seedGrocery().catch((error) => {
  console.error("❌ Grocery seed failed:", error);
  process.exit(1);
});
