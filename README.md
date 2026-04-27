# Cartly 🛒

Cartly is an open-source Next.js 15 PWA built in TypeScript that helps Canadians save money by scanning grocery receipts and comparing prices across local stores in real time. It combines on-device AI, a local SQLite database, and a full-stack local-first architecture to deliver instant price transparency without any cloud backend or subscription.

**What is a PWA?** A Progressive Web App is a website that behaves like a native mobile app. You can install it to your phone's home screen, use it offline, and access your camera and device features — all from a single web codebase. No App Store, no separate native teams, no approval process.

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

## Looking for Maintainers

This project was built as a passion project and is now open-sourced. If you're interested in taking it forward — whether as a solo project, a startup, or a community effort — the hard parts (OCR, matching, scraping) are solved, and the fun parts (better UX, more stores, price alerts, receipt history) are waiting. See [Founders_note.md](Founders_note.md) for the full handoff note.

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
