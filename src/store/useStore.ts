import { create } from 'zustand';
import { persist, type PersistOptions } from 'zustand/middleware';
import type { ShoppingListItem, UnmatchedItem } from '@/lib/types';

export type StoreSelection = {
  id: string;
  name: string;
  chain: string;
  logoColor: string;
};

const AVAILABLE_STORES: StoreSelection[] = [
  { id: 'nofrills-queenwest', name: 'No Frills', chain: 'no-frills', logoColor: '#00A651' },
  { id: 'walmart-001', name: 'Walmart', chain: 'walmart', logoColor: '#0071CE' },
  { id: 'loblaws-queenossington', name: 'Loblaws', chain: 'loblaws', logoColor: '#E31837' },
];

interface RecentScan {
  id: string;
  itemCount: number;
  savings: number;
  createdAt: Date;
}

interface AppState {
  // Store selection
  selectedStore: StoreSelection;
  setSelectedStore: (store: StoreSelection) => void;

  // User's shopping list
  shoppingList: ShoppingListItem[];
  addToList: (product: ShoppingListItem) => void;
  removeFromList: (productId: string) => void;
  clearList: () => void;
  isInList: (productId: string) => boolean;
  editShoppingListItem: (productId: string, updates: Partial<Omit<ShoppingListItem, 'id'>>) => void;
  addManualItem: (item: { name: string; price?: number; quantity?: number }) => void;

  // Unmatched items (detected by Gemini but not found in database)
  unmatchedItems: UnmatchedItem[];
  addUnmatchedItem: (item: UnmatchedItem) => void;
  clearUnmatchedItems: () => void;
  removeUnmatchedItem: (id: string) => void;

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
      selectedStore: AVAILABLE_STORES[0],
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

      // Edit shopping list item
      editShoppingListItem: (productId, updates) =>
        set((state) => ({
          shoppingList: state.shoppingList.map((item) =>
            item.id === productId ? { ...item, ...updates } : item
          ),
        })),

      // Add manual item (user-created item with just name/price/qty)
      addManualItem: (itemData) =>
        set((state) => {
          const newItem: ShoppingListItem = {
            id: `manual-${Date.now()}`,
            name: itemData.name,
            price: itemData.price ?? 0,
            quantity: itemData.quantity ?? 1,
            checked: false,
            bestPrice: null,
            bestStore: null,
            savings: 0,
            flyerProofUrl: null,
          };
          // Check for duplicate by name
          const exists = state.shoppingList.some(
            (p) => p.name.toLowerCase() === newItem.name.toLowerCase()
          );
          if (exists) return state;
          return { shoppingList: [...state.shoppingList, newItem] };
        }),

      // Unmatched items
      unmatchedItems: [],
      addUnmatchedItem: (item) =>
        set((state) => {
          // Avoid duplicates by originalName
          const exists = state.unmatchedItems.some((u) => u.originalName === item.originalName);
          if (exists) return state;
          return { unmatchedItems: [...state.unmatchedItems, item] };
        }),
      clearUnmatchedItems: () => set({ unmatchedItems: [] }),
      removeUnmatchedItem: (id) =>
        set((state) => ({
          unmatchedItems: state.unmatchedItems.filter((u) => u.id !== id),
        })),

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
          ].slice(0, 10),
        })),

      // Postal code
      postalCode: 'M6H 1L9',
      setPostalCode: (code) => set({ postalCode: code }),
    }),
    {
      name: 'cartly-storage-v2',
      // Strip any large data from persisted state to avoid QuotaExceededError.
      partialize: (state) => ({
        selectedStore: state.selectedStore,
        shoppingList: state.shoppingList.map((item) => {
          // Safely strip any known large fields regardless of type
          const { flyerProofUrl, ...rest } = item as { flyerProofUrl?: unknown };
          return rest;
        }),
        unmatchedItems: state.unmatchedItems,
        recentScans: state.recentScans.slice(0, 10),
        postalCode: state.postalCode,
      }),
      // Handle write failures gracefully — fall back to in-memory
      writeFailHandler: (error: unknown) => {
        console.warn('[cartly-storage] localStorage write failed, continuing in memory-only mode:', error);
      },
    } as PersistOptions<AppState, { selectedStore: StoreSelection; shoppingList: Record<string, unknown>[]; unmatchedItems: UnmatchedItem[]; recentScans: RecentScan[]; postalCode: string; }>
  )
);

export { AVAILABLE_STORES };
