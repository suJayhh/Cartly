# Cartly Development Roadmap

> **Status**: Core Implementation Active | Last Updated: 2026-04-23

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

### Status Update (2026-04-23)
- [x] **Fuzzy Product Matching** - Real implementation using `fuzzball` (Levenshtein + Token Set Ratio)
- [x] **Multi-Store Pricing API** - `/api/pricing` returns cross-store comparisons
- [ ] **Multi-Store Scan logic** - `/api/scan` currently only saves history; lacks comparison logic
- [ ] **Savings Calculation** - Missing `savings_per_item` and `total_savings` logic
- [ ] **Flyer Proof Integration** - `flyer_proof_url` field not yet in schema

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

---

## 🛣️ Bridge to Phase 5: Strategic Completion Roadmap

**Objective**: Resolve technical debt and complete missing core logic before PWA Polish.

### Milestone A: Data Foundation & Schema Alignment
- [ ] **Step A1: Schema Expansion (`src/db/schema.ts`)**
  - Add missing `stores` fields: `chainBrand`, `address`, `latitude`, `longitude`.
  - Add missing `products` fields: `category`, `imageUrl`.
  - Add missing `pricing` fields: `flyer_proof_url`, `is_on_sale`, `valid_to`.
- [ ] **Step A2: Database Migration** - Generate and run Drizzle migration.
- [ ] **Step A3: Seed Consolidation** - Update master seed script to populate new fields and re-seed `local.db`.

### Milestone B: Core Price Matching Engine
- [ ] **Step B1: Savings Calculation Utility (`src/lib/pricing.ts`)** - Logic to find `lowest_away_price` vs `home_price`.
- [ ] **Step B2: Upgrade Pricing API** - Return `flyer_proof_url` and calculated savings via `?homeStoreId=`.

### Milestone C: The Scan-to-Match Pipeline
- [ ] **Step C1: Overhaul Scan API (`/api/scan/route.ts`)** - Shift from "save only" to "match and save" logic.
- [ ] **Step C2: Refine Gemini Parsing** - Ensure prompt returns clean items for `matching.ts`.

### Milestone D: UI/UX Integration
- [ ] **Step D1: Scan Results UI** - Replace mock random savings with real API data.
- [ ] **Step D2: Flyer Proof Integration** - Add "View Flyer" button/modal to `ProductCard`.
- [ ] **Step D3: Shopping List Sync** - Ensure list reflects "Home vs. Away" savings logic.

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
| 4 | Data Expansion | ⚠️ Partial |
| **Bridge** | **Strategic Completion** | 🔲 **NEXT** |
| 5 | PWA Polish & Mobile | 🔲 Planned |
| 6 | Production Deployment | 🔲 Planned |

---

*Document Version: 2.0 (Updated with Investigation Findings)*
*Last Updated: 2026-04-23*
