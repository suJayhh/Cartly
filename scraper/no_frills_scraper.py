"""
No Frills Flyer Scraper
=======================
Scrapes No Frills weekly flyer data from Flipp API.

Usage:
    python no_frills_scraper.py
"""

import os
import sys
from scraper_base import ScraperBase


class NoFrillsScraper(ScraperBase):
    STORE_NAME = "no_frills"
    REFERER = "https://www.nofrills.ca/"
    FLYER_MERCHANT_FILTER = "no frills"


def main():
    postal_code = os.getenv("POSTAL_CODE", "M5V2K7")
    scraper = NoFrillsScraper(postal_code=postal_code)
    scraper.run()


if __name__ == "__main__":
    main()
