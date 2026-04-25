/**
 * Zustand store for Cartly PWA
 * Manages selected store, cart/shopping list, postal code, scan results, and device ID
 *
 * All IDs are numbers to match the Drizzle schema (integer PKs).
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

      /**
       * Add a product to the shopping list
       */
      addToShoppingList: (item: ShoppingListItem) => {
        const { shoppingList } = get();
        // Prevent duplicates by checking if productId exists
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

      /**
       * Get or generate a unique device ID
       * ID is persisted to localStorage via Zustand persist middleware
       */
      getDeviceId: () => {
        const { deviceId } = get();

        if (deviceId) {
          return deviceId;
        }

        // Generate new device ID
        const newDeviceId = generateDeviceId();
        set({ deviceId: newDeviceId });
        return newDeviceId;
      },
    }),
    {
      // Configure persistence
      name: 'cartly-storage',
      storage: createJSONStorage(() => localStorage),

      // Only persist these fields
      partialize: (state) => ({
        shoppingList: state.shoppingList,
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
 * @param stores - array of stores with lat/lng coordinates
 * @returns stores sorted by distance from user's location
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
