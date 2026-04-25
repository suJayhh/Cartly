# Cartly: Backend & Database Technical Specification
[[README]] | [[ROADMAP]] | [[PROJECT_SNAPSHOT]] | [[PROJECT_COMPLETION_SUMMARY]] | [[change]]

## 1. System Overview
Cartly is a grocery shopping aid that utilizes computer vision to identify items in a grocery cart and provides real-time price matching against Canadian competitors.

## 2. Core Entities & Data Models

### User Profile
*   `user_id`: UUID (Primary Key)
*   `device_id`: String (Unique, used for implicit login)
*   `primary_store_id`: UUID (Foreign Key to Stores, Optional)
*   `home_location`: Point (lat/long, Optional)
*   `created_at`: Timestamp

### Stores (Canadian Grocery Chains)
*   `store_id`: UUID (Primary Key)
*   `name`: String (e.g., "Loblaws", "No Frills", "Walmart CA")
*   `chain_brand`: String
*   `logo_url`: String (URL to brand assets)
*   `location`: Point (lat/long)
*   `address`: String
*   `postal_code`: String
*   `store_code`: String (Internal chain identifier)

### Products
*   `product_id`: UUID (Primary Key)
*   `upc_code`: String (Unique index)
*   `name`: String
*   `brand`: String
*   `category`: String (Produce, Dairy, Meat, etc.)
*   `standard_unit`: String (e.g., "3lb Bag", "2L", "1lb")
*   `image_url`: String

### Pricing & Flyers
*   `price_id`: UUID (Primary Key)
*   `product_id`: UUID (Foreign Key)
*   `store_id`: UUID (Foreign Key)
*   `price`: Decimal
*   `is_on_sale`: Boolean
*   `sale_price`: Decimal (Optional)
*   `valid_from`: Timestamp
*   `valid_to`: Timestamp
*   `flyer_proof_url`: String (URL to flyer image/PDF snippet)
*   `source_url`: String (Link to digital flyer)

### Scan History
*   `scan_id`: UUID (Primary Key)
*   `user_id`: UUID (Foreign Key)
*   `image_url`: String (Original cart photo)
*   `total_matched_savings`: Decimal
*   `created_at`: Timestamp

### Scan Items (Line items for each scan)
*   `scan_item_id`: UUID (Primary Key)
*   `scan_id`: UUID (Foreign Key)
*   `product_id`: UUID (Foreign Key)
*   `detected_price`: Decimal
*   `matched_competitor_price_id`: UUID (Foreign Key to Pricing)

## 3. API Endpoints (RESTful)

### Auth & User
*   `POST /auth/device-login`: Implicit login. Accepts a unique `device_id`. If it doesn't exist, creates a new user. Returns a session JWT or UUID.
*   `GET /user/profile`
*   `PATCH /user/settings` (Update primary store/location)

### Scanning & Recognition
*   `POST /scan/upload`: Accepts image (PNG or JPG) from the native camera or photo gallery, returns detected products and matches.
    *   *Logic:* Image -> Gemini Vision API -> Item List -> Product ID Lookup -> Pricing Query -> Best Match.
*   `GET /scan/history`: Returns user's past scans.
*   `GET /scan/{scan_id}`: Detailed view of a specific scan.

### Stores & Pricing
*   `GET /stores/nearby`: Query based on user lat/long.
*   `GET /flyer/{price_id}`: Fetches specific flyer proof data.

## 4. Key Business Logic

### Price Match Logic
1.  Identify items via Gemini Vision API (see Section 6).
2.  Query `Pricing` table for the `product_id`.
3.  Filter by `store_id` within a 5-10km radius of the user's current location.
4.  Sort by `price` (ASC).
5.  If `min(competitor_price) < primary_store_price`, return as a "Verified Match".

### Savings Calculation
*   `Potential Trip Savings` = Σ (Primary Store Price - Best Competitor Price) for all matched items in current cart.

## 5. Technology Stack Recommendations
*   **Database:** PostgreSQL with PostGIS extension (for location-based queries).
*   **Storage:** AWS S3 or Google Cloud Storage (for flyer proofs and user cart images).
*   **Image Recognition:** Google Gemini API (`gemini-2.0-flash`) — see Section 6.
*   **Backend:** Node.js (Express) or Python (FastAPI).
*   **Caching:** Redis (for store/pricing data frequently accessed).
*   **Mobile Client (MVP):** Android (Kotlin or Java) using CameraX for image capture and Intents for gallery selection.

---

## 6. Gemini API Integration — Image Recognition Pipeline

### 6.1 Overview
Cartly uses the **Google Gemini API** (model: `gemini-2.0-flash`) to analyse photos of grocery carts, shelves, or individual items. The API receives an image and returns a plain list of recognised items — nothing else.

Images are ingested via the mobile app, where the user can either:
1. Capture a new image using the native camera integration.
2. Select an existing photo from their device's photo storage/gallery.

Only PNG and JPG formats are supported. The initial Minimum Viable Product (MVP) will be built for Android.

### 6.2 API Configuration

| Setting | Value |
|---|---|
| **Endpoint** | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent` |
| **API Key** | `GEMINI_API_KEY` (placeholder — store in environment variable, **never** hard-code) |
| **Model** | `gemini-flash-lite-latest` |
| **Max Output Tokens** | `1024` |
| **Temperature** | `0.1` (low creativity — we want deterministic, accurate labels) |

### 6.3 System Prompt

The system prompt below **must** be sent with every request to enforce output discipline:

```
You are a grocery item identifier for a Canadian grocery shopping app.

Rules — follow every one exactly:
1. Respond ONLY with a JSON array of item names. No greetings, explanations, apologies, caveats, or any other text.
2. Use the most common, everyday Canadian English name for each item (e.g. "apples" not "Malus domestica", "milk" not "dairy beverage").
3. For fresh produce and unpackaged goods: list only the generic item name. Do NOT include brand, cultivar, species, or variety (e.g. "apples" not "Gala apples", "bananas" not "Cavendish bananas", "tomatoes" not "Roma tomatoes").
4. For packaged / branded convenience items (chips, drinks, cereal, etc.): include the brand AND flavour/variant when visible (e.g. "Lay's Ketchup Chips", "Old Dutch Salt & Vinegar Chips", "Coca-Cola Zero Sugar 355 mL").
5. If a quantity is clearly visible (e.g. a bag labelled "5 lb"), append it to the name (e.g. "apples 5 lb bag").
6. This is a Canadian-only product. Use Canadian brand names and spellings (e.g. "President's Choice", "No Name", "flavour" not "flavor").
7. If you cannot identify an item with reasonable confidence, omit it entirely — do NOT guess.
8. Return an empty array [] if no grocery items are detected.
```

### 6.4 Request Format

```json
{
  "contents": [
    {
      "role": "user",
      "parts": [
        {
          "inline_data": {
            "mime_type": "image/jpeg",
            "data": "<BASE64_ENCODED_IMAGE>"
          }
        },
        {
          "text": "Identify every grocery item in this photo."
        }
      ]
    }
  ],
  "system_instruction": {
    "parts": [
      {
        "text": "<SYSTEM_PROMPT_FROM_6.3>"
      }
    ]
  },
  "generation_config": {
    "temperature": 0.1,
    "max_output_tokens": 1024,
    "response_mime_type": "application/json"
  }
}
```

### 6.5 Expected Response Format

The model should return **only** a valid JSON array:

```json
[
  "apples",
  "bananas",
  "Lay's Ketchup Chips",
  "2% milk 4 L",
  "President's Choice White Cheddar Macaroni & Cheese"
]
```

No wrapper object, no explanatory text, no markdown fences.

### 6.6 Backend Processing Pipeline

1. **Receive** image via `POST /scan/upload` (sourced from camera or gallery).
2. **Validate** image format (JPG or PNG only) and size (max 10 MB).
3. **Base64-encode** the image.
4. **Send** to Gemini API with the system prompt and generation config above.
5. **Parse** the JSON array response.
6. **Normalise** each item name (lowercase, trim whitespace, and filter quantity descriptors like "bag of", "carton of", etc.) for database matching.
7. **Fuzzy-match** each item against the `Products` table (`name`, `brand` fields).
8. **Return** matched products and pricing data to the client.

### 6.7 Error Handling

| Scenario | Action |
|---|---|
| Gemini returns non-JSON | Retry once; if still invalid, return HTTP 502 with `"error": "vision_parse_failed"` |
| Gemini returns empty array `[]` | Return HTTP 200 with `"items": [], "message": "No items detected"` |
| API key invalid / quota exceeded | Return HTTP 503 with `"error": "vision_service_unavailable"` |
| Image too large or corrupt | Return HTTP 400 with `"error": "invalid_image"` |

### 6.8 Environment Variable

```env
# .env — NEVER commit this file
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
```
