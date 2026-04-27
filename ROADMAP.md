# Cartly Roadmap

> From prototype to production: scaling to 500+ users.

---

## Current State

Cartly is a functional prototype with a complete scan-to-save loop:

- **1,073 products** in the database with real cross-store pricing
- **7 stores** configured (Walmart, No Frills, Loblaws variants)
- **Scan pipeline** working end-to-end: camera → Gemini OCR → product matching → price comparison
- **Local-first stack**: Next.js 15 + SQLite + Zustand

---

## Phase A: Hardening for 100 Users

**Goal:** Make the app reliable enough for real daily use.

| Priority | Task | Why |
|----------|------|-----|
| 1 | Migrate SQLite → PostgreSQL + PostGIS | SQLite won't handle concurrent writes from multiple users |
| 2 | Add rate limiting + input validation (Zod) | Protect API routes from abuse |
| 3 | Add error monitoring (Sentry) | Know when things break in production |
| 4 | Consolidate duplicate Zustand stores | `src/lib/store/useStore.ts` (v1) should be removed |
| 5 | Capture flyer proof images in scrapers | The "View Flyer" button exists but has no images |
| 6 | Add real user auth (optional OAuth) | Device-based auth works for MVP but not scale |

---

## Phase B: Scaling to 500+ Users

**Goal:** Cloud infrastructure, performance, and cost control.

| Priority | Task | Why |
|----------|------|-----|
| 1 | Deploy to Vercel + Supabase/Neon | Managed Postgres + serverless compute |
| 2 | Move images to Cloudflare R2 / S3 | Cart photos and flyer proofs can't live on disk |
| 3 | Add Redis caching | Store/pricing data is read-heavy; cache it |
| 4 | CDN for static assets | Faster PWA loads globally |
| 5 | Background job queue | Scrapers should run on a schedule, not manually |

---

## Phase C: Growth Features

**Goal:** Differentiate and retain users.

- Push notifications for price drops on favorited items
- Weekly digest of best deals in your area
- Share shopping lists with family
- Native iOS/Android wrappers (Capacitor or similar)
- Desktop layout (currently mobile-only)

---

## Known Limitations

These are acceptable for a prototype but must be addressed before scaling:

1. **No flyer proof images** — Scrapers capture text deals only; the UI has a "View Flyer" button with no data
2. **Duplicate state stores** — Two Zustand stores exist; v1 is legacy
3. **Desktop experience** — The app is mobile-first with no responsive desktop layout
4. **Requires image-enabled LLM** — You need a Gemini API key with vision capabilities to run the scan feature
5. **Single postal code** — All scraper data is for Toronto M5V 2K7; expanding coverage requires work

---

*Last updated: 2026-04-26*
