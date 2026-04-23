import os
import random
import time
import json
import logging
import re
from curl_cffi import requests
from fake_useragent import UserAgent
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from datetime import datetime

# Suppress fake_useragent network fallback warnings
logging.getLogger("fake_useragent").setLevel(logging.ERROR)

# Generate realistic user agents
ua = UserAgent(platforms=['pc'], browsers=['chrome', 'edge', 'safari'])

def get_headers():
    """Generates realistic browser headers to evade basic bot detection."""
    return {
        "User-Agent": ua.random,
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "en-US,en;q=0.9,en-CA;q=0.8",
        "Referer": "https://www.nofrills.ca/",
        "Sec-Ch-Ua-Mobile": "?0",
        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "cross-site",
    }

class ScraperException(Exception):
    """Custom exception for scraping errors to trigger Tenacity retries."""
    pass

@retry(
    stop=stop_after_attempt(5),
    wait=wait_exponential(multiplier=1.5, min=2, max=10),
    retry=retry_if_exception_type(ScraperException),
    reraise=True
)
def fetch_flyers_with_retry(url, params, headers, proxies):
    """Attempts to fetch flyer data with exponential backoff on failures/blocks."""
    time.sleep(random.uniform(1.5, 3.5)) # Jitter to prevent rate limit detection
    
    response = requests.get(
        url, 
        params=params, 
        headers=headers, 
        proxies=proxies,
        impersonate="chrome"
    )
    
    print(f"Status Code: {response.status_code}")
    
    if response.status_code in [403, 429]:
        print(f"Blocked by server (Status {response.status_code}). Retrying...")
        raise ScraperException(f"Blocked with status {response.status_code}")
        
    if response.status_code != 200:
        raise ScraperException(f"Unexpected status code {response.status_code}: {response.text[:100]}")
        
    return response.json()

def parse_item(raw_item):
    """Applies basic Regex to parse unstructured item strings."""
    name = raw_item.get("name", "")
    description = raw_item.get("description", "")
    full_text = f"{name} {description}"
    
    parsed = {
        "item_id": raw_item.get("id"),
        "name": name,
        "brand": raw_item.get("brand", ""),
        "price": raw_item.get("current_price"),
        "image_url": raw_item.get("cutout_image_url") or raw_item.get("image_url"),
        "valid_to": raw_item.get("valid_to"),
        "multi_buy": None,
        "purchase_limit": None,
        "standard_unit": None,
        "raw_text": full_text.strip(),
        "upc": None
    }
    
    # Extract Multi-buys
    multi_match = re.search(r'(\d+)\s*(?:/|for)\s*\$?(\d+\.?\d*)', full_text, re.IGNORECASE)
    if multi_match:
        parsed["multi_buy"] = multi_match.group(0)
        if not parsed["price"]:
            try:
                parsed["price"] = round(float(multi_match.group(2)) / int(multi_match.group(1)), 2)
            except: pass
            
    # Extract limits
    limit_match = re.search(r'limit\s*(?:of\s*)?(\d+)', full_text, re.IGNORECASE)
    if limit_match:
        parsed["purchase_limit"] = int(limit_match.group(1))
        
    # Extract sizes
    size_match = re.search(r'(\d+(?:\.\d+)?)\s*(g|kg|ml|l|lb|lbs|oz)', full_text, re.IGNORECASE)
    if size_match:
        parsed["standard_unit"] = size_match.group(0).lower()
        
    return parsed

def get_items_for_flyer(flyer_id, postal_code, headers, proxies):
    url = "https://backflipp.wishabi.com/flipp/items/search"
    params = {
        "locale": "en-ca",
        "postal_code": postal_code,
        "flyer_ids": flyer_id
    }
    print(f"  -> Fetching items for flyer {flyer_id}...")
    try:
        data = fetch_flyers_with_retry(url, params, headers, proxies)
        raw_items = data.get("items", [])
        print(f"  -> Found {len(raw_items)} items in flyer {flyer_id}")
        return [parse_item(item) for item in raw_items]
    except Exception as e:
        print(f"  -> Error fetching items for flyer {flyer_id}: {e}")
        return []

def main():
    postal_code = os.getenv("POSTAL_CODE", "M5V2K7")
    url = "https://backflipp.wishabi.com/flipp/flyers"
    params = {
        "locale": "en-ca",
        "postal_code": postal_code
    }
    
    proxy_url = os.getenv("SCRAPER_PROXY_URL")
    proxies = {"http": proxy_url, "https": proxy_url} if proxy_url else None
    
    headers = get_headers()
    print(f"Fetching No Frills flyers for postal code {postal_code}...")
    print(f"Using TLS Fingerprint impersonation (Chrome) and UA: {headers['User-Agent']}")
    
    data = fetch_flyers_with_retry(url, params, headers, proxies)
    
    no_frills_flyers = [
        f for f in data.get('flyers', []) 
        if 'no frills' in f.get('merchant', '').lower()
    ]
    
    print(f"Successfully found {len(no_frills_flyers)} No Frills flyers.")
    
    if not no_frills_flyers:
        print("WARNING: No No Frills flyers found for this postal code. Check if postal code is valid.")
        all_parsed_items = []
    else:
        all_parsed_items = []
        for flyer in no_frills_flyers:
            flyer_id = flyer.get('id')
            print(f"Flyer ID: {flyer_id}, Valid From: {flyer.get('valid_from')}, Valid To: {flyer.get('valid_to')}")
            items = get_items_for_flyer(flyer_id, postal_code, headers, proxies)
            all_parsed_items.extend(items)
            
    output_file = "no_frills_flyer_items.json"
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(all_parsed_items, f, indent=2, ensure_ascii=False)
        
    print(f"Extraction complete! Saved {len(all_parsed_items)} total items to {output_file}")

if __name__ == "__main__":
    main()
