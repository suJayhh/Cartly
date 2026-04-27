# Scraper Pipeline

Cartly scrapes weekly flyer data from Canadian grocery retailers via the **Flipp API** (`backflipp.wishabi.com/flipp`).

## Architecture

```
scraper/
├── scraper_base.py        # Shared Flipp API client, parsing, retry logic
├── walmart_scraper.py     # Walmart-specific scraper
├── no_frills_scraper.py   # No Frills-specific scraper
├── loblaws_scraper.py     # Loblaws-specific scraper
├── run_all.py             # Orchestrator — runs all 3 scrapers
├── brand_dict.py          # Brand/generic-name extraction
├── upc_normalizer.py      # UPC normalization utilities
├── requirements.txt       # Python dependencies
└── data/                  # Output datasets
    ├── grocery_essentials.json
    ├── unified_prices_latest.json
    └── unified_prices_normalized.json
```

## How It Works

1. Call `GET /flipp/flyers?locale=en-ca&postal_code=M5V2K7`
2. Filter flyers by merchant name (e.g., `"walmart"`, `"no frills"`, `"loblaws"`)
3. For each flyer, call `GET /flipp/items/search?flyer_ids={id}`
4. Parse items: extract name, price, brand, detect multi-buy deals, standardize units
5. Write to `{store}_flyer_items.json`

## Anti-Detection Measures

- TLS fingerprint impersonation via `curl_cffi`
- Random User-Agent rotation via `fake_useragent`
- Exponential backoff retry via `tenacity`
- 1.5–3.5s jitter between requests

## Running Scrapers

### Prerequisites

```bash
cd scraper
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

### Run Individual Store

```bash
$env:PYTHONIOENCODING='utf-8'
.\venv\Scripts\python.exe walmart_scraper.py
.\venv\Scripts\python.exe no_frills_scraper.py
.\venv\Scripts\python.exe loblaws_scraper.py
```

### Run Orchestrator

```bash
$env:PYTHONIOENCODING='utf-8'
.\venv\Scripts\python.exe run_all.py
```

> Note: `run_all.py` calls `python` directly. If dependencies are in a venv, run individual scrapers directly instead.

### Re-Seed Database

After scraping, update the database:

```bash
npx tsx scripts/seed.ts          # Seed flyer products & pricing
npx tsx scripts/seed-grocery.ts  # Seed grocery essentials
```

## Data Freshness

| Metric | Value |
|--------|-------|
| Flyer items (3 stores) | ~700 items (varies by week) |
| Grocery essentials | 79 products × 7 stores = 553 prices |

Flyers typically cover weekly cycles. Expired items are dropped on re-scrape.

## Known Limitations

- Flipp API results vary by postal code (default: `M5V2K7`)
- No UPC data from Flipp — matching relies on fuzzy name matching
- Flyer proof images are not captured (text deals only)
