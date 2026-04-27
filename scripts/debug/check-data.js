const data = require('./scraper/data/unified_prices_normalized.json');

// Check items with null/0 prices
const badItems = data.items.filter(i => !i.price || i.price === 0);
console.log('Items with null/zero price:', badItems.length);
if (badItems.length > 0) {
  console.log('Sample bad items:', JSON.stringify(badItems.slice(0, 3), null, 2));
}

// Check items with missing required fields
const missingUpc = data.items.filter(i => !i.upc);
const missingStore = data.items.filter(i => !i.source_store);
const missingName = data.items.filter(i => !i.raw_text && !i.name && !i.normalized_name);
console.log('Items missing UPC:', missingUpc.length);
console.log('Items missing store:', missingStore.length);
console.log('Items missing name:', missingName.length);

// Check valid items
const validItems = data.items.filter(i => i.upc && i.source_store && i.price > 0);
console.log('Valid items:', validItems.length);
