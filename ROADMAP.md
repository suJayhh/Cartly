# Cartly Development Roadmap

> **Status**: Phase 1 Complete | Last Updated: 2026-04-23

---

## ✅ Phase 0: Foundation (COMPLETED)

**Objective**: Establish database infrastructure and core schema

### Completed Deliverables
- [x] SQLite database with Drizzle ORM (`better-sqlite3`)
- [x] 6-entity schema: `users`, `stores`, `products`, `pricing`, `scan_history`, `scan_items`
- [x] `/dev/db` admin route for database inspection
- [x] 506 Walmart products seeded
- [x] TypeScript types for all entities

### Database Schema
```
users          → device_id, primary_store_id, home_location
stores         → name, chain_brand, location (lat/lng), address, postal_code, store_code
products       → upc_code, name, brand, category, standard_unit, image_url
pricing        → product_id, store_id, price, is_on_sale, sale_price, valid_from, valid_to
scan_history   → user_id, image_url, total_matched_savings, created_at
scan_items     → scan_id, product_id, detected_price, matched_competitor_price_id
```

---

## ✅ Phase 1: Implementation (COMPLETED)

**Objective**: Core UI and API functionality

### Completed Deliverables
- [x] Home page with store selector
- [x] Scan page with camera/file upload (`getUserMedia`)
- [x] List page with price comparison
- [x] API routes: `/api/products`, `/api/pricing`, `/api/stores`, `/api/scan/analyze`
- [x] Postal code detection and store proximity filtering
- [x] Price comparison and savings calculator
- [x] Empty states and UI polish
- [x] Mock scan results for demo/testing
- [x] Build verification (no errors)

### Tech Stack (Phase 1)
- Next.js 15.5.15 (App Router)
- TypeScript + Tailwind CSS
- Zustand for state management
- Drizzle ORM + SQLite
- Gemini 2.0 Flash (mocked, awaiting quota)
- PWA manifest configured

---

## 🔲 Phase 2: Authentication & User Profiles

**Objective**: Device-based implicit login and session management

### Planned Features
- [ ] **Implicit Device Login** (`POST /auth/device-login`)
  - Accept unique `device_id` from client
  - Auto-create user if new device
  - Return JWT session token
  - No password required

- [ ] **JWT Session Management**
  - Server-side JWT generation with `jose` or `jsonwebtoken`
  - Token expiry: 30 days (refreshable)
  - Protected routes middleware
  - Token stored in httpOnly cookie or client storage

- [ ] **User Profile Endpoint** (`GET /user/profile`)
  - Return user preferences, primary store, home location
  - Protected by JWT auth

- [ ] **Settings Update** (`PATCH /user/settings`)
  - Update `primary_store_id`
  - Update `home_location` (lat/lng)
  - Update notification preferences

### Technical Requirements
```typescript
// Auth Request
interface DeviceLoginRequest {
  device_id: string; // UUID from client
}

// Auth Response  
interface AuthResponse {
  user_id: string;
  token: string; // JWT
  expires_at: string; // ISO timestamp
}

// User Profile
interface UserProfile {
  user_id: string;
  device_id: string;
  primary_store_id: string | null;
  home_location: { lat: number; lng: number } | null;
  created_at: string;
}
```

### Implementation Notes
- Store JWT secret in `.env` (`JWT_SECRET`)
- Use ES256K algorithm for compact tokens
- Implement token refresh endpoint
- Consider biometric/PIN unlock for sensitive actions

---

## 🔲 Phase 3: Advanced Price Matching

**Objective**: Production-grade fuzzy matching and savings calculation

### Planned Features
- [ ] **Fuzzy Product Matching** (replace mock logic)
  - Integrate `thefuzz` or `fuzzball` library for string similarity
  - Match Gemini output against `Products` table
  - Levenshtein distance + token set ratio
  - Confidence threshold: 70% minimum match

- [ ] **Multi-Store Comparison**
  - Query all stores within 10km radius
  - Return best price per matched product
  - Include store name and distance in response

- [ ] **Savings Calculation**
  - Calculate `savings_per_item = primary_store_price - best_competitor_price`
  - Sum all savings for total trip savings
  - Flag items with no savings (already best price)

- [ ] **Flyer Proof Integration**
  - Store `flyer_proof_url` in pricing records
  - Return proof URL with verified matches
  - Display "Verified Price Match" badge

### Technical Requirements
```typescript
// Fuzzy Match Request
interface FuzzyMatchRequest {
  items: string[]; // Raw item names from Gemini
  store_id?: string; // Primary store to compare against
  radius_km?: number; // Default: 10
}

// Fuzzy Match Response
interface FuzzyMatchResponse {
  matches: {
    original_item: string;
    matched_product_id: string;
    product_name: string;
    confidence: number; // 0-100
    prices: {
      store_id: string;
      store_name: string;
      price: number;
      is_on_sale: boolean;
      distance_km: number;
    }[];
    best_price: number;
    savings: number;
  }[];
  total_savings: number;
  unmatched_items: string[]; // Items with <70% match
}
```

### Algorithm: Levenshtein Distance + Token Set Ratio
```typescript
function fuzzyMatch(item: string, products: Product[]): ProductMatch {
  // 1. Normalize input (lowercase, trim)
  const normalized = item.toLowerCase().trim();
  
  // 2. Calculate scores for all products
  const scores = products.map(p => ({
    product: p,
    score: Math.max(
      levenshteinRatio(normalized, p.name.toLowerCase()),
      tokenSetRatio(normalized, `${p.brand} ${p.name}`.toLowerCase())
    )
  }));
  
  // 3. Return best match above threshold
  const best = scores.sort((a, b) => b.score - a.score)[0];
  return best.score >= 70 ? best : null;
}
```

### Implementation Notes
- Index `Products.name` and `Products.brand` for fast lookup
- Consider pre-computing search vectors for common items
- Cache fuzzy match results for 1 hour
- Log unmatched items for model improvement

---

## 🔲 Phase 4: Data Expansion

**Objective**: Seed real store and pricing data for Canadian chains

### Planned Features
- [ ] **No Frills Store Data**
  - Seed 150+ No Frills locations across Canada
  - Include postal codes and geocoordinates
  - Fetch from Sobeys/Empire data or manual entry

- [ ] **Loblaws Store Data**
  - Seed 200+ Loblaws locations
  - Map store codes to chain identifiers
  - Include regional variants (Fortinos, Zehrs, etc.)

- [ ] **Real Pricing Data**
  - Integrate with Backflipp API for flyer data
  - Parse weekly digital flyers
  - Update pricing tables nightly via cron

- [ ] **UPC/Barcode Integration**
  - Add `upc_code` field to product matching
  - Support barcode scanning input
  - Link physical products to digital records

### Data Sources
| Chain | Data Source | Format |
|-------|-------------|--------|
| Walmart | Backflipp API / Manual | JSON |
| No Frills | Sobeys Partner API | JSON |
| Loblaws | Loblaws Digital | JSON |
| Metro | Metro API | JSON |

### Technical Requirements
```typescript
// Store Entity (expanded)
interface Store {
  store_id: string;
  name: string;
  chain_brand: 'walmart' | 'no_frills' | 'loblaws' | 'metro' | 'sobeys';
  location: { lat: number; lng: number };
  address: string;
  postal_code: string; // Canadian format: A1A 1A1
  store_code: string; // Internal chain ID
  phone?: string;
  hours?: string[];
}

// Pricing Entity (expanded)
interface Pricing {
  price_id: string;
  product_id: string;
  store_id: string;
  price: number; // CAD
  is_on_sale: boolean;
  sale_price?: number;
  valid_from: Date;
  valid_to: Date;
  flyer_proof_url?: string;
  source_url?: string;
}
```

### Scraper Architecture
```
scraper/
├── walmart_scraper.py      # ✅ Complete
├── nofrills_scraper.py     # 🔲 Planned
├── loblaws_scraper.py      # 🔲 Planned
├── common/
│   ├── backflipp_client.py # Shared API client
│   ├── price_parser.py     # Normalize pricing data
│   └── store_locator.py   # Geocode postal codes
└── run_all.py              # Orchestrate nightly runs
```

### Implementation Notes
- Use `curl_cffi` for browser impersonation
- Implement retry logic with `tenacity`
- Store raw scraped data in `scraper/raw/` before processing
- Validate postal codes with Canadian format regex
- Schedule cron: `0 2 * * *` (2 AM nightly)

---

## 🔲 Phase 5: PWA Polish & Mobile Optimization

**Objective**: Native-like experience with offline capability

### Planned Features
- [ ] **Offline Mode**
  - Service Worker for asset caching
  - Cache recent scan results and store data
  - Queue scan uploads when offline
  - Sync when connection restored

- [ ] **Push Notifications**
  - Sale alerts for favorited products
  - Weekly savings digest
  - Price drop notifications
  - VAPID key setup for Web Push

- [ ] **Install Prompt**
  - Custom "Add to Home Screen" banner
  - BeforeInstallPrompt API integration
  - App icons at all required sizes

- [ ] **Geolocation Enhancement**
  - Automatic store detection on load
  - Postal code from GPS coordinates (reverse geocoding)
  - "Stores near me" quick action

- [ ] **Camera Optimization**
  - CameraX integration (if native)
  - Auto-focus and exposure adjustment
  - Image compression before upload
  - Gallery picker improvements

### Technical Requirements
```typescript
// Service Worker Strategy
const CACHE_NAME = 'cartly-v1';
const STATIC_ASSETS = [
  '/',
  '/scan',
  '/list',
  '/offline',
  '/manifest.json'
];

// Cache-first for static, network-first for API
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    event.respondWith(networkFirst(event.request));
  } else {
    event.respondWith(cacheFirst(event.request));
  }
});

// Offline Queue
interface QueuedScan {
  id: string;
  image: Blob;
  timestamp: number;
  synced: boolean;
}
```

### PWA Manifest
```json
{
  "name": "Cartly - Price Match Your Groceries",
  "short_name": "Cartly",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#10b981",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### Implementation Notes
- Use Workbox for Service Worker generation
- Implement IndexedDB for offline data storage
- Test offline flow with Chrome DevTools
- Verify PWA Lighthouse score > 90

---

## 🔲 Phase 6: Production Deployment

**Objective**: Scale to production infrastructure

### Planned Features
- [ ] **PostgreSQL + PostGIS Migration**
  - Migrate from SQLite to PostgreSQL
  - Enable PostGIS extension for spatial queries
  - Use `ST_DWithin` for radius-based store search
  - Update Drizzle schema for PostgreSQL

- [ ] **Production Deployment**
  - Vercel deployment with environment variables
  - PostgreSQL on Supabase, Neon, or Railway
  - S3/R2 for image storage
  - Cloudflare CDN for static assets

- [ ] **Security Hardening**
  - Rate limiting (`upstash/ratelimit`)
  - CORS configuration
  - Input validation with Zod
  - SQL injection prevention
  - JWT refresh token rotation

- [ ] **Monitoring & Observability**
  - Sentry for error tracking
  - Vercel Analytics
  - API response time monitoring
  - Database query optimization

### Infrastructure
```
┌─────────────────────────────────────────────────────────┐
│                      Vercel (Frontend)                   │
│                   Next.js 15 App Router                  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    Supabase/Neon                         │
│              PostgreSQL + PostGIS + RLS                  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                   Cloudflare R2                          │
│              (Image storage, flyer proofs)               │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                   Google Gemini API                      │
│                  (Vision recognition)                   │
└─────────────────────────────────────────────────────────┘
```

### Environment Variables
```env
# Production .env
DATABASE_URL=postgresql://user:pass@host:5432/cartly
JWT_SECRET=<secure-random-string>
GEMINI_API_KEY=<key>
RATELIMIT_STORAGE_URL=redis://...
S3_BUCKET=cartly-images
S3_REGION=ca-central-1
SENTRY_DSN=https://...
```

### Migration Checklist
- [ ] Export SQLite data to JSON
- [ ] Create PostgreSQL schema with PostGIS
- [ ] Import data with spatial coordinates
- [ ] Update Drizzle config for PostgreSQL
- [ ] Run integration tests
- [ ] Blue-green deployment switch
- [ ] Monitor error rates for 48 hours

---

## Timeline Summary

| Phase | Description | Status |
|-------|-------------|--------|
| 0 | Foundation (DB, schema) | ✅ Complete |
| 1 | Implementation (UI, API) | ✅ Complete |
| 2 | Authentication & User Profiles | 🔲 Planned |
| 3 | Advanced Price Matching | 🔲 Planned |
| 4 | Data Expansion | 🔲 Planned |
| 5 | PWA Polish & Mobile | 🔲 Planned |
| 6 | Production Deployment | 🔲 Planned |

---

## Dependencies Between Phases

```
Phase 0 ──► Phase 1 ──► Phase 2 ──► Phase 3 ──► Phase 4 ──► Phase 5 ──► Phase 6
   │            │            │            │            │            │
   │            │            │            │            │            │
   └────────────┴────────────┴────────────┴────────────┴────────────┘
                                    │
                              Phase 2 requires Phase 1 auth middleware
                              Phase 3 requires Phase 2 user context
                              Phase 4 feeds Phase 3 pricing data
                              Phase 5 requires Phase 3 offline logic
                              Phase 6 requires all previous phases
```

---

## Next Action

**Recommended Next Step**: Phase 2 - Authentication & User Profiles

This phase enables user-specific data (scan history, preferences) and provides the foundation for personalized savings tracking.

---

*Document Version: 1.0*
*Last Updated: 2026-04-23*
