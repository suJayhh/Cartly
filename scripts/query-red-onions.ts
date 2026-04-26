import Database from "better-sqlite3";
import path from "path";

// Get search term from CLI argument
const searchTerm = (process.argv[2] || "").trim().toLowerCase();
if (!searchTerm) {
  console.error("Usage: npx tsx scripts/query-red-onions.ts <item name>");
  console.error("Example: npx tsx scripts/query-red-onions.ts bananas");
  process.exit(1);
}

const dbPath = path.join(__dirname, "..", "local.db");
const sqlite = new Database(dbPath);

// First, try to find products whose normalized_name or generic_name is an exact match
// (this avoids picking up compound products like "apples, bananas, spinach...")
const exactQuery = `
  SELECT id, normalized_name, generic_name, brand
  FROM products
  WHERE normalized_name = ?
     OR generic_name = ?
`;

const exactMatches = sqlite.prepare(exactQuery).all(searchTerm, searchTerm) as {
  id: string;
  normalized_name: string;
  generic_name: string | null;
  brand: string | null;
}[];

// If no exact matches, fall back to LIKE
let productIds: string[];
let matchType: "exact" | "fuzzy";

if (exactMatches.length > 0) {
  productIds = exactMatches.map((p) => p.id);
  matchType = "exact";
} else {
  const fuzzyQuery = `
    SELECT id FROM products
    WHERE normalized_name LIKE ?
       OR generic_name LIKE ?
  `;
  const likePattern = `%${searchTerm}%`;
  const fuzzyResults = sqlite.prepare(fuzzyQuery).all(likePattern, likePattern) as {
    id: string;
  }[];
  productIds = fuzzyResults.map((r) => r.id);
  matchType = "fuzzy";
}

if (productIds.length === 0) {
  console.log(`❌ No products found matching '${searchTerm}'.`);
  console.log("   Try a different spelling or check if the database is seeded:");
  console.log("     npx tsx scripts/seed.ts");
  sqlite.close();
  process.exit(0);
}

// Now get pricing for all matching products, joined with store info
const placeholders = productIds.map(() => "?").join(",");
const pricingQuery = `
  SELECT
    prod.normalized_name,
    s.name AS store,
    pric.price,
    pric.raw_name,
    pric.valid_until
  FROM products prod
  JOIN pricing pric ON pric.product_id = prod.id
  JOIN stores s ON s.id = pric.store_id
  WHERE prod.id IN (${placeholders})
  ORDER BY pric.price ASC
`;

const rows = sqlite.prepare(pricingQuery).all(...productIds) as {
  normalized_name: string;
  store: string;
  price: number;
  raw_name: string;
  valid_until: number | null;
}[];

// Title-case the item name for display
const displayName = searchTerm.charAt(0).toUpperCase() + searchTerm.slice(1);

const divider = "─".repeat(55);

console.log(`\n${displayName} — Lowest Prices in Toronto`);
console.log(divider);
console.log(`${"Store".padEnd(30)} ${"Price".padStart(8)}`);
console.log(divider);

for (const row of rows) {
  const storeName = row.store.padEnd(30);
  const formattedPrice = `$${row.price.toFixed(2)}`.padStart(8);
  console.log(`${storeName} ${formattedPrice}`);
}

console.log(divider);
const bestPrice = rows[0].price;
const bestStores = rows.filter((r) => r.price === bestPrice).map((r) => r.store);
console.log(`\n✅ Best price: $${bestPrice.toFixed(2)} at ${bestStores.join(", ")}`);
console.log(`   (${rows.length} pricing record${rows.length > 1 ? "s" : ""} found)`);

if (matchType === "fuzzy") {
  console.log(`   (matched via fuzzy search — consider a more specific term)`);
}

console.log();

if (rows.some((r) => r.valid_until)) {
  console.log("📅 Flyer deal expiry dates:");
  for (const row of rows) {
    if (row.valid_until) {
      const expiry = new Date(row.valid_until).toLocaleDateString("en-CA", {
        timeZone: "America/Toronto",
      });
      console.log(`   ${row.store.padEnd(30)} valid until ${expiry}`);
    }
  }
  console.log();
}

sqlite.close();
