# Cartly — Development Status & Missing Items

**Date:** 2026-04-26  
**Repo:** `C:\Users\jayde\Desktop\Coding Projects\Cartly2`  
**Branch:** `main`  
**Last Commit:** `5ad7d72` — feat: implement scanner page and state management

---

## ✅ Recently Completed

| Item | Status | Notes |
|------|--------|-------|
| **Identical Pricing Bug** | ✅ Fixed | `functionality_critique.md` deleted. DB now has real cross-store price variation (e.g., plain bagels $1.99–$2.99, flour tortillas $2.99–$4.49). |
| **Scan Pipeline Matching** | ✅ Fixed | 6/6 test items now match after category-scoped matching + `grocery_essentials.json` seed. |
| **Middleware Auth** | ✅ Verified | `src/middleware.ts` → `decrypt()` → `jose.jwtVerify()` with HS256. Properly validates session cookies. |
| **JWT Secret** | ✅ Present | `.env.example` includes `JWT_SECRET`. Runtime validation throws if missing. |
| **Schema Alignment** | ✅ Verified | `src/db/seed.ts` only writes to existing columns. No more `chainBrand`, `address`, `isOnSale` ghosts. |
| **Vitest Infrastructure** | ✅ Installed | `npm run test` / `npm run test:watch` configured in `package.json`. |
| **localStorage Overflow** | ✅ Fixed | `partialize` strips large fields; `writeFailHandler` falls back to memory-only. |
| **Material Symbols Migration** | ✅ Complete | All Lucide icons removed from `src/`. Google Fonts link in `layout.tsx`. |
| **Grocery Essentials Seed** | ✅ Added | `scripts/seed-grocery.ts` seeds 79 core items with stable base prices. |
| **Resolve Match UI** | ✅ Added | `ResolveMatchModal` + `MatchedItemRow` + `UnmatchedItemCard` for manual match resolution. |

---

## 🔴 High Priority — Still Missing

### 1. E2E & Integration Tests
**File:** `unit_test_required.md` defines 5 suites. Only 2 exist.

| Missing Test | Target File | Why It Matters |
|-------------|-------------|----------------|
| Full Scan-to-Match Pipeline | `__tests__/e2e/scan-pipeline.test.ts` | Validates the entire user journey: image → Gemini → match → price → savings |
| Savings Calculation | `__tests__/unit/savings-calculation.test.ts` | Core value proposition — must prove $ savings are accurate |
| API Route Integration | `__tests__/integration/api-routes.test.ts` | Catches regressions in `/api/scan/analyze-image`, `/api/pricing`, `/api/products` |
| Gemini Integration | `__tests__/unit/gemini.test.ts` | Tests actual API calls with mocked responses, retry logic, confidence scoring |

**Current coverage:** `clientMatching.test.ts` (137 lines), `geminiParsing.test.ts` (113 lines).

### 2. Duplicate Zustand Stores
**Files:** `src/lib/store/useStore.ts` (v1, legacy) + `src/store/useStore.ts` (v2, primary)

- v1 is only consumed by `PostalCodeInput`
- v2 is consumed by all major components
- **Risk:** State divergence, double persistence, confusion for new devs
- **Fix:** Migrate `PostalCodeInput` to v2, delete v1, verify no regressions

### 3. Flyer Proof Image Pipeline
**Schema:** `pricing.flyerProofUrl` exists and is wired to `FlyerProofModal` UI.
**Gap:** Scrapers do **not** capture flyer page screenshots.

- `scraper_base.py` extracts text deals from Backflipp API only
- No screenshot / image URL extraction from flyer pages
- **Impact:** "View Flyer" button exists but shows no actual flyer images for scraped items
- **Fix needed in:** `scraper_base.py` — add flyer page image URL extraction, or use Backflipp's image CDN URLs if available

---

## 🟡 Medium Priority

### 4. Concept Design Parity Checklist
**Files:** `concepts/list.html`, `concepts/scan.html`, `concepts/saving history.html`

We have HTML concept designs but no tracked parity checklist against the actual implemented UI. Create a simple checklist noting which design elements are implemented, modified, or pending.

### 5. Color Token Alignment
Several components still use hardcoded hex values instead of semantic Tailwind M3 classes (`bg-surface`, `text-primary`, `bg-primary-container`, etc.). A global audit would improve maintainability.

### 6. Store Metadata Completeness
Schema supports `logoUrl`, `flyerUrl`, `lat`, `lng`, `postalCode` for all stores. Need to verify all 7 stores have complete, non-null metadata. Currently some fields may be empty.

### 7. `next_steps_scan_success.md`
**File:** Referenced in `test-scan-results/manual-log.md` but never created.
This was intended to be a follow-up doc after the 6/6 scan success. Should either be created or the reference removed from `manual-log.md`.

---

## 🟢 Low Priority / Tracking

### 8. Desktop Layout Strategy
**Status:** Unanswered (Open Question 5)
- Stay mobile-first with `max-w-2xl`?
- Go fully responsive?
- Hybrid sidebar approach?

### 9. Phase 5 — PWA Polish
- Offline mode (Service Worker + IndexedDB)
- Push notifications (sale alerts)
- Install prompt (`beforeinstallprompt` API)
- Camera optimization (compression, focus)

### 10. Phase 6 — Production
- PostgreSQL + PostGIS migration
- Vercel / Supabase / R2 deployment
- Sentry monitoring
- Rate limiting (Zod validation already partially in place)

---

## 📊 Current Database Snapshot

| Metric | Value |
|--------|-------|
| Products | 1,073 |
| Pricing Records | 2,129 |
| Stores | 7 |
| Products with Cross-Store Price Variation | 5+ (verified: plain bagels, english muffins, flour tortillas, white bread, whole wheat bread) |

---

## 🗂️ Vault-to-Repo Sync Status

The following Obsidian vault notes should be considered canonical sources of truth. They are **not** in the repository and should be consulted during development:

| Vault Note | Purpose | In Repo? |
|-----------|---------|----------|
| `Cartly Knowledge Base.md` | Master project doc — architecture, file roles, user flows | ❌ No |
| `Cartly Open Questions.md` | Decision log with implementation status | ❌ No |
| `Cartly Scraper Pipeline.md` | Full scraper architecture & runbook | ❌ No |
| `Cartly ADR - Local-First Only.md` | Architecture decision record | ❌ No |

**Recommendation:** Keep the vault as the living knowledge base. Use this `DEVELOPMENT_STATUS.md` as the repo-side snapshot of gaps.

---

## 🏁 Recommended Next Actions

1. **Write missing tests** — Start with `savings-calculation.test.ts` (deterministic, no external APIs)
2. **Consolidate Zustand stores** — Migrate `PostalCodeInput` to v2, delete `src/lib/store/useStore.ts`
3. **Fix flyer proof pipeline** — Enhance `scraper_base.py` to capture flyer image URLs
4. **Close ROADMAP stale items** — Schema alignment, JWT_SECRET, and middleware hardening are done; update ROADMAP.md to reflect reality
5. **Answer desktop layout question** — Unblocks responsive design work

---

*This document is a repo-side snapshot. For full project context, see the Obsidian vault notes listed above.*
