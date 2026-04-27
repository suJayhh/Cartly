# App Router (`src/app/`)

Next.js 15 App Router pages and API routes.

## Pages

| Route | File | Purpose |
|-------|------|---------|
| `/` | `page.tsx` | Home dashboard with savings preview and store selector |
| `/scan` | `scan/page.tsx` | Camera capture and image analysis |
| `/list` | `list/page.tsx` | Shopping list with matched prices and savings |
| `/dev/db` | `dev/db/page.tsx` | Database inspector (dev only) |

## API Routes

| Route | File | Method | Purpose |
|-------|------|--------|---------|
| `/api/scan/analyze-image` | `api/scan/analyze-image/route.ts` | POST | Main scan pipeline |
| `/api/scan/resolve-match` | `api/scan/resolve-match/route.ts` | POST | Manual match resolution |
| `/api/pricing` | `api/pricing/route.ts` | GET | Product prices |
| `/api/pricing/compare` | `api/pricing/compare/route.ts` | GET | Batch comparison |
| `/api/products` | `api/products/route.ts` | GET | Product catalog |
| `/api/products/search` | `api/products/search/route.ts` | GET | Fuzzy search |
| `/api/stores` | `api/stores/route.ts` | GET | Nearby stores |
| `/api/auth/device-login` | `api/auth/device-login/route.ts` | POST | Device auth |
| `/api/user/profile` | `api/user/profile/route.ts` | GET/PATCH | User profile |
| `/api/health` | `api/health/route.ts` | GET | Health check |

## Global Files

- `layout.tsx` — Root layout with fonts, PWA metadata, providers
- `globals.css` — Tailwind CSS v4 global styles with M3 color tokens
- `favicon.ico` — App icon
