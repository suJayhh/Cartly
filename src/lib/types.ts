/**
 * Cartly Core Type Definitions
 *
 * Aligned with actual Drizzle ORM schema:
 * - products: id (text), upc, normalizedName, brand, standardUnit, createdAt
 * - stores: id (text), name, slug, logoUrl, flyerUrl, createdAt, lat, lng, postalCode
 * - pricing: id (text), productId (text), storeId (text), price, rawName, unitSize, unitPrice, flyerProofUrl, validUntil, updatedAt
 * - users: id (text), deviceId, homeLocation, createdAt
 * - scanHistory: id (text), userId (text), storeId (text), scannedAt
 * - scanItems: id (text), scanId (text), productId (text), priceFound, homeStorePrice, bestStoreId (text), bestPrice, savings
 */

// ─── Product ─────────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  upc: string | null;
  normalizedName: string | null;
  brand: string | null;
  category: string | null;
  standardUnit: string | null;
  createdAt: Date;
}

// ─── Store ───────────────────────────────────────────────────────────────────

export interface Store {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  flyerUrl: string | null;
  lat: number | null;
  lng: number | null;
  postalCode: string | null;
  createdAt: Date;
}

// ─── Pricing ─────────────────────────────────────────────────────────────────

export interface Pricing {
  id: string;
  productId: string;
  storeId: string;
  price: number;
  rawName: string | null;
  unitSize: string | null;
  unitPrice: number | null;
  flyerProofUrl: string | null;
  validUntil: Date | null;
  updatedAt: Date;
}

// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  deviceId: string;
  homeLocation: string | null;
  createdAt: Date;
}

// ─── Scan History ────────────────────────────────────────────────────────────

export interface ScanHistory {
  id: string;
  userId: string;
  storeId: string;
  scannedAt: Date;
}

export interface ScanItem {
  id: string;
  scanId: string;
  productId: string;
  priceFound: number;
  homeStorePrice: number | null;
  bestStoreId: string | null;
  bestPrice: number | null;
  savings: number | null;
}

// ─── Scan Result (API response shape) ────────────────────────────────────────

export interface ScanResult {
  matched: boolean;
  match?: {
    productId: string;
    productName: string;
    brand?: string | null;
    confidence: number;
    strategy: 'upc' | 'fuzzy' | 'gemini' | 'none';
    standardUnit?: string | null;
  };
  prices?: StorePriceResult[];
  bestPrice?: number | null;
  bestPriceStore?: string | null;
  averagePrice?: number | null;
  priceRange?: { min: number; max: number } | null;
  flyerDealsCount?: number;
  savings?: SavingsInfo | null;
}

export interface StorePriceResult {
  storeId: string;
  storeName: string;
  storeSlug?: string;
  storeLogoUrl?: string | null;
  price: number;
  unitPrice?: number | null;
  unitSize?: string | null;
  rawName?: string | null;
  flyerProofUrl?: string | null;
  validUntil?: Date | null;
  isFlyerDeal: boolean;
  isBestPrice: boolean;
}

export interface SavingsInfo {
  homeStorePrice: number;
  bestPrice: number;
  bestPriceStore: string;
  amount: number;
  percentage: number;
  isFlyerDeal: boolean;
}

// ─── Shopping List ───────────────────────────────────────────────────────────

export interface ShoppingListItem {
  id: string; // This is the productId
  name: string;
  brand?: string | null;
  price: number;
  quantity: number;
  checked: boolean;
  bestPrice?: number | null;
  bestStore?: string | null;
  savings?: number;
  imageUrl?: string | null;
  flyerProofUrl?: string | null;
  flyerDeal?: boolean;
  isBestPrice?: boolean;
}
// --- Unmatched Item ------------------------------------------------------------

export interface UnmatchedItem {
  id: string;
  originalName: string;
  scanImageUrl?: string | null;
  addedAt: Date;
}


// ─── Location ────────────────────────────────────────────────────────────────

export interface Location {
  lat: number;
  lng: number;
}

// ─── Store with distance (for nearby stores) ─────────────────────────────────

export interface StoreWithDistance extends Store {
  distance?: number;
}

// ─── Pricing API Response (from /api/pricing) ──────────────────────────────

export interface PricingApiResponse {
  pricing: StorePriceResult[];
}

// ─── Cartly Global Store (Zustand) ──────────────────────────────────────────

export interface CartlyStore {
  selectedStore: {
    id: string | null;
    name: string | null;
  } | null;
  shoppingList: ShoppingListItem[];
  unmatchedItems: { id: string; originalName: string; suggestedName: string | null }[];
  postalCode: string | null;
  location: Location | null;
  deviceId: string | null;
  scanHistory: { imageUrl: string; itemCount: number; savings: number; date: string }[];
  
  // ---- Primary Actions ----
  setSelectedStore: (store: { id: string; name: string } | null) => void;
  addToShoppingList: (item: ShoppingListItem) => void;
  removeFromShoppingList: (productId: string) => void;
  editShoppingListItem: (productId: string, updates: Partial<Omit<ShoppingListItem, 'id'>>) => void;
  addManualItem: (name: string, price: number) => void;
  toggleItemChecked: (productId: string) => void;
  clearShoppingList: () => void;
  setPostalCode: (code: string | null) => void;
  setLocation: (location: Location | null) => void;
  addScan: (scan: { imageUrl: string; itemCount: number; savings: number }) => void;
  addUnmatchedItem: (item: { originalName: string; suggestedName?: string }) => void;
  removeUnmatchedItem: (id: string) => void;
  clearUnmatchedItems: () => void;
  getDeviceId: () => string;

  // ---- Convenience Aliases ----
  addToList: (item: ShoppingListItem) => void;
  removeFromList: (productId: string) => void;
  isInList: (productId: string) => boolean;
  clearList: () => void;
  removeItem: (productId: string) => void;
}

// ─── API Response Wrappers ───────────────────────────────────────────────────

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}


// Legacy types for useStore (deprecated - using new client-side approach)
export interface ScanItemLegacy {
  id: string;
  productId: string;
  productName: string;
  brand?: string;
  price: number;
  homeStorePrice?: number;
  bestPrice?: number;
  potentialSavings?: number;
}

export interface ScanResultLegacy {
  id: string;
  items: ScanItemLegacy[];
  totalSavings: number;
  createdAt: Date;
}
