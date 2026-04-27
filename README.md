# Cartly 🛒

> Grocery price comparison for Canadian shoppers. Scan your cart, compare prices across stores, and save money.

**This project is being open-sourced.** It was built as a local-first PWA and is now looking for maintainers. If you're interested in taking it forward — whether as a solo project, a startup, or a community effort — everything you need is below.

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003b57)](https://sqlite.org/)
[![Gemini](https://img.shields.io/badge/Gemini-Flash_Lite-4285f4)](https://ai.google.dev/)

## What It Does

- **📸 Scan your cart** — Take a photo and Cartly identifies every item using Gemini vision
- **💰 Compare prices** — See prices across Walmart, No Frills, Loblaws, and more
- **📊 Calculate savings** — Know exactly how much you could save by shopping smarter
- **📱 Works offline** — Install as a PWA on your phone

## Quick Start

```bash
git clone <repo-url>
cd cartly
npm install
cp .env.example .env.local
# Add your Gemini API key to .env.local
npx drizzle-kit push
npx tsx scripts/seed.ts
npx tsx scripts/seed-grocery.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

Cartly is **local-first** — it runs entirely on your machine with Next.js API routes and SQLite. No separate backend server is required. See [ARCHITECTURE.md](ARCHITECTURE.md) for the full design.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for the path to production and 500+ users.

## Docs

| Document | Purpose |
|----------|---------|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design and decisions |
| [ROADMAP.md](ROADMAP.md) | Production roadmap |
| [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) | Detailed setup guide |
| [docs/API.md](docs/API.md) | API endpoint reference |
| [docs/SCRAPERS.md](docs/SCRAPERS.md) | Price scraper documentation |

## License

MIT — see [LICENSE](LICENSE) for details.
