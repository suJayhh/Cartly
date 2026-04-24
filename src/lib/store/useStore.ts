/**
 * Zustand store for Cartly PWA
 * Manages selected store, cart/shopping list, postal code, scan results, and device ID
 *
 * All IDs are numbers to match the Drizzle schema (integer PKs).
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CartlyStore, ScanItemLegacy, ScanResultLegacy, Location, StoreWithDistance } from '../types';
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

      // Selected Store - current store ID (number) and name
      selectedStore: {
        storeId: null,
        storeName: null,
      },

      // Cart/Shopping List - array of product IDs (numbers)
      cart: [],

      // Postal Code - user's detected/entered postal code for store filtering
      postalCode: null,

      // Location - user's detected/entered location for proximity calculations
      location: null,

      // Scan Results - array of scanned items from last analysis
      scanResults: null,

      // Device ID - unique identifier for the user
      deviceId: null,

      // Scan History
      scanHistory: [],

      // ========================
      // Actions
      // ========================

      addScan: (scan) => {
        const { scanHistory } = get();
        set({
          scanHistory: [
            { ...scan, date: new Date().toISOString() },
            ...(scanHistory || [])
          ]
        });
      },

      /**
       * Set the currently selected store
       */
      setSelectedStore: (storeId: number, storeName: string) => {
        set({
          selectedStore: {
            storeId,
            storeName,
          },
        });
      },

      /**
       * Clear the selected store
       */
      clearSelectedStore: () => {
        set({
          selectedStore: {
            storeId: null,
            storeName: null,
          },
        });
      },

      /**
       * Add a product to the shopping list
       */
      addToList: (productId: number) => {
        const { cart } = get();
        // Prevent duplicates
        if (!cart.includes(productId)) {
          set({ cart: [...cart, productId] });
        }
      },

      /**
       * Remove a product from the shopping list
       */
      removeFromList: (productId: number) => {
        const { cart } = get();
        set({ cart: cart.filter((id) => id !== productId) });
      },

      /**
       * Clear all items from the shopping list
       */
      clearList: () => {
        set({ cart: [] });
      },

      /**
       * Check if a product is in the shopping list
       */
      isInList: (productId: number) => {
        return get().cart.includes(productId);
      },

      /**
       * Set the user's postal code for store filtering
       */
      setPostalCode: (code: string) => {
        set({ postalCode: code });
      },

      /**
       * Set the user's location for store proximity calculations
       */
      setLocation: (location: Location | null) => {
        set({ location });
      },

      /**
       * Set scan results from an image analysis
       */
      setScanResults: (items: ScanItemLegacy[]) => {
        const totalSavings = items.reduce((sum, item) => {
          return sum + (item.potentialSavings || 0);
        }, 0);

        const scanResult: ScanResultLegacy = {
          id: `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`,
          items,
          totalSavings,
          createdAt: new Date(),
        };

        set({ scanResults: scanResult });
      },

      /**
       * Clear scan results
       */
      clearScanResults: () => {
        set({ scanResults: null });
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
        cart: state.cart,
        deviceId: state.deviceId,
        postalCode: state.postalCode,
      }),

      // Merge persisted state — handle migration from old string-based cart
      merge: (persisted, current) => {
        const persistedAny = persisted as Record<string, unknown>;
        // Migrate cart from string[] to number[] if needed
        if (Array.isArray(persistedAny?.cart)) {
          persistedAny.cart = persistedAny.cart.map((id: unknown) =>
            typeof id === 'string' ? parseInt(id, 10) : id
          ).filter((id: unknown): id is number => typeof id === 'number' && !isNaN(id));
        }
        // Migrate selectedStore.storeId from string to number if needed
        if (persistedAny?.selectedStore && typeof (persistedAny.selectedStore as Record<string, unknown>).storeId === 'string') {
          const parsed = parseInt((persistedAny.selectedStore as Record<string, unknown>).storeId as string, 10);
          (persistedAny.selectedStore as Record<string, unknown>).storeId = isNaN(parsed) ? null : parsed;
        }
        return {
          ...current,
          ...(persistedAny as object),
        };
      },
    }
  )
);

// Selectors for commonly used state slices
export const selectSelectedStore = (state: CartlyStore) => state.selectedStore;
export const selectCart = (state: CartlyStore) => state.cart;
export const selectCartCount = (state: CartlyStore) => state.cart.length;
export const selectPostalCode = (state: CartlyStore) => state.postalCode;
export const selectScanResults = (state: CartlyStore) => state.scanResults;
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
      if (store.lat !== undefined && store.lng !== undefined) {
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
