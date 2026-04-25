# Cartly PWA - Change Log
[[README]] | [[ROADMAP]] | [[PROJECT_SNAPSHOT]] | [[PROJECT_COMPLETION_SUMMARY]] | [[Cartly Specs]]

## [2026-04-25] - Enhanced Matching & Unit Testing
- **Gemini Model Upgrade**: Transitioned to `gemini-flash-lite-latest` for the production vision pipeline to optimize for speed and cost while maintaining accuracy.
- **Enhanced Normalization**: Implemented quantity/container regex filtering in `clientMatching.ts`. The system now strips phrasing like "bag of", "carton of", "bunch of", etc., to improve product matching reliability.
- **Unit Testing Framework**: Established a new unit testing structure in `/Test Scan Output/`. Created `Expected Output.md` with "Gold Standard" results and specific success criteria (4/6 items correct threshold).
- **Environment Configuration**: Configured `GEMINI_API_KEY` in `.env.local` for local development and testing of the vision pipeline.


## Critical Correction: ID Type Alignment (String IDs)
**Issue**: The Drizzle schema uses `text` for all primary keys (`stores.id`, `products.id`, etc.), but the service layer and API were incorrectly using `number` types.
**Resolution**: Realigned the entire codebase to use `string` IDs, matching the database schema and the Zustand store implementation.

### Changes:
- **`src/lib/types.ts`**: Reverted all ID types (Product, Store, Pricing, etc.) from `number` to `string`.
- **`src/lib/services/price-comparison.ts`**: Updated service layer signatures and interfaces to use `string` IDs. Fixed unit price normalization logic.
- **`src/app/api/pricing/route.ts`**: 
    - Updated to use `string` product IDs.
    - Implemented `innerJoin` with the `stores` table to provide `storeName` and `storeLogoUrl` directly in the API response.
    - Removed non-existent `isOnSale` and `salePrice` fields, aligning with the actual Drizzle schema.
- **`src/store/useStore.ts`**:
    - Simplified `ShoppingListItem` type.
    - Ensured `selectedStore` and `shoppingList` use consistent string IDs.
- **`src/components/SavingsCalculator.tsx`**:
    - Refactored to use the new `StorePriceResult` type from the API.
    - Removed logic for non-existent `isOnSale`/`salePrice` fields.
    - Derived savings based on the `price` field which now contains the current active price (flyer or regular).
- **`src/components/PriceComparisonModal.tsx`**:
    - Updated to fetch and display prices using `string` product IDs.
    - Implemented `chainBrandToColor` helper that derives brand colors from `storeName` (since `chainBrand` column was removed from schema).
    - Verified flyer deals are correctly badge-marked using `flyerProofUrl`.

## Milestone B: Core Price Matching Engine
- Implemented `Product Matching` service using UPC, Fuzzy Name matching, and Gemini AI fallback.
- Implemented `Price Comparison` service with batch support for shopping lists.
- Implemented `Flyer Deal Detection` and `Unit Price Normalization`.
- Wired the `/api/scan/analyze` pipeline to use the new matching engine and calculate real-time savings.

## Milestone A: Schema Alignment
- Expanded Drizzle schema to include flyer URLs, unit sizes, and flyer proofing.
- Updated seed script to populate realistic data for Canadian retailers (Walmart, No Frills, Loblaws).
- Fixed all 11 API routes to reference only existing columns in the Drizzle schema.
