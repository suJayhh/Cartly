const Database = require("better-sqlite3");
const db = new Database("./local.db");

// Test: find a product with prices across stores
const result = db.prepare(`
  SELECT p.price, s.name as store, p.raw_name
  FROM pricing p
  JOIN stores s ON p.store_id = s.id
  JOIN products pr ON p.product_id = pr.id
  WHERE pr.upc = '859769710190'
  ORDER BY p.price ASC
`).all();
console.log("Sample product prices (UPC 859769710190):");
result.forEach(r => console.log("  " + r.store + ": $" + r.price + " | " + r.raw_name));

// Count products with prices at multiple stores
const multiStore = db.prepare(`
  SELECT product_id, COUNT(DISTINCT store_id) as sc
  FROM pricing
  GROUP BY product_id
  HAVING sc >= 2
`).all();
console.log("\nProducts with prices at 2+ stores:", multiStore.length);

// Show store breakdown
const storeStats = db.prepare(`
  SELECT s.name, COUNT(p.id) as items
  FROM pricing p
  JOIN stores s ON p.store_id = s.id
  GROUP BY s.name
`).all();
console.log("\nPricing by store:");
storeStats.forEach(r => console.log("  " + r.name + ": " + r.items + " items"));

db.close();
