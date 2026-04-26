"""
Cartly Scraper Base Module
==========================
Shared base functionality for all retailer scrapers.

Refactored to eliminate ~90% code duplication between walmart_scraper.py,
no_frills_scraper.py, and loblaws_scraper.py.

Usage in a retailer scraper:
    from scraper_base import ScraperBase, ScraperException

    class MyStoreScraper(ScraperBase):
        STORE_NAME = "my_store"
        REFERER = "https://www.mystore.ca/"
        FLYER_MERCHANT_FILTER = "my store"

    if __name__ == "__main__":
        scraper = MyStoreScraper()
        scraper.run()
"""

import os
import re
import json
import random
import time
import logging
from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any
from curl_cffi import requests
from fake_useragent import UserAgent
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

# Local import
from brand_dict import extract_brand, extract_generic_name

# Suppress fake_useragent network fallback warnings
logging.getLogger("fake_useragent").setLevel(logging.ERROR)

# Generate realistic user agents
ua = UserAgent(platforms=['pc'], browsers=['chrome', 'edge', 'safari'])


class ScraperException(Exception):
    """Custom exception for scraping errors to trigger Tenacity retries."""
    pass


class ScraperBase(ABC):
    """
    Abstract base class for retailer flyer scrapers.
    
    Subclasses must define:
        STORE_NAME      : str   — e.g. "walmart"
        REFERER         : str   — e.g. "https://www.walmart.ca/"
        FLYER_MERCHANT_FILTER : str — e.g. "walmart" (matched case-insensitively)
    
    Optional overrides:
        FLIPP_API_URL   : str   — default "https://backflipp.wishabi.com/flipp"
        OUTPUT_FILENAME : str   — default "{store_name}_flyer_items.json"
        FLYER_FILTER_FUNC : callable — custom merchant filter, defaults to substring match
    """

    # --- Subclass configuration (MUST override) ---
    STORE_NAME: str = ""
    REFERER: str = ""
    FLYER_MERCHANT_FILTER: str = ""

    # --- Optional overrides ---
    FLIPP_API_URL: str = "https://backflipp.wishabi.com/flipp"
    FLYER_FILTER_FUNC = None

    def __init__(self, postal_code: str | None = None):
        if not self.STORE_NAME or not self.REFERER or not self.FLYER_MERCHANT_FILTER:
            raise ValueError(
                f"{type(self).__name__} must define STORE_NAME, REFERER, "
                f"and FLYER_MERCHANT_FILTER"
            )
        self.postal_code = postal_code or os.getenv("POSTAL_CODE", "M5V2K7")
        self.proxy_url = os.getenv("SCRAPER_PROXY_URL")
        self.proxies = (
            {"http": self.proxy_url, "https": self.proxy_url}
            if self.proxy_url else None
        )
        self.headers = self._get_headers()
        self.output_filename = f"{self.STORE_NAME}_flyer_items.json"

    def _get_headers(self) -> dict:
        """Generates realistic browser headers to evade basic bot detection."""
        return {
            "User-Agent": ua.random,
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": "en-US,en;q=0.9,en-CA;q=0.8",
            "Referer": self.REFERER,
            "Sec-Ch-Ua-Mobile": "?0",
            "Sec-Fetch-Dest": "empty",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Site": "cross-site",
        }

    # ── Network layer ──────────────────────────────────────────────────

    def _get_proxies(self) -> dict | None:
        return self.proxies

    @retry(
        stop=stop_after_attempt(5),
        wait=wait_exponential(multiplier=1.5, min=2, max=10),
        retry=retry_if_exception_type(ScraperException),
        reraise=True,
    )
    def fetch_json_with_retry(self, url: str, params: dict) -> Any:
        """
        Fetches JSON from the Flipp API with exponential backoff.
        Raises ScraperException on block/unexpected status.
        """
        time.sleep(random.uniform(1.5, 3.5))  # Jitter

        response = requests.get(
            url,
            params=params,
            headers=self.headers,
            proxies=self._get_proxies(),
            impersonate="chrome",
        )

        print(f"Status Code: {response.status_code}")

        if response.status_code in (403, 429):
            print(f"Blocked by server (Status {response.status_code}). Retrying...")
            raise ScraperException(f"Blocked with status {response.status_code}")

        if response.status_code != 200:
            raise ScraperException(
                f"Unexpected status code {response.status_code}: {response.text[:100]}"
            )

        return response.json()

    # ── Item parsing ──────────────────────────────────────────────────

    def parse_item(self, raw_item: dict) -> dict:
        """
        Parse a raw Flipp item into a structured dict with brand extraction.
        
        Override in subclass if the retailer API returns items in a different format.
        """
        name = raw_item.get("name", "")
        description = raw_item.get("description", "")
        full_text = f"{name} {description}"

        # Extract brand from the raw API brand field, falling back to product name analysis
        raw_brand = raw_item.get("brand", "") or ""
        brand = extract_brand(full_text, known_brand=raw_brand)

        # Extract generic name by stripping brand prefix
        generic_name = extract_generic_name(name, brand=brand)

        parsed: dict = {
            "item_id": raw_item.get("id"),
            "name": name,
            "brand": brand,
            "generic_name": generic_name,
            "price": raw_item.get("current_price"),
            "image_url": raw_item.get("cutout_image_url") or raw_item.get("image_url"),
            "valid_to": raw_item.get("valid_to"),
            "multi_buy": None,
            "purchase_limit": None,
            "standard_unit": None,
            "raw_text": full_text.strip(),
            "upc": None,
        }

        # Extract multi-buy deals (e.g. 2/$7, 3 for $5)
        multi_match = re.search(
            r'(\d+)\s*(?:/|for)\s*\$?(\d+\.?\d*)', full_text, re.IGNORECASE
        )
        if multi_match:
            parsed["multi_buy"] = multi_match.group(0)
            if not parsed["price"]:
                try:
                    parsed["price"] = round(
                        float(multi_match.group(2)) / int(multi_match.group(1)), 2
                    )
                except Exception:
                    pass

        # Extract purchase limits
        limit_match = re.search(r'limit\s*(?:of\s*)?(\d+)', full_text, re.IGNORECASE)
        if limit_match:
            parsed["purchase_limit"] = int(limit_match.group(1))

        # Extract sizes / standard units (e.g. 235g, 2L, 5 lb)
        size_match = re.search(
            r'(\d+(?:\.\d+)?)\s*(g|kg|ml|l|lb|lbs|oz)\b', full_text, re.IGNORECASE
        )
        if size_match:
            parsed["standard_unit"] = size_match.group(0).lower()

        return parsed

    # ── Flyer / item fetching ─────────────────────────────────────────

    def get_flyers(self) -> list[dict]:
        """Fetch list of all flyers from Flipp for the given postal code."""
        url = f"{self.FLIPP_API_URL}/flyers"
        params = {"locale": "en-ca", "postal_code": self.postal_code}
        print(
            f"Fetching {self.STORE_NAME} flyers for postal code "
            f"{self.postal_code}..."
        )
        print(
            f"Using TLS Fingerprint impersonation (Chrome) and UA: "
            f"{self.headers['User-Agent']}"
        )
        data = self.fetch_json_with_retry(url, params)

        if self.FLYER_FILTER_FUNC:
            flyers = [
                f for f in data.get("flyers", [])
                if self.FLYER_FILTER_FUNC(f)
            ]
        else:
            flyers = [
                f for f in data.get("flyers", [])
                if self.FLYER_MERCHANT_FILTER in f.get("merchant", "").lower()
            ]

        print(f"Successfully found {len(flyers)} {self.STORE_NAME} flyers.")
        if not flyers:
            print(
                f"WARNING: No {self.STORE_NAME} flyers found for postal code "
                f"{self.postal_code}. Check if postal code is valid."
            )
        return flyers

    def get_items_for_flyer(self, flyer_id) -> list[dict]:
        """Fetch all items for a given flyer ID."""
        url = f"{self.FLIPP_API_URL}/items/search"
        params = {
            "locale": "en-ca",
            "postal_code": self.postal_code,
            "flyer_ids": flyer_id,
        }
        print(f"  -> Fetching items for flyer {flyer_id}...")
        try:
            data = self.fetch_json_with_retry(url, params)
            raw_items = data.get("items", [])
            print(f"  -> Found {len(raw_items)} items in flyer {flyer_id}")
            return [self.parse_item(item) for item in raw_items]
        except Exception as e:
            print(f"  -> Error fetching items for flyer {flyer_id}: {e}")
            return []

    # ── Entry point ───────────────────────────────────────────────────

    def run(self) -> list[dict]:
        """Main scrape flow: fetch flyers → fetch items → write JSON."""
        flyers = self.get_flyers()

        all_items: list[dict] = []
        for flyer in flyers:
            flyer_id = flyer.get("id")
            print(
                f"Flyer ID: {flyer_id}, "
                f"Valid From: {flyer.get('valid_from')}, "
                f"Valid To: {flyer.get('valid_to')}"
            )
            items = self.get_items_for_flyer(flyer_id)
            all_items.extend(items)

        with open(self.output_filename, "w", encoding="utf-8") as f:
            json.dump(all_items, f, indent=2, ensure_ascii=False)

        print(
            f"Extraction complete! Saved {len(all_items)} total items "
            f"to {self.output_filename}"
        )
        return all_items


__all__ = [
    "ScraperBase",
    "ScraperException",
    "extract_brand",
    "extract_generic_name",
]
