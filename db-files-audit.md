# Cartly DB Files Audit

> Date: 2026-04-27
> Repo: `C:\Users\jayde\Desktop\Coding Projects\Cartly2`

## Summary

| Category | Count | Safe to Remove | Keep |
|----------|-------|----------------|------|
| SQLite runtime files | 3 | 2 (`local.db-shm`, `local.db-wal`) | 1 (`local.db`) |
| Root-level db scripts | 6 | 5 (`check-data.js`, `debug-align.js`, `verify-db.js`, `migrate.js`, `migrate-and-verify.js`) | 1 (`run_migration.py` — self-mentioned) |
| `scripts/debug/` db scripts | 3 | 0 | 3 |
| Scraper data files | 7 | 4 (old dated snapshots) | 3 (`grocery_essentials.json`, `unified_prices_latest.json`, `unified_prices_normalized.json`) |
| Drizzle migrations | 7 | 0 | 7 |
| **Total** | **26** | **11** | **15** |

---

## SQLite Runtime Files

### `local.db` — KEEP
- **Size:** 811,008 bytes
- **Reason:** Core database file; required for app runtime and seeding.
- **Mentions:**
  - `drizzle.config.ts:8` — `url: "./local.db"`
  - `src/db/index.ts:11` — `const sqlite = new Database("./local.db");`
  - `src/db/seed.ts:41,171` — seed script connects to `./local.db`
  - `scripts/setup-db.ts:5,20` — `const dbPath = path.join(__dirname, "..", "local.db");`
  - `scripts/seed.ts:325` — `const sqlite = new Database(dbPath);`
  - `scripts/check-db.ts:4,5` — verifies `./local.db`
  - `scripts/seed-grocery.ts:8,33` — seeds `./local.db`
  - `scripts/test-savings.ts:11` — `const dbPath = path.join(__dirname, "..", "local.db");`
  - `scripts/apply-migrations.ts:1` — imports `better-sqlite3`
  - `next.config.ts:4` — `serverExternalPackages: ['better-sqlite3']`
  - `CLAUDE.md:58` — "SQLite file is `local.db` (gitignored, generated locally)"
  - `ARCHITECTURE.md:20` — "SQLite via Drizzle ORM (`better-sqlite3`)"
  - `docs/GETTING_STARTED.md:39,42,73` — DB setup and seed instructions
  - `docs/API.md:51` — "resolve an unmatched item to a database product"
  - `docs/SCRAPERS.md:68` — "update the database"
  - `ROADMAP.md:11` — "1,073 products in the database"
  - `README.md:10` — SQLite badge
  - `scraper/README.md:47` — "re-seed the database"
  - `test-scan-results/expected-output.md:18` — "database matching discrepancies"
  - `tests/README.md:57` — "tests category-scoped matching against the live database"
  - `src/app/api/health/route.ts:12,19` — health check returns database status
  - `src/app/api/scan/analyze-image/route.ts:5,23,93` — "matches each to the product database"
  - `src/app/api/scan/analyze/route.ts:74` — "Could not match to a product in our database"
  - `src/app/list/page.tsx:146` — "No matching product found in database"
  - `src/components/UnmatchedItemCard.tsx:57` — "No product found in database"
  - `src/lib/clientMatching.ts:168` — "Match a single item against the product database"
  - `src/lib/matching.ts:244` — "Match a single item against the product database"
  - `src/lib/services/product-matching.ts:4,268` — resolves scanned items to products in the database
  - `src/lib/mockScanResults.ts:18` — "Match against database if products provided"
  - `src/lib/store/useStore.ts:196` — "Add an item that couldn't be matched to the database"
  - `src/store/useStore.ts:39` — "Unmatched items (detected by Gemini but not found in database)"
  - `scraper/walmart_scraper_specs.md:6,41` — database requirements
  - `debug-align.js:2` — `const db = require('better-sqlite3')('./local.db');`
  - `migrate.js:5,18` — `const dbPath = path.join(__dirname, 'local.db');`
  - `migrate-and-verify.js:5,18` — `const dbPath = path.join(__dirname, 'local.db');`
  - `run_migration.py:10,25,30` — `db_path = '/mnt/coding-projects/Cartly/local.db'`
  - `scripts/debug/verify-db.js:2` — `const db = new Database("./local.db");`
  - `scripts/debug/debug-align.js:2` — `const db = require('better-sqlite3')('./local.db');`
  - `verify-db.js:2` — `const db = new Database("./local.db");`
  - `package.json:19,33` — `better-sqlite3` dependency
  - `package-lock.json` — multiple references to `better-sqlite3`
  - `drizzle/migrations/meta/*` — `"dialect": "sqlite"`

### `local.db-shm` — REMOVE CANDIDATE
- **Size:** 32,768 bytes
- **Reason:** SQLite WAL-mode shared-memory file; auto-generated at runtime. Should be gitignored.
- **Mentions:** None

### `local.db-wal` — REMOVE CANDIDATE
- **Size:** 0 bytes
- **Reason:** SQLite WAL-mode write-ahead log; auto-generated at runtime. Should be gitignored.
- **Mentions:** None

---

## Root-Level DB Scripts

### `check-data.js` — REMOVE CANDIDATE
- **Size:** 936 bytes
- **Reason:** Exact duplicate of `scripts/debug/check-data.js`. Not referenced in any README, package.json, or docs. The `scripts/README.md` only lists the `scripts/debug/` version.
- **Mentions:** None

### `debug-align.js` — REMOVE CANDIDATE
- **Size:** 1,219 bytes
- **Reason:** Exact duplicate of `scripts/debug/debug-align.js`. Not referenced anywhere. The `scripts/README.md` only lists the `scripts/debug/` version.
- **Mentions:** None

### `verify-db.js` — REMOVE CANDIDATE
- **Size:** 1,129 bytes
- **Reason:** Exact duplicate of `scripts/debug/verify-db.js`. Not referenced anywhere. The `scripts/README.md` only lists the `scripts/debug/` version.
- **Mentions:** None

### `migrate.js` — REMOVE CANDIDATE
- **Size:** 1,842 bytes
- **Reason:** One-off migration script applying `0001_schema_expansion.sql`. Not referenced in READMEs, package.json, or docs. Superseded by `scripts/apply-migrations.ts` and `scripts/setup-db.ts`.
- **Mentions:** None

### `migrate-and-verify.js` — REMOVE CANDIDATE
- **Size:** 1,949 bytes
- **Reason:** One-off script combining migration + verification. Not referenced anywhere. Superseded by `scripts/setup-db.ts`.
- **Mentions:** None

### `run_migration.py` — REMOVE CANDIDATE (weak)
- **Size:** 2,455 bytes
- **Reason:** Python migration script with hardcoded `/mnt/coding-projects/Cartly/local.db` path. Only mention is its own docstring header. No README or package.json reference.
- **Mentions:** `run_migration.py:4` — self-referencing header comment

---

## `scripts/debug/` DB Scripts (Keep — documented)

### `scripts/debug/check-data.js` — KEEP
- **Mentions:** `scripts/README.md:26` — "Validate scraper data quality"

### `scripts/debug/debug-align.js` — KEEP
- **Mentions:** `scripts/README.md:27` — "Check DB alignment with scraped data"

### `scripts/debug/verify-db.js` — KEEP
- **Mentions:** `scripts/README.md:28` — "Verify product prices across stores"

---

## Scraper Data Files

### `scraper/data/grocery_essentials.json` — KEEP
- **Size:** 34,617 bytes
- **Mentions:**
  - `scripts/seed-grocery.ts:9` — `const dataPath = path.join(__dirname, "..", "scraper", "data", "grocery_essentials.json");`
  - `docs/SCRAPERS.md:18`

### `scraper/data/unified_prices_latest.json` — KEEP
- **Size:** 324,548 bytes
- **Mentions:**
  - `scraper/upc_normalizer.py:86,88` — reads this file to create normalized version
  - `scraper/run_all.py:124` — `latest_path = DATA_DIR / "unified_prices_latest.json"`
  - `scraper/README.md:42` — documented as "combined dataset"
  - `docs/SCRAPERS.md:19`

### `scraper/data/unified_prices_normalized.json` — KEEP
- **Size:** 473,766 bytes
- **Mentions:**
  - `check-data.js:1` — `const data = require('./scraper/data/unified_prices_normalized.json');`
  - `debug-align.js:1` — same require
  - `scripts/debug/check-data.js:1` — same require
  - `scripts/debug/debug-align.js:1` — same require
  - `scripts/README.md:9` — seed script sources from this file
  - `src/db/seed.ts:3,16` — `const DATA_FILE = join(__dirname, "../../scraper/data/unified_prices_normalized.json");`
  - `src/db/README.md:37`
  - `scraper/upc_normalizer.py:107` — writes this file
  - `scraper/README.md:43` — documented as "normalized for seeding"
  - `docs/SCRAPERS.md:20`

### `scraper/data/unified_prices_2026-04-26T1620.json` — REMOVE CANDIDATE
- **Size:** 335,031 bytes
- **Reason:** Dated snapshot file. Not referenced by any script, README, or code.
- **Mentions:** None

### `scraper/data/unified_prices_20260423_102938.json` — REMOVE CANDIDATE
- **Size:** 403,319 bytes
- **Reason:** Dated snapshot file. Not referenced by any script, README, or code.
- **Mentions:** None

### `scraper/data/unified_prices_20260426_121929.json` — REMOVE CANDIDATE
- **Size:** 173 bytes (effectively empty)
- **Reason:** Dated snapshot file, nearly empty. Not referenced anywhere.
- **Mentions:** None

### `scraper/data/unified_prices_20260426_122014.json` — REMOVE CANDIDATE
- **Size:** 173 bytes (effectively empty)
- **Reason:** Dated snapshot file, nearly empty. Not referenced anywhere.
- **Mentions:** None

---

## Drizzle Migration Files (Keep — all referenced)

All migration files are tracked by `drizzle/migrations/meta/_journal.json` and referenced by snapshot JSONs.

- `drizzle/migrations/0000_panoramic_ultragirl.sql`
- `drizzle/migrations/0001_schema_expansion.sql`
- `drizzle/migrations/0002_stores_location.sql`
- `drizzle/migrations/0003_generic_name.sql`
- `drizzle/migrations/meta/0000_snapshot.json`
- `drizzle/migrations/meta/0001_snapshot.json`
- `drizzle/migrations/meta/_journal.json`

---

## Recommended Actions

### Immediate Safe Removals (zero mentions)
1. `local.db-shm`
2. `local.db-wal`
3. `check-data.js` (root)
4. `debug-align.js` (root)
5. `verify-db.js` (root)
6. `migrate.js`
7. `migrate-and-verify.js`
8. `scraper/data/unified_prices_2026-04-26T1620.json`
9. `scraper/data/unified_prices_20260423_102938.json`
10. `scraper/data/unified_prices_20260426_121929.json`
11. `scraper/data/unified_prices_20260426_122014.json`

### Add to `.gitignore`
```gitignore
# database
*.db-shm
*.db-wal
```

### Consider Removal (only self-mentioned)
- `run_migration.py` — only referenced in its own header comment; uses hardcoded Linux path.
