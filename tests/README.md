# Cartly Test Suite

This directory contains all tests for the Cartly application.

## Structure

```
tests/
├── unit/           # Unit tests for utilities and isolated functions
├── integration/    # API route and service integration tests
├── e2e/            # End-to-end tests (full scan pipeline)
└── fixtures/       # Test data, images, and mock responses
```

## Running Tests

```bash
# Run all tests
npm run test

# Run in watch mode
npm run test:watch

# Run a specific test file
npx vitest run tests/unit/clientMatching.test.ts
```

## Test Coverage

### ✅ Implemented

| Test File | Coverage |
|-----------|----------|
| `tests/unit/clientMatching.test.ts` | `clientMatching.ts`: normalization, token-based matching, savings calculation |
| `tests/unit/geminiParsing.test.ts` | `geminiParsing.ts`: JSON extraction, markdown fence stripping, wrapper object handling |
| `tests/unit/priceComparison.test.ts` | `price-comparison.ts`: `calculateSavings`, `calculateBatchSavings`, `normalizeUnitPrice`, `parseUnitSize` |
| `tests/unit/store.test.ts` | `useStore` (Zustand): list CRUD, unmatched items, scans, store selection, duplicates |
| `tests/unit/productMatching.test.ts` | `product-matching.ts`: `parseGeminiResponse`, `buildGeminiMatchingPrompt` |
| `tests/unit/gemini.test.ts` | `gemini.ts`: `validateExtractionResponse`, `extractItems`, `buildCartAnalysisPrompt` |
| `tests/unit/auth.test.ts` | `auth.ts`: JWT encrypt/decrypt round-trip, tamper detection, custom claims |
| `tests/unit/location.test.ts` | `location.ts`: postal code validation/formatting, Haversine distance |
| `tests/integration/apiRoutes.test.ts` | API routes: `/api/health`, `/api/scan/resolve-match`, `/api/scan/analyze-image` |

### 🚧 To Be Implemented

- **`tests/e2e/scan-pipeline.test.ts`** — Full end-to-end test with real image → Gemini extraction → product matching → price comparison → savings calculation.

## Mocking External APIs

Tests that call the Gemini API should mock `fetch` or the Google Generative AI client. Use the fixtures in `tests/fixtures/` for sample data.

## Adding New Tests

1. Place the test in the appropriate subdirectory (`unit/`, `integration/`, or `e2e/`).
2. Name the file `{moduleName}.test.ts`.
3. Import from `@/` aliases to test source code directly.

## AI CLI Debugging Guide

When debugging issues, run tests **before** making code changes. The test suite is organized by user-flow step so failures pinpoint exactly what's broken.

### Quick Diagnostic Commands

```bash
# Run everything — fastest way to see what's broken
npm run test

# Run only the step you suspect
npx vitest run tests/unit/store.test.ts
npx vitest run tests/unit/priceComparison.test.ts
npx vitest run tests/unit/gemini.test.ts
npx vitest run tests/unit/productMatching.test.ts
npx vitest run tests/integration/apiRoutes.test.ts

# Watch mode while fixing
npm run test:watch
```

### Mapping Failures to User-Facing Bugs

| If this test fails… | The user-facing bug is likely… |
|---------------------|-------------------------------|
| `store.test.ts` | List items not adding/removing, unmatched items duplicating, scans not saving |
| `gemini.test.ts` | OCR not extracting items from images, malformed JSON responses |
| `productMatching.test.ts` | Scanned items not matching to database products |
| `priceComparison.test.ts` | Savings showing $0.00, wrong best price, unit math errors |
| `clientMatching.test.ts` | Client-side fallback matching not working offline |
| `geminiParsing.test.ts` | Gemini returning markdown fences or wrapper objects that break parsing |
| `auth.test.ts` | Device login failing, session tokens invalid |
| `location.test.ts` | Postal code validation rejecting valid codes, store distance wrong |
| `apiRoutes.test.ts` | API returning 500s, scan pipeline hanging, resolve-match failing |

### What the Tests Mock

- **Unit tests** mock nothing — they test pure functions with fixed inputs.
- **`apiRoutes.test.ts`** mocks `db`, `analyzeCartImage`, `matchProduct`, and `getProductPrices` so it tests API wiring without needing a real database or Gemini API key.
- **Manual tests** hit real services and require `.env.local`.

## Manual Test Scripts

These scripts make real API calls and require a valid `.env.local`. They are not run by Vitest.

- **`tests/e2e/scan-pipeline.manual.ts`** — Standalone script that sends a test image to Gemini and validates the full pipeline. Requires `GEMINI_API_KEY`.
- **`tests/unit/test-matching.manual.ts`** — Standalone script that tests category-scoped matching against the live database. Requires a seeded database.
