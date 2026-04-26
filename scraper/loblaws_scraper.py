"""
Loblaws Flyer Scraper
=====================
Scrapes Loblaws weekly flyer data from Flipp API.

Usage:
    python loblaws_scraper.py
"""

import os
from scraper_base import ScraperBase


class LoblawsScraper(ScraperBase):
    STORE_NAME = "loblaws"
    REFERER = "https://www.loblaws.ca/"
    FLYER_MERCHANT_FILTER = "loblaws"


def main():
    postal_code = os.getenv("POSTAL_CODE", "M5V2K7")
    scraper = LoblawsScraper(postal_code=postal_code)
    scraper.run()


if __name__ == "__main__":
    main()
