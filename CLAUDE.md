# Cartly — Agent Navigation Guide

This file helps AI assistants understand and work with the Cartly codebase.

## Project Identity

- **Name:** Cartly
- **Purpose:** Grocery price comparison PWA for Canadian shoppers
- **Stack:** Next.js 15 + TypeScript + SQLite (Drizzle ORM) + Tailwind CSS v4 + Zustand + Google Gemini
- **Architecture:** Local-first — no separate backend. All API routes run inside Next.js.
- **Design:** Material Design 3 inspired, mobile-first PWA

## Directory Map

```
├── src/
│   ├── app/              # Next.js App Router pages + API routes
│   │   ├── api/         # REST API endpoints
│   │   ├── scan/        # Camera capture page
│   │   ├── list/        # Shopping list page
│   │   └── dev/db/      # DB inspector (dev only)
│   ├── components/       # React components (all use Material Symbols icons)
│   ├── db/              # Drizzle schema, seed scripts, types
│   ├── lib/             # Utilities, services, matching logic
│   │   ├── services/    # product-matching.ts, price-comparison.ts
│   │   ├── store/       # ⚠️ LEGACY Zustand store (v1)
│   │   └── auth.ts      # JWT via jose (HS256)
│   ├── store/           # ✅ PRIMARY Zustand store (v2)
│   └── middleware.ts    # JWT session validation
├── scraper/             # Python scrapers (Flipp API)
├── tests/               # Vitest test suite
├── docs/                # User-facing docs (GETTING_STARTED, API, SCRAPERS)
├── public/              # Static assets, PWA manifest, product JSON
└── concepts/            # HTML UI mockups (reference only)
```

## Critical Context

### Local-First Decision
We are NOT building a separate backend. SQLite + Next.js API routes only. No PostgreSQL, no Express/FastAPI, no cloud deployment until the core UX is solid. See [ARCHITECTURE.md](ARCHITECTURE.md) for the full ADR.

### Two Zustand Stores Exist
- **Primary:** `src/store/useStore.ts` (key: `cartly-storage-v2`) — used by all major components
- **Legacy:** `src/lib/store/useStore.ts` (key: `cartly-storage`) — only used by `PostalCodeInput`
- **Task:** Migrate `PostalCodeInput` to v2, then delete v1.

### API Keys
- `NEXT_PUBLIC_GEMINI_API_KEY` is required for image analysis
- `JWT_SECRET` is required for auth
- Both are read from `.env.local` (gitignored, never committed)

### Icon System
- We use **Material Symbols Outlined** (Google Font), NOT Lucide React
- Icons are referenced as string names (e.g., `menu_book`, `photo_camera`)
- Lucide has been fully removed from `src/`

### Database
- SQLite file is `local.db` (gitignored, generated locally)
- Schema in `src/db/schema.ts`
- Seed with `npx tsx scripts/seed.ts` and `npx tsx scripts/seed-grocery.ts`

## Common Tasks

### Adding a Component
1. Create file in `src/components/`
2. Use Tailwind with M3 semantic tokens (`bg-surface`, `text-primary`)
3. Use Material Symbols string names for icons
4. Import types from `src/lib/types.ts`

### Adding an API Route
1. Create `src/app/api/{route}/route.ts`
2. Export async functions for HTTP methods (`GET`, `POST`, etc.)
3. Use `src/lib/auth.ts` `getSession()` if auth is required

### Running Tests
```bash
npm run test        # Run all tests
npm run test:watch  # Watch mode
```

### Debugging
- DB inspector: visit `/dev/db` in running app
- Quick price query: `npx tsx scripts/query-red-onions.ts "bananas"`
- Check DB state: `npx tsx scripts/check-db.ts`

## Tech Stack Details

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Next.js 15 App Router | Breaking changes from Next.js 14 — read `node_modules/next/dist/docs/` if unsure |
| DB | SQLite + Drizzle ORM | `better-sqlite3` driver |
| Auth | JWT (jose library) | HS256, 2h expiry, session cookie |
| AI | Gemini Flash Lite | `temperature: 0.1`, JSON output mode |
| Matching | fuzzball + Gemini fallback | UPC exact → fuzzy ≥70 → Gemini ≥50 |
| Testing | Vitest | Tests in `tests/` directory |

## Gotchas

1. **Next.js 15 differences** — This is NOT standard Next.js. Check `node_modules/next/dist/docs/` for actual APIs.
2. **`.env.example` is tracked** — `.env.local` is gitignored. The example file shows required vars.
3. **Camera requires HTTPS or localhost** — getUserMedia needs secure context.
4. **localStorage quota** — Old data had base64 images. Store now strips large fields automatically.
5. **Scrapers need Python venv** — `curl_cffi` must be installed in the venv, not globally.
6. **No backend** — Don't plan Express/FastAPI routes. Everything is Next.js API routes.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — System design and decisions
- [ROADMAP.md](ROADMAP.md) — Production roadmap
- [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) — Setup and run
- [docs/API.md](docs/API.md) — Endpoint reference
- [docs/SCRAPERS.md](docs/SCRAPERS.md) — Scraper guide
