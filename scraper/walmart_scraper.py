"""
Walmart Flyer Scraper
=====================
Scrapes Walmart weekly flyer data from Flipp API.

Usage:
    python walmart_scraper.py
"""

import os
from scraper_base import ScraperBase


class WalmartScraper(ScraperBase):
    STORE_NAME = "walmart"
    REFERER = "https://www.walmart.ca/"
    FLYER_MERCHANT_FILTER = "walmart"


def main():
    postal_code = os.getenv("POSTAL_CODE", "M5V2K7")
    scraper = WalmartScraper(postal_code=postal_code)
    scraper.run()


if __name__ == "__main__":
    main()
