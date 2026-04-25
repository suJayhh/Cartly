# Cartly (PriceMatchr) — Project Snapshot
[[README]] | [[ROADMAP]] | [[PROJECT_COMPLETION_SUMMARY]] | [[change]] | [[Cartly Specs]]
**Date**: April 25, 2026 | **Phase**: 3/6 (Advanced Matching)

---

## 📊 Current Status

### ✅ Completed Components

| Component | Status | Location |
|-----------|--------|----------|
| Next.js 15 PWA | ✅ Functional | `/src/app/` |
| Drizzle ORM + SQLite | ✅ Schema Ready | `/drizzle/`, `local.db` |
| Camera Capture UI | ✅ Built | `/src/components/CameraCapture.tsx` |
| List Page | ✅ Built | `/src/app/list/page.tsx` |
| Price Comparison Modal | ✅ Built | `/src/components/PriceComparisonModal.tsx` |
| Savings Calculator | ✅ Built | `/src/components/SavingsCalculator.tsx` |
| Store Selector | ✅ Built | `/src/components/StoreSelector.tsx` |
| Zustand State | ✅ Configured | `/src/store/` |
| Vision Unit Test | ⚠️ In Progress | `/Test Scan Output/Expected Output.md` |

### ✅ Scrapers (Python)

| Store | Status | Items | Location |
|-------|--------|-------|----------|
| Walmart | ✅ Functional | 674 | `/scraper/walmart_scraper.py` |
| No Frills | ✅ Functional | 135 | `/scraper/no_frills_scraper.py` |
| Loblaws | ✅ Functional | 197 | `/scraper/loblaws_scraper.py` |

### ✅ Data Pipeline

| Step | Status | Output |
|------|--------|--------|
| Backflipp API Scraping | ✅ Complete | `data/unified_prices_latest.json` |
| UPC Normalization | ✅ Complete | `data/unified_prices_normalized.json` |
| **Total Items** | **1,006** | Validated |

---

## 📁 Project Structure

```
THE-BEST-PROJECT-EVER/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes (future)
│   │   ├── dev/               # Dev tools
│   │   ├── list/              # List page
│   │   ├── scan/              # Scan page
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page
│   ├── components/            # React components
│   │   ├── CameraCapture.tsx
│   │   ├── PriceComparisonModal.tsx
│   │   ├── ProductCard.tsx
│   │   ├── SavingsCalculator.tsx
│   │   └── StoreSelector.tsx
│   ├── db/
│   │   ├── schema.ts          # Drizzle schema
│   │   └── seed.ts            # DB seeding
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Utilities
│   │   ├── gemini.ts          # Gemini 2.0 Flash integration
│   │   ├── matching.ts        # Price matching logic
│   │   └── store/             # Zustand stores
│   └── store/                 # Zustand state management
├── scraper/                   # Python scrapers
│   ├── data/                  # Scraped data
│   │   ├── unified_prices_normalized.json  # 1,006 items
│   │   ├── walmart_flyer_items.json
│   │   ├── no_frills_flyer_items.json
│   │   └── loblaws_flyer_items.json
│   ├── walmart_scraper.py
│   ├── no_frills_scraper.py
│   ├── loblaws_scraper.py
│   ├── run_all.py             # Aggregate script
│   └── upc_normalizer.py       # UPC generation
├── drizzle/
│   └── migrations/            # DB migrations
├── local.db                    # SQLite database
└── package.json
```

---

## 🎯 Pending Objectives

### 1. Store Price-Match Categorization (BLOCKED - Awaiting Decision)

**Question**: How should stores be categorized?

| Option | Description |
|--------|-------------|
| **A: Target + Price-Match** | Walmart = Target price, No Frills/Loblaws = Price-Match Acceptors |
| **B: All Price-Match Acceptors** | Cheapest price = target, with "Lowest Price" badge |
| **C: Custom Strategy** | User-defined roles per store |

### 2. Database Migration Script

- Create TypeScript script to import `unified_prices_normalized.json` into `local.db`
- Populate `products`, `pricing`, and `stores` tables
- Generate proper relationships

### 3. UI Integration with Real Data

- Connect list page to normalized data via Drizzle queries
- Enable savings calculations based on UPC matches
- Display store comparison cards

---

## 🗄️ Database Schema (Drizzle/SQLite)

```sql
-- users: App users
-- stores: Walmart, No Frills, Loblaws
-- products: 1,006 normalized items
-- pricing: Store-specific prices
-- scan_history: User scan sessions
-- scan_items: Individual items in scans
```

---

## 🔑 Data Sample (Normalized)

```json
{
  "item_id": "walmart_001",
  "name": "Mainstays 24\" Self-watering window box",
  "brand": "Mainstays",
  "price": 12.97,
  "source_store": "walmart",
  "upc": "859769710190",
  "normalized_name": "mainstay 24 self water window box"
}
```

---

## 📦 How to Run

```bash
# 1. Install dependencies
npm install

# 2. Run migrations
npm run db:push

# 3. Seed database (after migration script)
npm run db:seed

# 4. Start dev server
npm run dev

# 5. Run scrapers (separate terminal)
cd scraper
source .venv/bin/activate
python run_all.py
```

---

## 📝 Notes

- Network connectivity issues resolved
- Phase 3 (Advanced Matching) is the current focus
- Gemini 2.0 Flash Lite integration is active; vision pipeline is undergoing unit testing.
- Fuzzball implementation pushed to Milestone B.
- All store data is for **M5V 2K7 postal code** (Toronto)

