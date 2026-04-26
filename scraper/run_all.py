#!/usr/bin/env python3
"""
Cartly PriceMatchr - Unified Scraper Orchestrator
==================================================
Runs all retailer scrapers and combines results into a unified dataset.
Designed for nightly cron jobs or manual triggers.

Usage:
    python run_all.py                    # Run all scrapers
    python run_all.py --store walmart    # Run specific store
    python run_all.py --dry-run          # Test without saving
"""

import os
import sys
import json
import subprocess
import argparse
from datetime import datetime
from pathlib import Path

# Config
SCRAPER_DIR = Path(__file__).parent
DATA_DIR = SCRAPER_DIR / "data"
POSTAL_CODE = os.getenv("POSTAL_CODE", "M5V2K7")

SCRAPERS = {
    "walmart": "walmart_scraper.py",
    "no_frills": "no_frills_scraper.py",
    "loblaws": "loblaws_scraper.py",
}

# All scrapers now use the shared ScraperBase from scraper_base.py
# and brand_dict.py for automatic brand/generic_name extraction.

def ensure_data_dir():
    """Create data directory if it doesn't exist."""
    DATA_DIR.mkdir(exist_ok=True)
    print(f"Data directory: {DATA_DIR}")

def run_scraper(store_name: str, dry_run: bool = False) -> dict:
    """Run a single scraper and return results."""
    scraper_file = SCRAPER_DIR / SCRAPERS[store_name]
    
    if not scraper_file.exists():
        return {
            "store": store_name,
            "status": "error",
            "message": f"Scraper not found: {scraper_file}"
        }
    
    print(f"\n{'='*60}")
    print(f"Running {store_name} scraper...")
    print(f"{'='*60}")
    
    if dry_run:
        print(f"  [DRY RUN] Would execute: {scraper_file}")
        return {"store": store_name, "status": "skipped", "dry_run": True}
    
    result = subprocess.run(
        ["python", str(scraper_file)],
        cwd=str(SCRAPER_DIR),
        capture_output=True,
        text=True
    )
    
    output_file = SCRAPER_DIR / f"{store_name}_flyer_items.json"
    
    if result.returncode == 0 and output_file.exists():
        with open(output_file, 'r', encoding='utf-8') as f:
            items = json.load(f)
        return {
            "store": store_name,
            "status": "success",
            "items_count": len(items),
            "output_file": str(output_file)
        }
    else:
        return {
            "store": store_name,
            "status": "error",
            "message": result.stderr or "Unknown error",
            "returncode": result.returncode
        }

def load_items(store_name: str) -> list:
    """Load items from a store's JSON file."""
    output_file = SCRAPER_DIR / f"{store_name}_flyer_items.json"
    if output_file.exists():
        with open(output_file, 'r', encoding='utf-8') as f:
            return json.load(f)
    return []

def create_unified_dataset(results: list) -> dict:
    """Combine all store data into a unified dataset with metadata."""
    all_items = []
    for result in results:
        if result["status"] == "success":
            items = load_items(result["store"])
            for item in items:
                item["source_store"] = result["store"]
            all_items.extend(items)
    
    return {
        "metadata": {
            "generated_at": datetime.now().isoformat(),
            "postal_code": POSTAL_CODE,
            "stores_included": [r["store"] for r in results if r["status"] == "success"],
            "total_items": len(all_items)
        },
        "items": all_items
    }

def save_unified_dataset(unified_data: dict):
    """Save unified dataset with timestamp."""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"unified_prices_{timestamp}.json"
    output_path = DATA_DIR / filename
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(unified_data, f, indent=2, ensure_ascii=False)
    
    # Also save as 'latest' for easy access
    latest_path = DATA_DIR / "unified_prices_latest.json"
    with open(latest_path, 'w', encoding='utf-8') as f:
        json.dump(unified_data, f, indent=2, ensure_ascii=False)
    
    print(f"\nUnified dataset saved to: {output_path}")
    print(f"Latest version: {latest_path}")
    return output_path

def main():
    parser = argparse.ArgumentParser(description="Cartly Scraper Orchestrator")
    parser.add_argument("--store", choices=list(SCRAPERS.keys()), 
                        help="Run only specific store scraper")
    parser.add_argument("--dry-run", action="store_true",
                        help="Test run without executing scrapers")
    args = parser.parse_args()
    
    print("=" * 60)
    print("Cartly PriceMatchr - Scraper Orchestrator")
    print("=" * 60)
    print(f"Postal Code: {POSTAL_CODE}")
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    ensure_data_dir()
    
    stores_to_run = [args.store] if args.store else list(SCRAPERS.keys())
    
    results = []
    for store in stores_to_run:
        result = run_scraper(store, dry_run=args.dry_run)
        results.append(result)
        print(f"  -> {store}: {result['status']}")
    
    print("\n" + "=" * 60)
    print("Summary")
    print("=" * 60)
    for r in results:
        if r["status"] == "success":
            print(f"  ✓ {r['store']}: {r.get('items_count', 0)} items")
        else:
            print(f"  ✗ {r['store']}: {r.get('message', 'Failed')}")
    
    if not args.dry_run:
        unified = create_unified_dataset(results)
        save_unified_dataset(unified)
        print(f"\nTotal items collected: {unified['metadata']['total_items']}")
    
    print("\nDone!")

if __name__ == "__main__":
    main()