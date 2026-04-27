# Utilities & Services (`src/lib/`)

Shared utilities, business logic, and TypeScript types.

## Key Files

| File | Purpose |
|------|---------|
| `gemini.ts` | Gemini Flash Lite image analysis with structured prompt |
| `geminiParsing.ts` | Parse Gemini JSON responses (handles markdown fences, wrappers) |
| `matching.ts` | Server-side fuzzy matching with fuzzball |
| `clientMatching.ts` | Client-side fallback matching (token overlap, loads `products-grocery.json`) |
| `search.ts` | Fuzzy product search via Fuse.js |
| `auth.ts` | JWT encryption/decryption via `jose` (HS256, 2h expiry) |
| `location.ts` | Postal code validation and geolocation |
| `types.ts` | All TypeScript interfaces |

## Services (`src/lib/services/`)

| File | Purpose |
|------|---------|
| `product-matching.ts` | Tiered matcher: UPC exact → Fuzzy (≥70%) → Gemini fallback (≥50%) |
| `price-comparison.ts` | Batch price comparison, unit normalization, savings calculation |
| `index.ts` | Service exports |

## Stores (`src/lib/store/`)

⚠️ **Legacy:** `src/lib/store/useStore.ts` is the old v1 Zustand store. Only `PostalCodeInput` uses it. The primary store is `src/store/useStore.ts`.

## Notes

- `clientMatching.ts` loads `public/products-grocery.json` for client-side fallback.
- `price-comparison.ts` handles unit price normalization (e.g., 500g vs 1kg).
- `gemini.ts` uses `gemini-flash-lite-latest` with `temperature: 0.1` for deterministic output.
