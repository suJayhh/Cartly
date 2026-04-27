# Price Scrapers (`scraper/`)

Python scrapers that collect weekly flyer data from Canadian retailers via the Flipp API.

## Setup

```bash
cd scraper
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

## Running Scrapers

```bash
# Individual stores
.\venv\Scripts\python.exe walmart_scraper.py
.\venv\Scripts\python.exe no_frills_scraper.py
.\venv\Scripts\python.exe loblaws_scraper.py

# Or use the orchestrator
.\venv\Scripts\python.exe run_all.py
```

## Files

| File | Purpose |
|------|---------|
| `scraper_base.py` | Shared base class with Flipp API client, retry logic, parsing |
| `walmart_scraper.py` | Walmart scraper |
| `no_frills_scraper.py` | No Frills scraper |
| `loblaws_scraper.py` | Loblaws scraper |
| `run_all.py` | Orchestrator that runs all scrapers |
| `brand_dict.py` | Brand/generic-name extraction heuristics |
| `upc_normalizer.py` | UPC normalization utilities |
| `requirements.txt` | Python dependencies |

## Output

Scraped data is written to:
- `{store}_flyer_items.json` — per-store raw output
- `data/unified_prices_latest.json` — combined dataset
- `data/unified_prices_normalized.json` — normalized for seeding

## After Scraping

Re-seed the database:

```bash
cd ..
npx tsx scripts/seed.ts
```

See [docs/SCRAPERS.md](../docs/SCRAPERS.md) for full documentation.
