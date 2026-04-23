import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";

const dbPath = path.join(__dirname, "..", "local.db");
const scraperDir = path.join(__dirname, "..", "scraper");

interface FlyerItem {
  item_id: string;
  name: string;
  brand: string;
  price: number;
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
  chainBrand: string;
  address: string;
  postalCode: string;
  latitude: number;
  longitude: number;
}

const STORES: StoreConfig[] = [
  // Walmart stores
  {
    id: "walmart-001",
    name: "Walmart",
    chainBrand: "Walmart",
    address: "Various locations",
    postalCode: "",
    latitude: 43.6532,
    longitude: -79.3832,
  },
  // No Frills stores
  {
    id: "nofrills-queenwest",
    name: "No Frills - Queen West",
    chainBrand: "No Frills",
    address: "123 Queen Street West",
    postalCode: "M6H 1L9",
    latitude: 43.6495,
    longitude: -79.3942,
  },
  {
    id: "nofrills-leslieville",
    name: "No Frills - Leslieville",
    chainBrand: "No Frills",
    address: "456 Queen Street East",
    postalCode: "M4M 2S5",
    latitude: 43.6617,
    longitude: -79.3406,
  },
  {
    id: "nofrills-parkdale",
    name: "No Frills - Parkdale",
    chainBrand: "No Frills",
    address: "789 Queen Street West",
    postalCode: "M6R 1J3",
    latitude: 43.6407,
    longitude: -79.4302,
  },
  // Loblaws stores
  {
    id: "loblaws-queenossington",
    name: "Loblaws - Queen & Ossington",
    chainBrand: "Loblaws",
    address: "123 Queen Street West",
    postalCode: "M6H 2H8",
    latitude: 43.6501,
    longitude: -79.4191,
  },
  {
    id: "loblaws-collegepark",
    name: "Loblaws - College Park",
    chainBrand: "Loblaws",
    address: "456 College Street",
    postalCode: "M5G 1R5",
    latitude: 43.6615,
    longitude: -79.3837,
  },
  {
    id: "loblaws-libertyvillage",
    name: "Loblaws - Liberty Village",
    chainBrand: "Loblaws",
    address: "789 Liberty Street",
    postalCode: "M6K 3C1",
    latitude: 43.6445,
    longitude: -79.4188,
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
        chainBrand: store.chainBrand,
        address: store.address,
        postalCode: store.postalCode,
        latitude: store.latitude,
        longitude: store.longitude,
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
    brand: string | null;
    category: string | null;
    standardUnit: string | null;
    imageUrl: string | null;
    upc: string | null;
  }
  
  const productMap = new Map<string, ProductInfo>();
  
  for (const storeId of Object.keys(STORE_DATA_FILES)) {
    const items = loadStoreItems(storeId);
    for (const item of items) {
      const canonicalId = getCanonicalProductId(item.upc, item.name);
      
      if (!productMap.has(canonicalId)) {
        productMap.set(canonicalId, {
          canonicalId,
          name: item.name,
          brand: item.brand || null,
          category: item.category || null,
          standardUnit: item.standard_unit || null,
          imageUrl: item.image_url || null,
          upc: item.upc || null,
        });
      }
    }
  }
  
  console.log(`  Found ${productMap.size} unique products across all stores`);

  // 3. Insert all canonical products
  const productsToInsert = Array.from(productMap.values()).map(p => ({
    id: p.canonicalId,
    upc: p.upc,
    name: p.name,
    brand: p.brand,
    category: p.category,
    standardUnit: p.standardUnit,
    imageUrl: p.imageUrl,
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
    
    for (const item of items) {
      const canonicalId = getCanonicalProductId(item.upc, item.name);
      
      // Skip if we've already added pricing for this product in this store
      if (seenProducts.has(`${storeId}-${canonicalId}`)) {
        continue;
      }
      seenProducts.add(`${storeId}-${canonicalId}`);
      
      const pricingId = `${storeId}-${item.item_id}`;
      
      await db.insert(schema.pricing).values({
        id: pricingId,
        productId: canonicalId,
        storeId: storeId,
        price: item.price,
        isOnSale: item.multi_buy !== null,
        validTo: new Date(item.valid_to),
      }).onConflictDoNothing();
      
      totalPricing++;
    }
    
    console.log(`  ✅ ${store?.name}: inserted ${seenProducts.size} pricing records`);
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
  
  // Group products by UPC for comparison
  const productsByUpc = new Map<string, typeof allProducts>();
  for (const product of allProducts) {
    if (product.upc) {
      if (!productsByUpc.has(product.upc)) {
        productsByUpc.set(product.upc, []);
      }
      productsByUpc.get(product.upc)!.push(product);
    }
  }

  // Show 5 sample products that exist in multiple stores
  let shown = 0;
  for (const [upc, products] of productsByUpc) {
    if (shown >= 5) break;
    if (products.length < 2) continue;
    
    const firstProduct = products[0];
    console.log(`\n   "${firstProduct.name}"`);
    console.log(`   UPC: ${upc}`);
    
    for (const product of products) {
      const pricing = allPricing.find(p => p.productId === product.id);
      const store = STORES.find(s => s.id === pricing?.storeId);
      if (pricing && store) {
        console.log(`     ${store.chainBrand}: $${pricing.price.toFixed(2)}`);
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
