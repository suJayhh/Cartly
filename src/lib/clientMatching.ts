/**
 * Client-side Product Matching
 * Simple normalization-based matching for MVP
 */

import type { ShoppingListItem } from '@/lib/types';

// Types
export interface ProductItem {
  item_id: number;
  name: string;
  brand: string;
  price: number;
  source_store: string;
  upc: string;
  normalized_name: string;
  image_url?: string | null;
  valid_to?: string | null;
  flyer_proof_url?: string | null;
}

export interface StorePrice {
  storeId: string;
  storeName: string;
  price: number;
}

export interface MatchResult {
  originalItem: string;
  matched: boolean;
  matchedProduct?: ProductItem;
  cheapestPrice?: number;
  cheapestStore?: string;
  savings?: number;
  storePrices?: StorePrice[];
}

/**
 * Convert a MatchResult to a ShoppingListItem for the store
 */
export function matchToShoppingListItem(match: MatchResult): ShoppingListItem | null {
  if (!match.matched || !match.matchedProduct) return null;

  const product = match.matchedProduct;

  return {
    id: String(product.item_id),
    name: product.name,
    brand: product.brand || null,
    price: product.price,
    quantity: 1,
    checked: false,
    bestPrice: match.cheapestPrice ?? product.price,
    bestStore: match.cheapestStore ?? product.source_store,
    savings: match.savings ?? 0,
    flyerProofUrl: product.flyer_proof_url || null,
    flyerDeal: !!product.flyer_proof_url,
  };
}

/**
 * Normalize a string for comparison
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    // Remove common container/quantity phrasing to improve matching accuracy
    .replace(/\b(bag of|carton of|bunch of|pack of|box of|container of|bottle of|can of)\b/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if a normalized query matches a normalized product name
 * Uses token-based matching for flexibility
 */
export function isMatch(query: string, productNormalizedName: string): boolean {
  const q = normalize(query);
  const p = normalize(productNormalizedName);
  
  // Exact match
  if (q === p) return true;
  
  // Check if all query tokens exist in product name
  const queryTokens = q.split(' ').filter(t => t.length > 2);
  const productTokens = p.split(' ').filter(t => t.length > 2);
  
  // At least 70% of query tokens should match
  const matches = queryTokens.filter(qt => 
    productTokens.some(pt => pt.includes(qt) || qt.includes(pt))
  );
  
  return matches.length >= Math.max(1, Math.floor(queryTokens.length * 0.6));
}

/**
 * Load products from the JSON file
 */
export async function loadProducts(): Promise<ProductItem[]> {
  const res = await fetch('/products-grocery.json');
  const data = await res.json();
  return data.items;
}

const STORE_DISPLAY_NAMES: Record<string, string> = {
  'walmart': 'Walmart',
  'no-frills': 'No Frills',
  'loblaws': 'Loblaws',
  'zehrs': 'Zehrs',
  'real-canadian-superstore': 'Real Canadian Superstore',
  'food-basics': 'Food Basics',
  'metro': 'Metro',
  'sobeys': 'Sobeys',
  'fortinos': 'Fortinos',
  'great-canadian-superstore': 'Great Canadian Superstore',
  'freshco': 'FreshCo',
  'giant-tiger': 'Giant Tiger',
  'shoppers-drug-mart': 'Shoppers Drug Mart',
};

/**
 * Find prices across all stores for a given product
 */
function findStorePrices(product: ProductItem, allProducts: ProductItem[]): {
  cheapestPrice: number;
  cheapestStore: string;
  storePrices: StorePrice[];
} {
  // Find products with same normalized name from all stores (including this one)
  const sameProducts = allProducts.filter(p =>
    p.normalized_name === product.normalized_name
  );

  // Deduplicate by store — keep cheapest per store
  const byStore = new Map<string, ProductItem>();
  for (const p of sameProducts) {
    const existing = byStore.get(p.source_store);
    if (!existing || p.price < existing.price) {
      byStore.set(p.source_store, p);
    }
  }

  const storePrices: StorePrice[] = Array.from(byStore.entries()).map(([storeId, p]) => ({
    storeId,
    storeName: STORE_DISPLAY_NAMES[storeId] || storeId,
    price: p.price,
  }));

  if (storePrices.length === 0) {
    return {
      cheapestPrice: product.price,
      cheapestStore: product.source_store,
      storePrices: [{ storeId: product.source_store, storeName: STORE_DISPLAY_NAMES[product.source_store] || product.source_store, price: product.price }],
    };
  }

  const cheapest = storePrices.reduce((min, sp) => sp.price < min.price ? sp : min);

  return {
    cheapestPrice: cheapest.price,
    cheapestStore: cheapest.storeId,
    storePrices,
  };
}

/**
 * Match a single item against the product database
 */
export function matchSingleItem(
  item: string,
  products: ProductItem[]
): MatchResult {
  // Find matching products
  const matches = products.filter(p => isMatch(item, p.normalized_name));
  
  if (matches.length === 0) {
    return { originalItem: item, matched: false };
  }
  
  // Get the first/best match (could be enhanced with scoring)
  const bestMatch = matches[0];
  
  // Find cheapest option for this product
  const { cheapestPrice, cheapestStore, storePrices } = findStorePrices(bestMatch, products);
  
  // Calculate savings if current product isn't already cheapest
  const savings = bestMatch.price > cheapestPrice 
    ? Number((bestMatch.price - cheapestPrice).toFixed(2))
    : 0;
  
  return {
    originalItem: item,
    matched: true,
    matchedProduct: bestMatch,
    cheapestPrice,
    cheapestStore,
    savings,
    storePrices,
  };
}

/**
 * Match multiple items and calculate total savings
 */
export function matchItems(
  items: string[],
  products: ProductItem[]
): {
  results: MatchResult[];
  totalSavings: number;
  matchCount: number;
} {
  const results = items.map(item => matchSingleItem(item, products));
  
  const totalSavings = results.reduce((sum, r) => sum + (r.savings || 0), 0);
  const matchCount = results.filter(r => r.matched).length;
  
  return {
    results,
    totalSavings: Number(totalSavings.toFixed(2)),
    matchCount
  };
}
