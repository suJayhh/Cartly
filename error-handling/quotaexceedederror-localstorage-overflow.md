# Frequent Error: `QuotaExceededError` — localStorage Overflow

## Error Message
```
QuotaExceededError: Failed to execute 'setItem' on 'Storage': Setting the value of
'cartly-storage-v2' exceeded the quota.
```

## Source
`src/app/scan/page.tsx:282` — `processImage` catch block  
`src/store/useStore.ts` — Zustand `persist` middleware writing to `localStorage`

## Root Cause

### The Problem
The Zustand store uses `persist` middleware to save the entire application state to
`localStorage` under the key `cartly-storage-v2`. Browser `localStorage` has a
**~5MB per-origin limit** (varies by browser). The store state exceeds this limit
because:

1. **Base64 image data leaks into persisted state** — The `processImage` function in
   `scan/page.tsx` receives a full base64 data URI of the captured image. While an
   earlier `partialize` function was added to strip `imageUrl` and `flyerProofUrl`
   from persisted items, **old cached data in localStorage still contains the large
   base64 strings** from before `partialize` was implemented.

2. **Shopping list growth** — Each scan adds multiple items to `shoppingList`. With
   large flyer data or if any item somehow retained an image, the serialized JSON
   grows beyond the quota.

3. **`partialize` stripping is fragile** — The current `partialize` uses `as any`
   TypeScript casts and destructures `imageUrl` and `flyerProofUrl` from
   `ShoppingListItem`, but the `ShoppingListItem` type does NOT actually include
   `imageUrl` — meaning this was added to clean up **old stale data** that was
   persisted before a type change. If new scans add items with other large fields,
   they won't be stripped.

4. **No fallback/error handling for the quota** — The Zustand `persist` middleware
   throws an unhandled `QuotaExceededError` when `setItem` fails. This error
   propagates up through `addToList()`, `addUnmatchedItem()`, or `addScan()` in
   `processImage`, landing in the `catch` block at line 282. The user sees "Scan
   Error" and is unable to proceed.

### Flow of Failure
1. User captures/uploades image → `processImage(dataUri)` called
2. Server returns matched items
3. `addToList(item)` / `addScan(scan)` called → Zustand state updates
4. `persist` middleware attempts `localStorage.setItem('cartly-storage-v2', ...)`
5. Serialized JSON exceeds ~5MB quota → `QuotaExceededError` thrown
6. Error propagates to `processImage`'s `catch` block at line 282
7. User sees debug panel with "Scan Error" message instead of results

## Reproduction Steps
1. Use the app for several sessions, accumulating items in the shopping list
2. Or, have had prior persisted data with large fields (e.g., `imageUrl`)
3. Scan a new cart → `addToList` triggers localStorage write → error

## The Fix

### Short-term (critical — unblocks the user)
Clear the corrupted localStorage entry so the app can start fresh:

```ts
// In browser dev console:
localStorage.removeItem('cartly-storage-v2');
```

### Medium-term (robust — prevent reoccurrence)
1. **Add `writeFailHandler` or `onError` to Zustand persist config** to gracefully
   handle quota errors (e.g., fall back to in-memory-only mode, or notify user to
   clear data).

2. **Implement storage cleanup/migration** — On store initialization, check if the
   persisted data is too large and automatically trim old `recentScans` entries.

3. **Hard limit on shopping list size** — Cap `shoppingList` at a reasonable max
   (e.g., 200 items) to prevent unbounded growth.

4. **Validate/sanitize persisted data** — After loading from localStorage, strip any
   fields that don't match the current `ShoppingListItem` type to prevent stale
   large data from accumulating.

### Example: Add error-tolerant persist
```ts
persist(
  (set, get) => ({ ... }),
  {
    name: 'cartly-storage-v2',
    partialize: (state) => ({
      selectedStore: state.selectedStore,
      shoppingList: state.shoppingList.map(({ flyerProofUrl, ...rest }) => rest),
      unmatchedItems: state.unmatchedItems,
      recentScans: state.recentScans.slice(0, 10), // already capped
      postalCode: state.postalCode,
    }),
    // Handle write failures gracefully
    writeFailHandler: (error) => {
      console.warn('localStorage write failed, continuing in memory-only mode:', error);
      // Optionally notify the user
    },
  }
);
```

## Related Files
- `src/store/useStore.ts` — Zustand store with `persist` middleware
- `src/app/scan/page.tsx` — `processImage` function (line ~186) where error surfaces
- `src/lib/types.ts` — `ShoppingListItem` type definition

## Prevention
- Always use `partialize` to strip non-essential large fields before persisting
- Never store base64 image data or flyer HTML content in the Zustand store
- Add `writeFailHandler` to every Zustand `persist` configuration
- Test with large datasets during development to catch quota issues early
