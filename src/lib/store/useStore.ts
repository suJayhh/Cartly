/**
 * Zustand store for Cartly PWA
 * Manages selected store, cart/shopping list, postal code, scan results, and device ID
 *
 * All IDs are strings to match the Drizzle schema (varchar PKs).
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CartlyStore, ScanItemLegacy, ScanResultLegacy, Location, StoreWithDistance, ShoppingListItem } from '../types';
import { calculateDistance } from '../location';

// Generate a unique device ID
const generateDeviceId = (): string => {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 15)}`;
};

export const useStore = create<CartlyStore>()(
  persist(
    (set, get) => ({
      // ========================
      // Initial State
      // ========================

      // Selected Store - current store ID and name
      selectedStore: {
        id: null,
        name: null,
      },

      // Shopping List - array of items
      shoppingList: [],

      // Unmatched Items - items that Gemini parsed but no DB match was found
      unmatchedItems: [],

      // Postal Code - user's detected/entered postal code for store filtering
      postalCode: null,

      // Location - user's detected/entered location for proximity calculations
      location: null,

      // Device ID - unique identifier for the user
      deviceId: null,

      // Scan History
      scanHistory: [],

      // ========================
      // Actions
      // ========================

      addScan: (scan: { imageUrl: string; itemCount: number; savings: number }) => {
        const { scanHistory } = get();
        set({
          scanHistory: [
            { ...scan, date: new Date().toISOString() },
            ...scanHistory
          ]
        });
      },

      /**
       * Set the currently selected store
       */
      setSelectedStore: (store: { id: string; name: string } | null) => {
        set({ selectedStore: store });
      },

      /**
       * Clear the selected store
       */
      clearSelectedStore: () => {
        set({ selectedStore: null });
      },

      // ---- Shopping List Core Actions ----

      /**
       * Add a product to the shopping list
       */
      addToShoppingList: (item: ShoppingListItem) => {
        const { shoppingList } = get();
        if (!shoppingList.some(existing => existing.id === item.id)) {
          set({ shoppingList: [...shoppingList, item] });
        }
      },

      /**
       * Remove a product from the shopping list
       */
      removeFromShoppingList: (productId: string) => {
        const { shoppingList } = get();
        set({ shoppingList: shoppingList.filter((item) => item.id !== productId) });
      },

      /**
       * Edit / update fields of a shopping list item (D4 — User Overrides)
       */
      editShoppingListItem: (productId: string, updates: Partial<Omit<ShoppingListItem, 'id'>>) => {
        const { shoppingList } = get();
        set({
          shoppingList: shoppingList.map((item) =>
            item.id === productId
              ? { ...item, ...updates }
              : item
          ),
        });
      },

      /**
       * Add a new manual item (no DB match) to shopping list (D4 — User Overrides)
       */
      addManualItem: (name: string, price: number) => {
        const newItem: ShoppingListItem = {
          id: `manual-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
          name,
          price,
          quantity: 1,
          checked: false,
          bestPrice: price,        // no cheaper alternative known
          bestStore: null,
          savings: 0,
          isBestPrice: true,
        };
        const { shoppingList } = get();
        set({ shoppingList: [...shoppingList, newItem] });
      },

      /**
       * Toggle item checked status
       */
      toggleItemChecked: (productId: string) => {
        const { shoppingList } = get();
        set({
          shoppingList: shoppingList.map((item) =>
            item.id === productId ? { ...item, checked: !item.checked } : item
          ),
        });
      },

      /**
       * Clear all items from the shopping list
       */
      clearShoppingList: () => {
        set({ shoppingList: [] });
      },

      // ---- Convenience Aliases (used by components) ----

      /** alias for addToShoppingList — used by ProductCard, scan/page */
      addToList: (item: ShoppingListItem) => {
        get().addToShoppingList(item);
      },

      /** alias for removeFromShoppingList — used by ProductCard, list/page */
      removeFromList: (productId: string) => {
        get().removeFromShoppingList(productId);
      },

      /** check if an item is already in the list — used by ProductCard */
      isInList: (productId: string) => {
        return get().shoppingList.some(item => item.id === productId);
      },

      /** alias for clearShoppingList — used by ShoppingListPanel, list/page */
      clearList: () => {
        get().clearShoppingList();
        // Also clear unmatched items for a full reset
        get().clearUnmatchedItems();
      },

      /** convenience name for removeFromShoppingList — used by ShoppingListPanel */
      removeItem: (productId: string) => {
        get().removeFromShoppingList(productId);
      },

      // ---- Postal Code / Location ----

      /**
       * Set the user's postal code for store filtering
       */
      setPostalCode: (code: string | null) => {
        set({ postalCode: code });
      },

      /**
       * Set the user's location for store proximity calculations
       */
      setLocation: (location: Location | null) => {
        set({ location });
      },

      // ---- Unmatched Items ----

      /** Add an item that couldn't be matched to the database */
      addUnmatchedItem: (item: { originalName: string; suggestedName?: string }) => {
        const { unmatchedItems } = get();
        if (!unmatchedItems.some(existing => existing.originalName === item.originalName)) {
          set({
            unmatchedItems: [...unmatchedItems, {
              id: `unmatched-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
              originalName: item.originalName,
              suggestedName: item.suggestedName ?? null,
            }],
          });
        }
      },

      /** Remove a single unmatched item */
      removeUnmatchedItem: (id: string) => {
        const { unmatchedItems } = get();
        set({ unmatchedItems: unmatchedItems.filter((item) => item.id !== id) });
      },

      /** Clear all unmatched items */
      clearUnmatchedItems: () => {
        set({ unmatchedItems: [] });
      },

      // ---- Device ID ----

      /**
       * Get or generate a unique device ID
       * ID is persisted to localStorage via Zustand persist middleware
       */
      getDeviceId: () => {
        const { deviceId } = get();

        if (deviceId) {
          return deviceId;
        }

        const newDeviceId = generateDeviceId();
        set({ deviceId: newDeviceId });
        return newDeviceId;
      },
    }),
    {
      name: 'cartly-storage',
      storage: createJSONStorage(() => localStorage),

      partialize: (state) => ({
        shoppingList: state.shoppingList,
        unmatchedItems: state.unmatchedItems,
        deviceId: state.deviceId,
        postalCode: state.postalCode,
        scanHistory: state.scanHistory,
      }),
    }
  )
);

// Selectors for commonly used state slices
export const selectSelectedStore = (state: CartlyStore) => state.selectedStore;
export const selectPostalCode = (state: CartlyStore) => state.postalCode;
export const selectLocation = (state: CartlyStore) => state.location;

/**
 * Selector to calculate nearby stores with distances
 */
export const selectNearbyStores = (stores: StoreWithDistance[], location?: {lat: number; lng: number}): StoreWithDistance[] => {
  if (!location) return stores;

  return stores
    .map((store) => {
      if (store.lat != null && store.lng != null) {
        return {
          ...store,
          distance: calculateDistance(
            location.lat, location.lng,
            store.lat, store.lng
          ),
        };
      }
      return store;
    })
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
};
export default useStore;
