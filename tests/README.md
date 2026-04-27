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

- **`tests/unit/clientMatching.test.ts`** — Tests for `clientMatching.ts`: normalization, token-based matching, savings calculation.
- **`tests/unit/geminiParsing.test.ts`** — Tests for `geminiParsing.ts`: JSON extraction, markdown fence stripping, wrapper object handling.

### 🚧 To Be Implemented

- **`tests/unit/savings-calculation.test.ts`** — Tests for `price-comparison.ts` savings logic.
- **`tests/integration/api-routes.test.ts`** — Tests for Next.js API routes (`/api/scan/analyze-image`, `/api/pricing`, etc.).
- **`tests/e2e/scan-pipeline.test.ts`** — Full end-to-end test: image upload → Gemini extraction → product matching → price comparison → savings calculation.
- **`tests/unit/gemini.test.ts`** — Tests for Gemini API integration with mocked responses.

## Mocking External APIs

Tests that call the Gemini API should mock `fetch` or the Google Generative AI client. Use the fixtures in `tests/fixtures/` for sample data.

## Adding New Tests

1. Place the test in the appropriate subdirectory (`unit/`, `integration/`, or `e2e/`).
2. Name the file `{moduleName}.test.ts`.
3. Import from `@/` aliases to test source code directly.

## Manual Test Scripts

These scripts make real API calls and require a valid `.env.local`. They are not run by Vitest.

- **`tests/e2e/scan-pipeline.manual.ts`** — Standalone script that sends a test image to Gemini and validates the full pipeline. Requires `GEMINI_API_KEY`.
- **`tests/unit/test-matching.manual.ts`** — Standalone script that tests category-scoped matching against the live database. Requires a seeded database.
