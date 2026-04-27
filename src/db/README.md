# Database (`src/db/`)

SQLite database schema and seeding logic using Drizzle ORM.

## Schema

Defined in `schema.ts`:

| Table | Purpose |
|-------|---------|
| `users` | Implicit device-based users |
| `stores` | Retailers (Walmart, No Frills, Loblaws, etc.) |
| `products` | Normalized products with UPC, brand, category, standardUnit |
| `pricing` | Store-specific prices with flyer proof URLs |
| `scan_history` | Record of each scan session |
| `scan_items` | Individual items within a scan |

## Seeding

```bash
# Push schema
npx drizzle-kit push

# Seed flyer data
npx tsx scripts/seed.ts

# Seed grocery essentials (stable base prices)
npx tsx scripts/seed-grocery.ts
```

## Files

| File | Purpose |
|------|---------|
| `schema.ts` | Drizzle table definitions |
| `types.ts` | TypeScript types for seed data |
| `seed.ts` | Seed script for flyer data from `scraper/data/unified_prices_normalized.json` |
| `index.ts` | Database connection export |

## Migrations

Migrations live in `drizzle/migrations/`. Run them with:

```bash
npx drizzle-kit push
```

Or use the helper script:

```bash
npx tsx scripts/apply-migrations.ts
```
