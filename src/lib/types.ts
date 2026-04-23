/**
 * Type definitions for Cartly PWA
 * Aligned with database schema
 */

// Product interface matching the products table
export interface Product {
  id: number;
  upc?: string | null;
  name: string;
  normalizedName?: string;
  brand?: string | null;
  category?: string | null;
  standardUnit?: string | null;
  imageUrl?: string | null;
}

// Store interface matching the stores table
export interface Store {
  id: number;
  name: string;
  slug?: string;
  chainBrand?: string;
  logoUrl?: string | null;
  location?: string | null;
  address?: string | null;
  postalCode?: string | null;
  storeCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

// Scan item interface - individual item from a scan analysis
export interface ScanItem {
  id?: number;
  name: string;
  detectedPrice?: number | null;
  matchedPrice?: number | null;
  potentialSavings?: number | null;
  productId?: number | null;
  detectedName?: string;
}

// Scan result - collection of scanned items with summary
export interface ScanResult {
  id: number;
  items: ScanItem[];
  totalSavings: number;
  createdAt: Date;
}

// Pricing info for a product at a specific store
export interface Pricing {
  id: number;
  productId: number;
  storeId: number;
  price: number;
  rawName?: string;
  isOnSale?: boolean;
  salePrice?: number | null;
  validFrom?: Date | null;
  validTo?: Date | null;
  flyerProofUrl?: string | null;
  sourceUrl?: string | null;
}

// Selected store state
export interface SelectedStore {
  storeId: number | null;
  storeName: string | null;
}

// Location interface for coordinates
export interface Location {
  lat: number;
  lng: number;
}

// Store with distance (for proximity calculations)
export interface StoreWithDistance extends Store {
  distance?: number;
}

// Store state interface
export interface StoreState {
  // Selected Store
  selectedStore: SelectedStore;
  
  // Cart/Shopping List
  cart: string[];
  
  // Postal Code
  postalCode: string | null;
  
  // Location (from geolocation or postal code lookup)
  location: Location | null;
  
  // Scan Results
  scanResults: ScanResult | null;
  
  // Device ID
  deviceId: string | null;
}

// Store actions interface
export interface StoreActions {
  // Selected Store actions
  setSelectedStore: (storeId: number, storeName: string) => void;
  clearSelectedStore: () => void;
  
  // Cart actions
  addToList: (productId: string) => void;
  removeFromList: (productId: string) => void;
  clearList: () => void;
  isInList: (productId: string) => boolean;
  
  // Postal Code actions
  setPostalCode: (code: string) => void;
  
  // Location actions
  setLocation: (location: Location | null) => void;
  
  // Scan Results actions
  setScanResults: (items: ScanItem[]) => void;
  clearScanResults: () => void;
  
  // Device ID actions
  getDeviceId: () => string;
}

// Full store type combining state and actions
export type CartlyStore = StoreState & StoreActions;
