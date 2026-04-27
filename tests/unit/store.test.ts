import { describe, it, expect, beforeEach } from 'vitest';
import { useStore, AVAILABLE_STORES } from '@/store/useStore';
import type { ShoppingListItem, UnmatchedItem } from '@/lib/types';

// Zustand stores are singletons; we need to reset state between tests.
// Because the store uses persist middleware, we directly mutate the internal state.
function resetStore() {
  const store = useStore.getState();
  store.clearList();
  store.clearUnmatchedItems();
  store.setSelectedStore(AVAILABLE_STORES[0]);
  store.setPostalCode('M6H 1L9');
  // Clear scan history by setting empty array
  useStore.setState({ recentScans: [] });
}

describe('useStore (Zustand)', () => {
  beforeEach(() => {
    resetStore();
  });

  // ─── Store Selection ───────────────────────────────────────────────────────
  describe('store selection', () => {
    it('defaults to first available store', () => {
      expect(useStore.getState().selectedStore).toEqual(AVAILABLE_STORES[0]);
    });

    it('sets selected store', () => {
      useStore.getState().setSelectedStore(AVAILABLE_STORES[1]);
      expect(useStore.getState().selectedStore).toEqual(AVAILABLE_STORES[1]);
    });
  });

  // ─── Shopping List ─────────────────────────────────────────────────────────
  describe('shopping list', () => {
    const item1: ShoppingListItem = {
      id: 'prod-1',
      name: 'Milk',
      brand: 'Dairyland',
      price: 4.99,
      quantity: 1,
      checked: false,
      bestPrice: 3.99,
      bestStore: 'Walmart',
      savings: 1.0,
    };

    const item2: ShoppingListItem = {
      id: 'prod-2',
      name: 'Bread',
      brand: 'Dempsters',
      price: 3.49,
      quantity: 1,
      checked: false,
    };

    it('adds item to list', () => {
      useStore.getState().addToList(item1);
      expect(useStore.getState().shoppingList).toHaveLength(1);
      expect(useStore.getState().shoppingList[0].name).toBe('Milk');
    });

    it('prevents duplicate by id', () => {
      useStore.getState().addToList(item1);
      useStore.getState().addToList(item1);
      expect(useStore.getState().shoppingList).toHaveLength(1);
    });

    it('removes item by id', () => {
      useStore.getState().addToList(item1);
      useStore.getState().addToList(item2);
      useStore.getState().removeFromList('prod-1');
      expect(useStore.getState().shoppingList).toHaveLength(1);
      expect(useStore.getState().shoppingList[0].id).toBe('prod-2');
    });

    it('clears entire list', () => {
      useStore.getState().addToList(item1);
      useStore.getState().clearList();
      expect(useStore.getState().shoppingList).toHaveLength(0);
    });

    it('checks if item is in list', () => {
      useStore.getState().addToList(item1);
      expect(useStore.getState().isInList('prod-1')).toBe(true);
      expect(useStore.getState().isInList('prod-999')).toBe(false);
    });

    it('edits item properties', () => {
      useStore.getState().addToList(item1);
      useStore.getState().editShoppingListItem('prod-1', { price: 5.99, quantity: 2 });
      const updated = useStore.getState().shoppingList[0];
      expect(updated.price).toBe(5.99);
      expect(updated.quantity).toBe(2);
      expect(updated.name).toBe('Milk'); // unchanged
    });

    it('adds manual item with generated id', () => {
      useStore.getState().addManualItem({ name: 'Custom Item', price: 1.99, quantity: 3 });
      const list = useStore.getState().shoppingList;
      expect(list).toHaveLength(1);
      expect(list[0].id).toMatch(/^manual-/);
      expect(list[0].price).toBe(1.99);
      expect(list[0].quantity).toBe(3);
    });

    it('prevents duplicate manual items by name (case-insensitive)', () => {
      useStore.getState().addManualItem({ name: 'Bananas' });
      useStore.getState().addManualItem({ name: 'bananas' });
      expect(useStore.getState().shoppingList).toHaveLength(1);
    });
  });

  // ─── Unmatched Items ───────────────────────────────────────────────────────
  describe('unmatched items', () => {
    const um1: UnmatchedItem = { id: 'um-1', originalName: 'weird fruit', addedAt: new Date() };
    const um2: UnmatchedItem = { id: 'um-2', originalName: 'unknown brand', addedAt: new Date() };

    it('adds unmatched item', () => {
      useStore.getState().addUnmatchedItem(um1);
      expect(useStore.getState().unmatchedItems).toHaveLength(1);
    });

    it('prevents duplicate unmatched by originalName', () => {
      useStore.getState().addUnmatchedItem(um1);
      useStore.getState().addUnmatchedItem({ ...um1, id: 'different-id' });
      expect(useStore.getState().unmatchedItems).toHaveLength(1);
    });

    it('removes unmatched by id', () => {
      useStore.getState().addUnmatchedItem(um1);
      useStore.getState().addUnmatchedItem(um2);
      useStore.getState().removeUnmatchedItem('um-1');
      expect(useStore.getState().unmatchedItems).toHaveLength(1);
      expect(useStore.getState().unmatchedItems[0].id).toBe('um-2');
    });

    it('clears all unmatched', () => {
      useStore.getState().addUnmatchedItem(um1);
      useStore.getState().clearUnmatchedItems();
      expect(useStore.getState().unmatchedItems).toHaveLength(0);
    });
  });

  // ─── Scan History ──────────────────────────────────────────────────────────
  describe('scan history', () => {
    it('adds scan with generated id and timestamp', () => {
      useStore.getState().addScan({ itemCount: 5, savings: 12.5 });
      const scans = useStore.getState().recentScans;
      expect(scans).toHaveLength(1);
      expect(scans[0].itemCount).toBe(5);
      expect(scans[0].savings).toBe(12.5);
      expect(scans[0].id).toBeDefined();
      expect(scans[0].createdAt).toBeInstanceOf(Date);
    });

    it('keeps max 10 recent scans', () => {
      for (let i = 0; i < 12; i++) {
        useStore.getState().addScan({ itemCount: i, savings: i });
      }
      expect(useStore.getState().recentScans).toHaveLength(10);
    });

    it('prepends new scans', () => {
      useStore.getState().addScan({ itemCount: 1, savings: 1 });
      useStore.getState().addScan({ itemCount: 2, savings: 2 });
      expect(useStore.getState().recentScans[0].itemCount).toBe(2);
    });
  });

  // ─── Postal Code ───────────────────────────────────────────────────────────
  describe('postal code', () => {
    it('has default postal code', () => {
      expect(useStore.getState().postalCode).toBe('M6H 1L9');
    });

    it('updates postal code', () => {
      useStore.getState().setPostalCode('M1B 4S9');
      expect(useStore.getState().postalCode).toBe('M1B 4S9');
    });
  });
});
