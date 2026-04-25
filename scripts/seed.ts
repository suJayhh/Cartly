import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";

const dbPath = path.join(__dirname, "..", "local.db");
const scraperDir = path.join(__dirname, "..", "scraper");

interface FlyerItem {
  item_id: string;
  name: string;
  brand: string;
  price: number | null;
  image_url: string | null;
  valid_to: string;
  multi_buy: string | null;
  purchase_limit: string | null;
  standard_unit: string | null;
  raw_text: string;
  upc: string | null;
  category?: string;
}

interface StoreConfig {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  flyerUrl: string | null;
  lat: number | null;
  lng: number | null;
  postalCode: string | null;
}

const STORES: StoreConfig[] = [
  // Walmart stores
  {
    id: "walmart-001",
    name: "Walmart",
    slug: "walmart",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6532,
    lng: -79.3832,
    postalCode: null,
  },
  // No Frills stores
  {
    id: "nofrills-queenwest",
    name: "No Frills - Queen West",
    slug: "nofrills-queen-west",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6495,
    lng: -79.3942,
    postalCode: "M6H 1L9",
  },
  {
    id: "nofrills-leslieville",
    name: "No Frills - Leslieville",
    slug: "nofrills-leslieville",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6617,
    lng: -79.3406,
    postalCode: "M4M 2S5",
  },
  {
    id: "nofrills-parkdale",
    name: "No Frills - Parkdale",
    slug: "nofrills-parkdale",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6407,
    lng: -79.4302,
    postalCode: "M6R 1J3",
  },
  // Loblaws stores
  {
    id: "loblaws-queenossington",
    name: "Loblaws - Queen & Ossington",
    slug: "loblaws-queen-ossington",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6501,
    lng: -79.4191,
    postalCode: "M6H 2H8",
  },
  {
    id: "loblaws-collegepark",
    name: "Loblaws - College Park",
    slug: "loblaws-college-park",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6615,
    lng: -79.3837,
    postalCode: "M5G 1R5",
  },
  {
    id: "loblaws-libertyvillage",
    name: "Loblaws - Liberty Village",
    slug: "loblaws-liberty-village",
    logoUrl: null,
    flyerUrl: null,
    lat: 43.6445,
    lng: -79.4188,
    postalCode: "M6K 3C1",
  },
];

// Store data file mapping - same product data for all stores of same chain
const STORE_DATA_FILES: Record<string, string> = {
  "walmart-001": "walmart_flyer_items.json",
  "nofrills-queenwest": "no_frills_flyer_items.json",
  "nofrills-leslieville": "no_frills_flyer_items.json",
  "nofrills-parkdale": "no_frills_flyer_items.json",
  "loblaws-queenossington": "loblaws_flyer_items.json",
  "loblaws-collegepark": "loblaws_flyer_items.json",
  "loblaws-libertyvillage": "loblaws_flyer_items.json",
};

// Global UPC to canonical product ID mapping
const upcToCanonicalId: Record<string, string> = {};

function getCanonicalProductId(upc: string | null, name: string): string {
  // If we have a UPC, use it to create a consistent product ID across stores
  if (upc) {
    const normalizedUpc = upc.trim();
    if (!upcToCanonicalId[normalizedUpc]) {
      const hash = createHash('md5').update(normalizedUpc).digest('hex').substring(0, 12);
      upcToCanonicalId[normalizedUpc] = `prod-${hash}`;
    }
    return upcToCanonicalId[normalizedUpc];
  }
  
  // Fallback: Create product ID from normalized name for fuzzy matching
  const normalizedName = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 30);
  const hash = createHash('md5').update(normalizedName).digest('hex').substring(0, 12);
  return `prod-${hash}-name`;
}

function loadStoreItems(storeId: string): FlyerItem[] {
  const dataFile = STORE_DATA_FILES[storeId];
  if (!dataFile) {
    console.error(`No data file configured for store: ${storeId}`);
    return [];
  }

  const filePath = path.join(scraperDir, dataFile);
  if (!fs.existsSync(filePath)) {
    console.error(`Data file not found: ${filePath}`);
    return [];
  }

  try {
    const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return data as FlyerItem[];
  } catch (error) {
    console.error(`Error parsing ${dataFile}:`, error);
    return [];
  }
}

async function seed() {
  console.log("🔄 Starting database seed...");
  console.log("   This will seed products with cross-store UPC matching for price comparison.\n");

  // Connect to database
  const sqlite = new Database(dbPath);
  const db = drizzle(sqlite, { schema });
  const now = new Date();

  // 1. Insert all stores
  console.log("📍 Setting up stores...");
  for (const store of STORES) {
    const existingStore = await db.query.stores.findFirst({
      where: eq(schema.stores.id, store.id),
    });

    if (!existingStore) {
      await db.insert(schema.stores).values({
        id: store.id,
        name: store.name,
        slug: store.slug,
        logoUrl: store.logoUrl,
        flyerUrl: store.flyerUrl,
        lat: store.lat,
        lng: store.lng,
        postalCode: store.postalCode,
        createdAt: now,
      });
      console.log(`  ✅ Inserted store: ${store.name}`);
    } else {
      console.log(`  ℹ️  Store already exists: ${store.name}`);
    }
  }

  // 2. Collect all unique products first (for canonical product IDs)
  console.log("\n📦 Collecting products from all store data files...");
  
  interface ProductInfo {
    canonicalId: string;
    name: string;
    normalizedName: string;
    brand: string | null;
    standardUnit: string;
    upc: string;
  }
  
  const productMap = new Map<string, ProductInfo>();
  
  for (const storeId of Object.keys(STORE_DATA_FILES)) {
    const items = loadStoreItems(storeId);
    for (const item of items) {
      const canonicalId = getCanonicalProductId(item.upc, item.name);
      
      if (!productMap.has(canonicalId)) {
        const upc = item.upc?.trim() || `unknown-${canonicalId}`;
        productMap.set(canonicalId, {
          canonicalId,
          name: item.name,
          normalizedName: item.name.toLowerCase().replace(/[^a-z0-9]/g, ''),
          brand: item.brand || null,
          standardUnit: item.standard_unit || "each",
          upc,
        });
      }
    }
  }
  
  console.log(`  Found ${productMap.size} unique products across all stores`);

  // 3. Insert all canonical products
  const productsToInsert = Array.from(productMap.values()).map(p => ({
    id: p.canonicalId,
    upc: p.upc,
    normalizedName: p.normalizedName,
    brand: p.brand,
    standardUnit: p.standardUnit,
    createdAt: now,
  }));

  if (productsToInsert.length > 0) {
    await db.insert(schema.products).values(productsToInsert).onConflictDoNothing();
    console.log(`  ✅ Inserted ${productsToInsert.length} products`);
  }

  // 4. Insert pricing for each store
  console.log("\n💰 Inserting pricing for each store...");
  
  let totalPricing = 0;
  
  for (const storeId of Object.keys(STORE_DATA_FILES)) {
    const items = loadStoreItems(storeId);
    const store = STORES.find(s => s.id === storeId);
    
    if (items.length === 0) {
      console.log(`  ⚠️  No items for ${storeId}`);
      continue;
    }

    // Group items by canonical product ID to avoid duplicate pricing entries
    const seenProducts = new Set<string>();
    let skippedMissingPrices = 0;
    
    for (const item of items) {
      // Skip items with no price
      if (item.price == null || item.price === undefined || item.price === 0) {
        skippedMissingPrices++;
        continue;
      }

      const canonicalId = getCanonicalProductId(item.upc, item.name);
      
      // Skip if we've already added pricing for this product in this store
      if (seenProducts.has(`${storeId}-${canonicalId}`)) {
        continue;
      }
      seenProducts.add(`${storeId}-${canonicalId}`);
      
      // Generate unique pricing ID to avoid conflicts
      const uniqueSuffix = !item.upc ? `-${item.item_id}` : '';
      const pricingId = `${storeId}-${canonicalId}${uniqueSuffix}`;
      
      await db.insert(schema.pricing).values({
        id: pricingId,
        productId: canonicalId,
        storeId: storeId,
        price: item.price,
        rawName: item.name,
        validUntil: item.valid_to ? new Date(item.valid_to) : null,
        updatedAt: now,
      }).onConflictDoNothing();
      
      totalPricing++;
    }
    
    console.log(`  ✅ ${store?.name}: inserted ${seenProducts.size} pricing records (skipped ${skippedMissingPrices} missing prices)`);
  }


  // Summary
  console.log(`\n✅ Seed complete!`);
  console.log(`   - ${productsToInsert.length} products`);
  console.log(`   - ${totalPricing} pricing records`);
  console.log(`   - ${STORES.length} stores`);

  // Verify counts
  const productCount = await db.query.products.findMany();
  const pricingCount = await db.query.pricing.findMany();
  const storeCount = await db.query.stores.findMany();
  
  console.log(`\n📊 Database totals:`);
  console.log(`   - ${productCount.length} products`);
  console.log(`   - ${pricingCount.length} pricing records`);
  console.log(`   - ${storeCount.length} stores`);

  // Show cross-store price comparison samples
  console.log(`\n🔍 Cross-store price comparison samples:`);
  
  const allProducts = await db.query.products.findMany();
  const allPricing = await db.query.pricing.findMany();
  const allStores = await db.query.stores.findMany();
  
  // Group pricing by product to find items available at multiple stores
  const pricingByProduct = new Map<string, typeof allPricing>();
  for (const p of allPricing) {
    if (!pricingByProduct.has(p.productId)) {
      pricingByProduct.set(p.productId, []);
    }
    pricingByProduct.get(p.productId)!.push(p);
  }

  // Show 5 sample products that exist in multiple stores
  let shown = 0;
  for (const [productId, pricings] of pricingByProduct) {
    if (shown >= 5) break;
    if (pricings.length < 2) continue;
    
    const product = allProducts.find(p => p.id === productId);
    if (!product) continue;

    console.log(`\n   "${product.normalizedName}"`);
    if (product.upc) console.log(`   UPC: ${product.upc}`);
    
    for (const pricing of pricings) {
      const store = allStores.find(s => s.id === pricing.storeId);
      if (store) {
        console.log(`     ${store.name}: $${pricing.price.toFixed(2)}`);
      }
    }
    shown++;
  }

  sqlite.close();
  console.log("\n✨ Seed completed successfully!");
}

seed().catch((error) => {
  console.error("❌ Seed failed:", error);
  process.exit(1);
});
