# Cartly Architecture

## Overview

Cartly is a **local-first** grocery price comparison PWA. It runs entirely on your machine using Next.js API routes and SQLite — no separate backend server required.

## Principles

1. **Local-first** — Data lives on-device (SQLite, localStorage). Cloud is optional.
2. **Privacy-first** — No passwords. Device-based implicit auth only.
3. **Mobile-first** — Designed as a PWA you install on your phone.
4. **Material Design 3** — Custom M3 palette in Tailwind CSS with `Plus Jakarta Sans` and `Inter`.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Database | SQLite via Drizzle ORM (`better-sqlite3`) |
| State | Zustand + `persist` middleware (localStorage) |
| AI Vision | Google Gemini (`gemini-flash-lite-latest`) |
| Styling | Tailwind CSS v4 |
| Icons | Material Symbols Outlined (Google Font) |
| PWA | Service Worker + Manifest |
| Testing | Vitest |

## Data Model

```
users          → device-based implicit auth
stores         → retailers (Walmart, No Frills, Loblaws, etc.)
products       → normalized items with UPC, brand, category, standardUnit
pricing        → store-specific prices with flyer proof URLs
scan_history   → record of each scan session
scan_items     → individual items within a scan
```

## User Flow

1. **Home (`/`)** — Store selector, savings dashboard preview, history
2. **Scan (`/scan`)** — Camera or upload → `POST /api/scan/analyze-image` → matched items go to list
3. **List (`/list`)** — Shopping list with prices, savings, manual add/edit

## Key Directories

| Directory | Purpose |
|-----------|---------|
| `src/app/` | Next.js pages and API routes |
| `src/components/` | React components (all use Material Symbols icons) |
| `src/lib/` | Business logic: matching, pricing, Gemini integration |
| `src/db/` | Drizzle schema, seed scripts, types |
| `src/store/` | Zustand state management |
| `scraper/` | Python scrapers for Canadian flyer data (Flipp API) |
| `tests/` | Vitest test suite |

## API Surface

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/scan/analyze-image` | POST | Main pipeline: Gemini → match → price → savings |
| `/api/pricing` | GET | Product prices |
| `/api/products` | GET | Product catalog + search |
| `/api/stores` | GET | Nearby stores |
| `/api/auth/device-login` | POST | Implicit device auth |

See [docs/API.md](docs/API.md) for the full reference.

## ADR: Local-First Scope

**Decision:** We will NOT plan for a frontend/backend split until the product fully works locally.

**What this means:**
- SQLite stays (no PostgreSQL migration yet)
- Zustand + localStorage stays (no Redis yet)
- Next.js API routes stay (no separate backend server yet)

**When to revisit:**
- Core UX loop works reliably with real grocery items
- Need multi-user support or real deployment

**Migration path when revisit conditions are met:**
SQLite → PostgreSQL + PostGIS | localStorage → Redis + IndexedDB | Next.js API routes → separate backend service

## State Management Note

⚠️ **Two Zustand stores exist:**
- **Primary:** `src/store/useStore.ts` (v2, key: `cartly-storage-v2`)
- **Legacy:** `src/lib/store/useStore.ts` (v1, key: `cartly-storage`, only used by `PostalCodeInput`)

Planned: migrate `PostalCodeInput` to v2, delete v1.
