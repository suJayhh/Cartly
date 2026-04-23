import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product, Store, ScanItem } from '@/lib/types';

export type StoreSelection = {
  id: string;
  name: string;
  chain: string;
  logoColor: string;
};

const AVAILABLE_STORES: StoreSelection[] = [
  { id: 'walmart', name: 'Walmart', chain: 'walmart', logoColor: '#0071CE' },
  { id: 'no-frills', name: 'No Frills', chain: 'no-frills', logoColor: '#00A651' },
  { id: 'loblaws', name: 'Loblaws', chain: 'loblaws', logoColor: '#E31837' },
];

interface RecentScan {
  id: string;
  imageUrl: string;
  itemCount: number;
  savings: number;
  createdAt: Date;
}

interface ShoppingListItem extends Product {
  price: number;
  salePrice?: number;
  isOnSale: boolean;
  storePrices?: {
    storeId: string;
    storeName: string;
    price: number;
  }[];
  matchConfidence?: number;
}

interface AppState {
  // Store selection
  selectedStore: StoreSelection;
  setSelectedStore: (store: StoreSelection) => void;
  
  // User's shopping list (full product objects for UI)
  shoppingList: ShoppingListItem[];
  addToList: (product: ShoppingListItem) => void;
  removeFromList: (productId: string) => void;
  clearList: () => void;
  isInList: (productId: string) => boolean;
  
  // Recent scans (history)
  recentScans: RecentScan[];
  addScan: (scan: Omit<RecentScan, 'id' | 'createdAt'>) => void;
  
  // Postal code
  postalCode: string;
  setPostalCode: (code: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Store selection
      selectedStore: AVAILABLE_STORES[0], // Default to Walmart
      setSelectedStore: (store) => set({ selectedStore: store }),
      
      // Shopping list
      shoppingList: [],
      addToList: (product) =>
        set((state) => {
          const exists = state.shoppingList.some((p) => p.id === product.id);
          if (exists) return state;
          return { shoppingList: [...state.shoppingList, product] };
        }),
      removeFromList: (productId) =>
        set((state) => ({
          shoppingList: state.shoppingList.filter((p) => p.id !== productId),
        })),
      clearList: () => set({ shoppingList: [] }),
      isInList: (productId) => get().shoppingList.some((p) => p.id === productId),
      
      // Recent scans
      recentScans: [],
      addScan: (scan) =>
        set((state) => ({
          recentScans: [
            {
              ...scan,
              id: Date.now().toString(),
              createdAt: new Date(),
            },
            ...state.recentScans,
          ].slice(0, 10), // Keep only last 10 scans
        })),
      
      // Postal code
      postalCode: '',
      setPostalCode: (code) => set({ postalCode: code }),
    }),
    {
      name: 'cartly-storage-v2',
    }
  )
);

export { AVAILABLE_STORES };
export type { ShoppingListItem, RecentScan };
