# Agent Instructions

For the full project guide, see [CLAUDE.md](CLAUDE.md).

## Project

**Cartly** — Grocery price comparison PWA for Canadian shoppers. Scan your cart, compare prices, save money.

## Tech Stack

- Next.js 15 (App Router)
- TypeScript
- SQLite + Drizzle ORM
- Zustand + localStorage
- Tailwind CSS v4
- Google Gemini Flash Lite

## Critical Rules

1. **Local-first only** — No backend split. No PostgreSQL, no Express, no FastAPI until core UX is solid.
2. **Material Symbols icons** — Use string names (`menu_book`, `photo_camera`). Lucide is removed.
3. **Secrets in env only** — `process.env.NEXT_PUBLIC_GEMINI_API_KEY` and `process.env.JWT_SECRET`. Never hardcode.
4. **Two Zustand stores exist** — v2 (`src/store/useStore.ts`) is primary. v1 (`src/lib/store/useStore.ts`) is legacy.
5. **Next.js 15 breaking changes** — Check `node_modules/next/dist/docs/` if APIs differ from training data.

## Common Tasks

- **Add a component:** `src/components/` → Tailwind + Material Symbols
- **Add an API route:** `src/app/api/{route}/route.ts`
- **Run tests:** `npm run test`
- **Start dev:** `npm run dev`

## Debugging with Tests

When investigating bugs, **always run the test suite first** (`npm run test`). Tests are organized by user-flow step so a failing file tells you exactly which layer is broken. See `tests/README.md` § "AI CLI Debugging Guide" for the full failure-to-bug mapping.
