# Walmart Flyer Scraper Specification
## 1. Overview
The Walmart Flyer Scraper will automatically extract current promotional prices from Walmart Canada's digital flyers. The purpose is to aggregate valid Canadian grocery deals to enable users to price-match at stores like No Frills. 

## 2. Target Database Structure (End Goal)
To facilitate accurate price matching according to strict retailer policies (e.g., No Frills), the database must capture precise metrics.

### Entities
**`Flyers` Table**
- `flyer_id` (UUID, Primary Key)
- `store_id` (UUID, Foreign Key to Stores)
- `valid_from` (Date)
- `valid_to` (Date): Crucial, as expired flyers cannot be price matched.
- `source_url` (String): Link to the original digital flyer for reference.

**`Flyer_Items` Table**
- `item_id` (UUID, Primary Key)
- `flyer_id` (UUID, Foreign Key)
- `name` (String): e.g., "Seedless Cucumbers"
- `brand` (String): e.g., "Walmart", "Lay's". Identical brands are required for most price matches.
- `price` (Decimal): The sale price.
- `multi_buy` (String): Details like "2 for $5". Wait, "Spend X get X" is excluded from matching.
- `purchase_limit` (Integer): e.g., "Limit 4 per customer". Exceeding this cannot be matched.
- `standard_unit` (String): e.g., "3 lb bag", "each", "100g". "Comparable items" require size parity.
- `image_url` (String): Required as the cashier needs "Proof of price"/visual of the flyer item.

## 3. Scraper Architecture

### Phase 1: Local Aggregation (Current)
*   **Tooling:** Python using `curl_cffi` to spoof Chrome TLS fingerprints and bypass Cloudflare/WAF bot protection. `fake_useragent` for dynamic header rotation. `tenacity` for exponential backoff retries on 403s/429s.
*   **Output:** Generates a local `walmart_flyer_data.json` or `.csv` file.
*   **Logic flow:** 
    1. Navigate to Walmart Canada's flyer page or intercept valid internal REST APIs.
    2. Extract validity dates of the current active flyer.
    3. Loop through flyer pages/grid, extracting individual items.
    4. Parse item strings to extract Name, Brand, Price, Size, Limit, and Image URL.
    5. Save locally.

### Phase 2: Cloud Sync (Future)
*   The script will adopt a cron-job architecture (e.g., AWS Lambda or GitHub Actions).
*   Instead of writing locally, records will be upserted to a PostgreSQL/PostGIS database via an API layer after being normalized.

## 4. Required Data Points for No Frills Price Matching
To successfully map a Walmart item to a Cartly user's basket for a No Frills cashier:
1. **Identical Brand/Size properties**: Extracted data must explicitly separate Brand + Item Name + Size.
2. **Current Validity Dates**: Start/End dates must be scraped globally per flyer.
3. **No "Spend/Get"**: Must filter out items explicitly dependent on "Spend $50, get $10".
4. **Visual Proof**: Must scrape the high-res URL of the specific item clipping.

## 5. Remaining Concerns & Edge Cases
1. **API Rate Limiting/Blocking:** Retailers and flyer providers (like Flipp) employ sophisticated bot protection. 
   - *Mitigation implemented:* We use `curl_cffi` (impersonate="chrome") instead of standard `requests` to hide Python's TLS footprint, combined with `fake_useragent` headers, and jitter logic (delays of 1.5 - 3.5 seconds).
2. **Unstructured Text:** Items are often just labelled "Lay's Potato Chips 235g 2/$7". We will need local logic (Regex/NLP) to separate `brand="Lay's"`, `name="Potato Chips"`, `size="235g"`, `price=3.5` (normalized), `multi="2/$7"`.
3. **Geo-Location:** Flyers differ by region. Scraper must mimic a specific postal code (e.g., Toronto M5V) to get regional prices.
