# End-to-End Unit Tests Required

> **Created**: 2026-04-25
> **Context**: All Milestones A through B are complete. Core infrastructure, matching engine, and Gemini integration are production-ready.
> **Requirement**: Full E2E unit tests must be completed for Milestone B's price matching engine.
> **Next Action**: Return here after Milestone C/D/E to validate the full scan-to-cheapest pipeline end-to-end.

---

## Test Suites to Implement

### 1. Full Scan-to-Match Pipeline Test
- **Input**: Test image containing 6 grocery items (Mangoes, Almond Flour, Oats, Eggs, Oranges, Cilantro)
- **Expected Flow**:
  1. Image upload → `GET/POST /api/scan`
  2. Gemini extraction → `analyzeCartImage` returns 6 items
  3. Product matching → `matchByGemini` / fuzzy match finds DB matches
  4. Price comparison → `/api/pricing` returns multi-store pricing
  5. Savings calculation → `clientMatching.ts` computes home vs away savings
- **Success Criteria**: 4 of 6 items matched with valid prices
- **Test File**: `__tests__/e2e/scan-pipeline.test.ts`

### 2. Gemini Integration Tests (READY)
- **Test**: `matchByGemini` with structured prompt, validation, retry
- **Cases**:
  - Valid response with all fields
  - Malformed JSON response (retry triggered)
  - Missing items array (fallback extraction)
  - Confidence scoring accuracy
- **Test File**: `__tests__/unit/gemini.test.ts`

### 3. Price Comparison & Savings Tests (READY)
- **Test**: End-to-end price calculation
- **Cases**:
  - Single item, multiple stores → correct lowest price identified
  - Unit price normalization (e.g., 500g vs 1kg)
  - Flyer price vs regular price precedence
  - Savings amount calculation accuracy
- **Test File**: `__tests__/unit/savings-calculation.test.ts`

### 4. API Route Integration Tests
- **Routes to Test**:
  - `POST /api/scan/analyze` - Full pipeline execution
  - `GET /api/pricing?id=...` - Multi-store price retrieval
  - `GET /api/products?name=...` - Fuzzy product search
- **Test File**: `__tests__/integration/api-routes.test.ts`

### 5. Client-Side Matching Tests
- **Test**: `clientMatching.ts` fuzzy matching + normalization
- **Cases**:
  - "Bag of mangoes" → matches "mangoes"
  - "Carton of eggs" → matches "eggs"
  - Brand + name matching with brand stripping
  - Fuzzy threshold accuracy (70% cutoff)
- **Test File**: `__tests__/unit/client-matching.test.ts`

---

## Test Infrastructure Setup Required
- [ ] Install `jest` or `vitest` (if not already present)
- [ ] Configure test runner for TypeScript
- [ ] Set up test database with seed data
- [ ] Create mock Gemini API responses for deterministic tests
- [ ] Create test image fixtures in `/__tests__/fixtures/`

---

## Priority Order
1. **Savings Calculation** - Core value proposition, simplest to test
2. **Client Matching** - Deterministic, no external APIs
3. **Gemini Integration** - Requires mocking
4. **API Routes** - Requires running server
5. **Full E2E Pipeline** - All of the above combined

---

*Return to this file after Milestone C/D/E implementation is complete.*
