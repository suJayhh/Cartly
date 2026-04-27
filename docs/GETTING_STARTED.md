# Getting Started

This guide will get Cartly running on your local machine in a few minutes.

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** 9+ or **pnpm**
- **Python** 3.11+ (only if running scrapers)
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/app/apikey)

## 1. Clone & Install

```bash
git clone <repo-url>
cd cartly
npm install
```

## 2. Environment Variables

```bash
# Copy the example file
cp .env.example .env.local

# Edit .env.local and add your Gemini API key
```

The required variables are:

| Variable | Description | Required? |
|----------|-------------|-----------|
| `NEXT_PUBLIC_GEMINI_API_KEY` | Google Gemini API key for image analysis | Yes |
| `NEXT_PUBLIC_GEMINI_MODEL_NAME` | Gemini model name (default: `gemini-flash-lite-latest`) | No |
| `JWT_SECRET` | Secret for device auth tokens. Generate with `openssl rand -base64 32` | Yes |

## 3. Database Setup

Cartly uses SQLite via Drizzle ORM. The database file is created automatically.

```bash
# Push the schema to the database
npx drizzle-kit push

# Seed with flyer data
npx tsx scripts/seed.ts

# Seed with grocery essentials (stable base prices)
npx tsx scripts/seed-grocery.ts
```

## 4. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 5. (Optional) Run Scrapers

To get the latest flyer prices:

```bash
cd scraper
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
.\venv\Scripts\python walmart_scraper.py
.\venv\Scripts\python no_frills_scraper.py
.\venv\Scripts\python loblaws_scraper.py
```

Then re-seed the database:

```bash
npx tsx scripts/seed.ts
```

## Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Dev server | `npm run dev` | Start Next.js dev server |
| Build | `npm run build` | Production build |
| Lint | `npm run lint` | Run ESLint |
| Test | `npm run test` | Run Vitest suite |
| Test watch | `npm run test:watch` | Run tests in watch mode |
| DB push | `npx drizzle-kit push` | Push schema to SQLite |
| Seed DB | `npx tsx scripts/seed.ts` | Seed flyer data |
| Seed essentials | `npx tsx scripts/seed-grocery.ts` | Seed grocery essentials |
| Query prices | `npx tsx scripts/query-red-onions.ts <item>` | Quick price lookup |

## Dev Tools

- **DB Inspector:** Visit `/dev/db` in the running app to inspect tables
- **API Health:** `GET /api/health`
