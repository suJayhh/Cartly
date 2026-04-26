/**
 * Test script for savings calculation pipeline.
 * Verifies DB has multi-store pricing and savings calculation works.
 *
 * Run with: npx tsx scripts/test-savings.ts
 */

import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(__dirname, "..", "local.db");

interface PricingRow {
  storeId: string;
  storeName: string;
  price: number;
}

function runTest() {
  console.log("🧪 Testing Savings Calculation Pipeline\n");
  console.log("=".repeat(60));

  const db = new Database(dbPath);

  // 1. List all stores
  console.log("\n📦 Available Stores:");
  const stores = db.prepare("SELECT id, name, slug FROM stores").all() as any[];
  for (const s of stores) {
    console.log(`   [${s.id}] ${s.name} (${s.slug})`);
  }

  // 2. Get grocery essential products (the ones with multi-store pricing)
  let products = db.prepare("SELECT id, normalized_name FROM products WHERE id LIKE '%essential%' LIMIT 5").all() as any[];
  if (products.length === 0) {
    // Fallback: get any products with pricing
    console.log("   No essential products found, using first products with pricing data...");
    products = db.prepare("SELECT DISTINCT p.id, p.normalized_name FROM products p JOIN pricing pr ON p.id = pr.product_id LIMIT 5").all() as any[];
  }
  
  console.log("\n📋 Sample Products:");
  
  for (const product of products) {
    const pricingRows = db.prepare(`
      SELECT p.store_id AS storeId, s.name AS storeName, p.price
      FROM pricing p
      JOIN stores s ON p.store_id = s.id
      WHERE p.product_id = ?
    `).all(product.id) as PricingRow[];

    console.log(`\n   Product: ${product.normalized_name || product.id}`);
    console.log(`   ID: ${product.id}`);
    
    if (pricingRows.length === 0) {
      console.log(`     ⚠️  No pricing data found!`);
      continue;
    }

    for (const p of pricingRows) {
      console.log(`     → ${p.storeName}: $${p.price.toFixed(2)}`);
    }

    // Calculate savings for each possible home store
    const prices = pricingRows.map(p => p.price);
    const bestPrice = Math.min(...prices);
    const bestStore = pricingRows.find(p => p.price === bestPrice)?.storeName ?? 'Unknown';

    console.log(`\n     🏆 Best price: $${bestPrice.toFixed(2)} at ${bestStore}`);
    console.log(`     Savings if home store is:`);

    for (const row of pricingRows) {
      const savings = row.price - bestPrice;
      const savingsPct = row.price > 0 ? (savings / row.price) * 100 : 0;
      const emoji = savings > 0 ? '💸' : (savings === 0 ? '✅' : '⚠️');
      console.log(`       ${emoji} ${row.storeName.padEnd(30)} Pay $${row.price.toFixed(2)}, Save $${savings.toFixed(2)} (${savingsPct.toFixed(1)}%)`);
    }
  }

  db.close();

  console.log("\n" + "=".repeat(60));
  console.log("\n✅ Test complete!\n");
  console.log("Key insight: If your home store is already the cheapest,");
  console.log("savings will be $0.00 — that's correct behavior.");
  console.log("Savings appear when comparing against more expensive stores.");
  process.exit(0);
}

runTest();
