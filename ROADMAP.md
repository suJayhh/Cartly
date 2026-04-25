# Cartly Development Roadmap
[[README]] | [[PROJECT_SNAPSHOT]] | [[PROJECT_COMPLETION_SUMMARY]] | [[change]] | [[Cartly Specs]] | [[test-scan-results/manual-log]]


> **Status**: Core Implementation Active | Last Updated: 2026-04-25 (Milestone B Complete)

---

## ✅ Phase 0: Foundation (COMPLETED)

**Objective**: Establish database infrastructure and core schema

### Completed Deliverables
- [x] SQLite database with Drizzle ORM (`better-sqlite3`)
- [x] 6-entity schema: `users`, `stores`, `products`, `pricing`, `scan_history`, `scan_items`
- [x] `/dev/db` admin route for database inspection
- [x] 1006 products seeded (Unified JSON)
- [x] TypeScript types for all entities

---

## ✅ Phase 1: Implementation (COMPLETED)

**Objective**: Core UI and API functionality

### Completed Deliverables
- [x] Home page with store selector
- [x] Scan page with camera/file upload (`getUserMedia`)
- [x] List page with price comparison
- [x] API routes: `/api/products`, `/api/pricing`, `/api/stores`, `/api/scan/analyze`
- [x] Postal code detection and store proximity filtering
- [x] Real fuzzy matching with `fuzzball` (70% threshold)
- [x] CameraCapture component with flash/switch support
- [x] PWA manifest configured

---

## ⚠️ Phase 2: Authentication & User Profiles (~90% COMPLETE)

**Objective**: Device-based implicit login and session management

### Status Update (2026-04-23)
- [x] **Implicit Device Login** (`POST /auth/device-login`) - Fully implemented
- [x] **JWT Session Management** - Implemented using `jose` library
- [x] **User Profile Endpoint** (`GET /user/profile`) - Fully implemented
- [x] **Settings Update** (`PATCH /user/settings`) - Fully implemented
- [x] **Zustand Auth Store** - Implemented with persistence
- [ ] **Middleware Hardening** - Current middleware is basic; needs proper `jose` signature verification
- [ ] **Environment Security** - `JWT_SECRET` missing from `.env.example`

---

## ⚠️ Phase 3: Advanced Price Matching (PARTIAL)

**Objective**: Production-grade fuzzy matching and savings calculation

### Status Update (2026-04-25)
- [ ] **Fuzzy Product Matching** - To be implemented using `fuzzball` (Pushed down the line)
- [ ] **Multi-Store Pricing API** - `/api/pricing` needs refinement for cross-store comparisons
- [x] **Advanced Normalization** - Regex filtering for container phrasing ("bag of", etc.)
- [x] **Savings Calculation** - Integrated savings logic in `clientMatching.ts`
- [ ] **Flyer Proof Integration** - `flyer_proof_url` field not yet fully wired to UI


---

## ⚠️ Phase 4: Data Expansion (PARTIAL)

**Objective**: Seed real store and pricing data for Canadian chains

### Status Update (2026-04-23)
- [x] **Walmart Scraper** - Fully implemented with retry logic
- [x] **No Frills Scraper** - Fully implemented
- [x] **Loblaws Scraper** - Fully implemented
- [x] **Real Pricing Data** - 840+ records seeded from unified JSON
- [ ] **Schema Alignment** - Seed script attempts to write to non-existent fields (`chainBrand`, `address`, `isOnSale`)
- [ ] **Store Data Expansion** - 7 stores configured but database schema needs update to support full metadata
- [ ] **Targeted Scraping** - Need to add Bob's Red Mill (Flour, Oats), Vital Farms (Eggs), and Fresh Produce (Oranges, Cilantro) to the database to support scan matching.

---

## 🛣️ Bridge to Phase 5: Strategic Completion Roadmap

**Objective**: Resolve technical debt and complete missing core logic before PWA Polish.

### Milestone A: Data Foundation & Schema Alignment (DONE)
- [x] **Step A1: Schema Expansion (`src/db/schema.ts`)**
- [x] **Step A2: Database Migration**
- [x] **Step A3: Seed Consolidation**

### Milestone B: Core Price Matching Engine (DONE)
- [x] **Step B1: Savings Calculation Utility** - Logic to find `lowest_away_price` vs `home_price`.
- [x] **Step B2: Upgrade Pricing API** - Return `flyer_proof_url` and calculated savings.
- [x] **Step B3: Best Price Logic** - UI highlighting for the lowest price store across scanned items.
- [x] **Step B4: Harden Gemini prompt** - structured JSON, retries, confidence scoring.
- [ ] **Step B5: E2E Unit Testing** - Implement unit tests for the full Milestone B e2e flow (Refer to [[unit_test_required]]).





### Milestone C: The Scan-to-Match Pipeline (DONE)
- [x] **Step C1: Overhaul Scan API**
- [x] **Step C2: Refine Gemini Parsing** - Upgraded to `gemini-flash-lite-latest`
- [x] **Step C3: Unit Test Success (2026-04-25)** - Validated scan/analyze pipeline with 100% API success (HTTP 200).
    - **Log**: [[test-scan-results/manual-log]]
    - **Results**: Correctly extracted 6/6 items (Mangoes, Almond Flour, Oats, Eggs, Oranges, Cilantro).
    - **Current Gap**: 5/6 items were "not found in database" due to missing scraped data.
    - **Note**: Automatic price matching logic is still pending implementation.

### Milestone D: UI/UX Integration (PARTIAL)
- [x] **Step D1: Scan Results UI** - Now displays real savings from matched items.
- [ ] **Step D2: Flyer Proof Integration** - Add "View Flyer" button/modal to `ProductCard`.
- [ ] **Step D3: Shopping List Sync** - Ensure list reflects "Home vs. Away" savings logic.
- [ ] **Step D4: User Overrides** - Implement "Edit", "Add New", and "Delete" functionality for scanned items.
- [ ] **Step D5: UX Polish** - Add scanning animations and improve empty states for "not found" items.


### Milestone E: Security & Auth Housekeeping
- [ ] **Step E1: Fix Middleware** - Rewrite `src/middleware.ts` to use `jose` for full token verification.
- [ ] **Step E2: Env Cleanup** - Add `JWT_SECRET` to `.env.example`.

---

## 🔲 Phase 5: PWA Polish & Mobile Optimization

**Objective**: Native-like experience with offline capability

### Planned Features
- [ ] **Offline Mode** - Service Worker + IndexedDB
- [ ] **Push Notifications** - Sale alerts and weekly digests
- [ ] **Install Prompt** - BeforeInstallPrompt API integration
- [ ] **Geolocation Enhancement** - Reverse geocoding for postal codes
- [ ] **Camera Optimization** - Compression and focus adjustments

---

## 🔲 Phase 6: Production Deployment

**Objective**: Scale to production infrastructure

### Planned Features
- [ ] **PostgreSQL + PostGIS Migration** - Move from SQLite for spatial queries
- [ ] **Production Infrastructure** - Vercel + Supabase/Neon + Cloudflare R2
- [ ] **Security Hardening** - Rate limiting and input validation (Zod)
- [ ] **Monitoring** - Sentry and Vercel Analytics

---

## Timeline Summary

| Phase | Description | Status |
|-------|-------------|--------|
| 0 | Foundation (DB, schema) | ✅ Complete |
| 1 | Implementation (UI, API) | ✅ Complete |
| 2 | Authentication & User Profiles | ⚠️ ~90% Complete |
| 3 | Advanced Price Matching | ⚠️ Partial |
| 4 | Data Expansion (Missing Essentials: Bob's Red Mill, Vital Farms) | ⚠️ Partial |
| **Bridge** | **Strategic Completion** | 🔲 **NEXT** |
| 5 | PWA Polish & Mobile | 🔲 Planned |
| 6 | Production Deployment | 🔲 Planned |

---

*Document Version: 2.1 (Merged Next Steps)*
*Last Updated: 2026-04-25*

