# Cartly — A Founder's Note for the Next Maintainer

**What it is.** Cartly is a local-first, mobile PWA for Canadian grocery shoppers. You snap a photo of your receipt (or your shopping cart), and it tells you if you could have paid less somewhere else. No accounts, no cloud backend, no data leaving your phone unless you want it to.

**The flow.** Open the app → tap the camera → photograph your receipt → Gemini Flash Lite extracts the items → fuzzball + UPC matching resolves them against a local product database → you see a ranked list of what you bought, where it was cheapest, and how much you could have saved. You can also build a shopping list ahead of time and see projected prices across stores.

**Why it exists.** Canadian grocery prices vary wildly by store and by week. The Flipp app shows flyers, but it doesn't tell you *after the fact* whether you overpaid. Cartly closes that loop. It's designed for the person standing in their kitchen, receipt in hand, wondering *"Did I just get ripped off?"*

**The architecture.** Next.js 15 (App Router) + TypeScript + SQLite via Drizzle ORM + Tailwind CSS v4 + Zustand. Everything runs in one process. The "backend" is just API routes inside Next.js. Python scrapers hit the Flipp API to pull weekly flyer data into JSON, and TypeScript seed scripts hydrate the SQLite database. It's deliberately simple — no Express, no PostgreSQL, no Docker, no cloud bill.

**What's working.** The full pipeline is live: camera capture → Gemini OCR → product matching → price comparison → shopping list. The test suite is solid (138 tests, all green). The scrapers pull real data for Walmart, No Frills, and Loblaws locations in Toronto. The database currently holds ~700 flyer items plus 79 curated grocery essentials across 7 stores.

**What's raw.** The migration history was broken (now fixed with a canonical reset script). The seed scripts had schema drift issues (now resolved). The PWA icons and manifest are in place, but the offline experience could be hardened. The scrapers are Toronto-centric; expanding to other postal codes is straightforward but untested. There's no user onboarding — the auth flow auto-creates a device ID and drops a JWT cookie.

**For the next person.** This is a passion project that got far enough to be genuinely useful. If you're a frontend-leaning full-stack dev who cares about consumer rights, local-first software, or just wants a well-scoped Next.js reference project, Cartly is a great codebase to inherit. The hard parts (OCR, matching, scraping) are solved; the fun parts (better UX, more stores, price alerts, receipt history) are waiting.

The repo is clean, sanitized, and ready to push. Good luck.
