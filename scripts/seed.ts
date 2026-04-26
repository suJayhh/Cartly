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
  generic_name?: string;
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

/**
 * Auto-detect product category from normalized name using keyword heuristics.
 * Categories align with Gemini extraction: produce, dairy, pantry, bakery, meat, frozen, beverages, snacks, other
 */
function detectCategory(normalizedName: string): string {
  const n = normalizedName.toLowerCase();

  // Produce - fresh fruits, vegetables, herbs, mushrooms
  const produceKeywords = [
    'apple', 'banana', 'orange', 'lemon', 'lime', 'grape', 'strawberr', 'blueberr', 'raspberr',
    'blackberr', 'peach', 'pear', 'plum', 'nectarine', 'cherr', 'mango', 'papaya', 'pineapple',
    'melon', 'watermelon', 'cantaloupe', 'avocado', 'kiwi', 'pomegranate', 'fig', 'guava',
    'tomato', 'cucumber', 'lettuce', 'spinach', 'kale', 'arugula', 'cabbage', 'broccoli',
    'cauliflower', 'celery', 'carrot', 'onion', 'shallot', 'garlic', 'ginger', 'potato',
    'sweet potato', 'yam', 'pepper', 'bell pepper', 'zucchini', 'eggplant', 'squash',
    'mushroom', 'herb', 'cilantro', 'parsley', 'basil', 'mint', 'rosemary', 'thyme',
    'green bean', 'pea', 'corn on the cob', 'radish', 'beet', 'turnip', 'parsnip',
    'bok choy', 'brussels sprout', 'asparagus', 'artichoke', 'leek', 'okra',
    'fresh herb', 'salad', 'greens', 'microgreen', 'sprout', 'coleslaw',
    'cassava', 'chayote', 'tulip', 'orchid', 'bouquet', 'flower', 'planter',
    'crown', 'seedless', 'cucumbers', 'mandarin', 'clementine', 'tangerine',
    'grapefruit', 'coconut', 'dates', 'plantain', 'taro',
  ];
  for (const kw of produceKeywords) {
    if (n.includes(kw)) return 'produce';
  }

  // Dairy - milk, cheese, yogurt, butter, eggs, cream
  const dairyKeywords = [
    'milk', 'cheese', 'cheddar', 'mozzarella', 'parmesan', 'gouda', 'brie', 'feta',
    'cream cheese', 'cottage cheese', 'ricotta', 'yogurt', 'yogourt', 'kefir',
    'butter', 'margarine', 'cream', 'sour cream', 'whipping cream', 'half and half',
    'egg', 'eggs', 'dairy', 'fromage', 'burrata', 'paneer', 'mascarpone',
    'lactose', 'ice cream', 'icecream', 'gelato', 'frozen yogurt', 'novelties',
    'mochi', 'sherbet', 'sorbet', 'popsicle', 'freezie',
    'buttermilk', 'eggnog', 'creamer', 'coffee cream',
  ];
  for (const kw of dairyKeywords) {
    if (n.includes(kw)) return 'dairy';
  }

  // Frozen (detect AFTER dairy for ice cream overlap)
  const frozenKeywords = [
    'frozen', 'freezer', 'ice cream', 'icecream', 'gelato', 'novelties',
    'mochi ice', 'sorbet', 'sherbet', 'popsicle',
  ];
  for (const kw of frozenKeywords) {
    if (n.includes(kw)) return 'frozen';
  }

  // Bakery - bread, baked goods, tortillas
  const bakeryKeywords = [
    'bread', 'bagel', 'baguette', 'bun', 'roll', 'croissant', 'muffin',
    'english muffin', 'tortilla', 'pita', 'naan', 'flatbread', 'ciabatta',
    'brioche', 'sourdough', 'rye bread', 'focaccia', 'wrap',
    'pastry', 'danish', 'donut', 'doughnut', 'cake', 'cupcake', 'pie',
    'bakery', 'baked', 'loaf', 'baking', 'cookie', 'biscuit',
    'pancake', 'waffle', 'crepe', 'scone',
  ];
  for (const kw of bakeryKeywords) {
    if (n.includes(kw)) return 'bakery';
  }

  // Meat - fresh meat, poultry, seafood, deli
  const meatKeywords = [
    'chicken', 'beef', 'pork', 'lamb', 'veal', 'turkey', 'duck', 'goat',
    'bacon', 'sausage', 'ham', 'steak', 'roast', 'chop', 'rib', 'tenderloin',
    'ground beef', 'ground pork', 'ground chicken', 'ground turkey', 'mince',
    'wing', 'drumstick', 'thigh', 'breast', 'leg',
    'salmon', 'tuna', 'shrimp', 'cod', 'halibut', 'trout', 'tilapia', 'haddock',
    'mussel', 'oyster', 'clam', 'crab', 'lobster', 'scallop', 'seafood', 'fish',
    'deli', 'kolbassa', 'salami', 'prosciutto', 'pepperoni', 'bologna',
    'meatball', 'burger', 'patty', 'kebab', 'kebob',
    'pinty', 'maple lodge', 'maple leaf', 'marcangelo', 'schneiders',
    'halal', 'merguez', 'chorizo', 'andouille', 'bratwurst',
    'pierogi', 'pelmeni', 'gyoza', 'dumpling', 'potsticker',
    'canned tuna', 'canned salmon', 'anchov', 'sardine',
  ];
  for (const kw of meatKeywords) {
    if (n.includes(kw)) return 'meat';
  }

  // Beverages
  const beverageKeywords = [
    'juice', 'drink', 'soda', 'pop', 'cola', 'water', 'sparkling',
    'coffee', 'tea', 'latte', 'cappuccino', 'espresso', 'mocha',
    'energy drink', 'gatorade', 'powerade', 'vitamin water',
    'lemonade', 'iced tea', 'smoothie', 'nectar', 'coconut water',
    'kombucha', 'protein shake', 'beverage', 'beverages', 'drinkable',
    'latt', 'brew', 'cold brew', 'chai', 'matcha',
  ];
  for (const kw of beverageKeywords) {
    if (n.includes(kw)) return 'beverages';
  }

  // Snacks
  const snackKeywords = [
    'chip', 'crisp', 'popcorn', 'pretzel', 'cracker', 'snack',
    'chocolate', 'candy', 'gummy', 'licorice', 'marshmallow',
    'granola bar', 'protein bar', 'trail mix', 'nut mix', 'mixed nuts',
    'cookie', 'biscuit', 'wafer', 'macaron',
    'fruit snack', 'fruit leather', 'pudding', 'jello', 'gelatin',
    'snack pack', 'lunch kit', 'lunchable',
    'nuts', 'almond', 'cashew', 'peanut', 'pistachio', 'walnut', 'pecan',
    'seed', 'sunflower seed', 'pumpkin seed',
    'dried fruit', 'raisin', 'craisin', 'apricot', 'date', 'prune',
    'jerky', 'meat stick', 'pepperette',
    'cheesestring', 'cheese string', 'cheestring',
  ];
  for (const kw of snackKeywords) {
    if (n.includes(kw)) return 'snacks';
  }

  // Pantry - everything else shelf-stable
  const pantryKeywords = [
    'rice', 'pasta', 'noodle', 'spaghetti', 'penne', 'macaroni', 'fusilli',
    'lasagna', 'linguine', 'ravioli', 'tortellini', 'gnocchi', 'orzo',
    'flour', 'sugar', 'baking', 'yeast', 'baking soda', 'baking powder',
    'vanilla extract', 'cocoa', 'chocolate chip', 'sprinkle',
    'oil', 'vinegar', 'olive oil', 'canola', 'vegetable oil', 'coconut oil',
    'cooking spray', 'pam', 'shortening', 'lard',
    'salt', 'pepper', 'spice', 'seasoning', 'herb', 'oregano', 'paprika',
    'cumin', 'cinnamon', 'nutmeg', 'turmeric', 'chili powder', 'garlic powder',
    'onion powder', 'curry', 'garam masala',
    'sauce', 'ketchup', 'mustard', 'mayo', 'mayonnaise', 'relish', 'pickle',
    'salsa', 'hot sauce', 'soy sauce', 'fish sauce', 'oyster sauce', 'hoisin',
    'bbq sauce', 'barbecue', 'marinade', 'dressing', 'vinaigrette',
    'tomato sauce', 'tomato paste', 'pasta sauce', 'alfredo', 'pesto',
    'canned', 'can ', 'can of', 'tin ', 'tin of',
    'bean', 'chickpea', 'lentil', 'legume', 'kidney bean', 'black bean',
    'baked bean', 'refried bean',
    'soup', 'broth', 'stock', 'bouillon', 'ramen', 'pho',
    'cereal', 'oatmeal', 'oats', 'granola', 'muesli', 'porridge',
    'jam', 'jelly', 'marmalade', 'preserve', 'peanut butter', 'nutella',
    'honey', 'maple syrup', 'syrup', 'molasses', 'agave',
    'canned fruit', 'canned vegetable', 'canned corn', 'canned pea',
    'tuna', 'salmon', 'sardine', 'anchov', 'clam', 'oyster',
    'bread crumb', 'panko', 'crouton', 'stuffing',
    'condiment', 'gravy', 'dip', 'hummus', 'tahini',
    'baby food', 'formula', 'puree', 'pouch',
    'dog food', 'cat food', 'pet food', 'treat', 'kibble',
    'protein powder', 'supplement', 'vitamin',
    'pickled', 'preserve', 'canned', 'jarred', 'tinned',
    'olive', 'caper', 'sun dried tomato', 'artichoke heart',
  ];
  for (const kw of pantryKeywords) {
    if (n.includes(kw)) return 'pantry';
  }

  return 'other';
}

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
    genericName: string | null;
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
          genericName: item.generic_name || null,
          standardUnit: item.standard_unit || "each",
          upc,
        });
      }
    }
  }
  
  console.log(`  Found ${productMap.size} unique products across all stores`);

  // 3. Insert all canonical products with category auto-detection
  const productsToInsert = Array.from(productMap.values()).map(p => ({
    id: p.canonicalId,
    upc: p.upc,
    normalizedName: p.normalizedName,
    brand: p.brand,
    genericName: p.genericName,
    standardUnit: p.standardUnit,
    category: detectCategory(p.normalizedName),
    createdAt: now,
  }));

  if (productsToInsert.length > 0) {
    await db.insert(schema.products).values(productsToInsert).onConflictDoNothing();
    console.log(`  ✅ Inserted ${productsToInsert.length} products`);
  }

  // 3b. Update categories for existing products that don't have one yet
  console.log("\n🏷️  Updating categories for existing products...");
  const allExisting = await db.query.products.findMany();
  let updatedCount = 0;
  for (const product of allExisting) {
    if (!product.category || product.category === "") {
      const detectedCategory = detectCategory(product.normalizedName);
      await db
        .update(schema.products)
        .set({ category: detectedCategory })
        .where(eq(schema.products.id, product.id));
      updatedCount++;
    }
  }
  console.log(`  ✅ Updated categories for ${updatedCount} products`);

  // Show category distribution
  const productsForCatDist = await db.query.products.findMany();
  const catDist: Record<string, number> = {};
  for (const p of productsForCatDist) {
    const cat = p.category || "uncategorized";
    catDist[cat] = (catDist[cat] || 0) + 1;
  }
  console.log("   Category distribution:");
  for (const [cat, count] of Object.entries(catDist).sort()) {
    console.log(`     ${cat}: ${count}`);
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
