const data = require('./scraper/data/unified_prices_normalized.json');
const db = require('better-sqlite3')('./local.db');

// Get all product UPCs in DB
const dbUpcs = new Set(db.prepare('SELECT upc FROM products').all().map(r => r.upc));

// Get all store slugs in DB
const dbStores = new Set(db.prepare('SELECT slug FROM stores').all().map(r => r.slug));

console.log('DB has', dbUpcs.size, 'products and', dbStores.size, 'stores');

// Check how many items would match
let wouldMatch = 0;
let noUpc = 0;
let upcNotInDb = 0;
let noStore = 0;
let storeNotInDb = 0;
let zeroPrice = 0;

for (const item of data.items) {
  if (!item.upc) noUpc++;
  else if (!dbUpcs.has(item.upc)) upcNotInDb++;
  else if (!item.source_store) noStore++;
  else if (!dbStores.has(item.source_store)) storeNotInDb++;
  else if (!item.price || item.price === 0) zeroPrice++;
  else wouldMatch++;
}

console.log('Items with no UPC:', noUpc);
console.log('Items with UPC not in DB:', upcNotInDb);
console.log('Items with no store:', noStore);
console.log('Items with store not in DB:', storeNotInDb);
console.log('Items with zero/null price:', zeroPrice);
console.log('Items that would match:', wouldMatch);
