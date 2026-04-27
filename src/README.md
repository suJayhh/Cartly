# Source Code (`src/`)

This directory contains the entire Cartly application.

## Structure

```
src/
├── app/           # Next.js App Router pages and API routes
├── components/    # React components
├── db/            # Drizzle ORM schema, seed scripts, types
├── hooks/         # Custom React hooks
├── lib/           # Utilities, services, and types
├── store/         # Zustand state stores
└── middleware.ts  # Next.js middleware (auth)
```

## Quick Reference

| Directory | Purpose | Key Files |
|-----------|---------|-----------|
| `app/` | Pages and API routes | `page.tsx`, `scan/page.tsx`, `list/page.tsx`, `api/` |
| `components/` | UI components | `CameraCapture.tsx`, `EditableShoppingListRow.tsx`, `StoreSelector.tsx` |
| `db/` | Database | `schema.ts`, `seed.ts`, `types.ts` |
| `lib/` | Business logic | `gemini.ts`, `services/product-matching.ts`, `services/price-comparison.ts` |
| `store/` | State management | `useStore.ts` (primary), `useAuthStore.ts` |

## Notes

- **Two Zustand stores exist:** `src/store/useStore.ts` (v2, primary) and `src/lib/store/useStore.ts` (v1, legacy, only used by `PostalCodeInput`). Consolidation is planned.
- All API routes are in `app/api/` using Next.js App Router conventions.
- The middleware at `middleware.ts` protects API routes with JWT validation.
