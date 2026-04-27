# Scripts (`scripts/`)

TypeScript helper scripts for database management, testing, and debugging.

## Database Scripts

| Script | Purpose |
|--------|---------|
| `seed.ts` | Seed database with flyer data from `scraper/data/unified_prices_normalized.json` |
| `seed-grocery.ts` | Seed 79 grocery essentials with stable base prices |
| `setup-db.ts` | Initialize database and apply migrations |
| `apply-migrations.ts` | Apply Drizzle migrations |

## Debug / Utility Scripts

| Script | Purpose |
|--------|---------|
| `query-red-onions.ts` | Quick price lookup for any item (e.g., `npx tsx scripts/query-red-onions.ts bananas`) |
| `check-db.ts` | Verify database connectivity and counts |
| `test-savings.ts` | Test savings calculation logic |
| `test-matching.ts` | Test product matching against the database |

## Debug Folder

`scripts/debug/` contains one-off scripts used during development:
- `check-data.js` — Validate scraper data quality
- `debug-align.js` — Check DB alignment with scraped data
- `verify-db.js` — Verify product prices across stores

## Usage

All scripts are run with `tsx`:

```bash
npx tsx scripts/<script-name>.ts
```
