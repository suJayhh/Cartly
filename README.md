# Cartly (PriceMatchr) - Grocery Price Comparison PWA
[[ROADMAP]] | [[PROJECT_SNAPSHOT]] | [[PROJECT_COMPLETION_SUMMARY]] | [[change]] | [[Cartly Specs]]

## Project Overview
Cartly (also known as PriceMatchr) is a progressive web application that allows users to compare grocery prices across different Canadian retailers (Walmart, Loblaws, No Frills) based on their location. The app features a camera scanning function to quickly identify and compare items in shopping carts against local pricing.

## Features
- Camera-based grocery cart scanning
- Real-time price comparison across major Canadian retailers
- Location-based pricing with automatic postal code detection
- Comprehensive product database with ~860 UPC-coded items
- Pricing data from major Canadian grocery chains
- Mobile-first progressive web app (PWA) experience

## Tech Stack
- Next.js 15 (App Router)
- TypeScript
- Drizzle ORM with SQLite
- Tailwind CSS v4
- Zustand for state management
- Google Generative AI ("Gemini-Flash-Lite-Latest") for image analysis
- Python scrapers for data collection

## Architecture
- Frontend: Next.js PWA with camera access via getUserMedia API
- Backend: Next.js API Routes with server-side Gemini integration
- Database: SQLite with Drizzle ORM
- State Management: Zustand
- Styling: Tailwind CSS v4

## Setup Instructions

1. Ensure you have Node.js installed
2. Install dependencies: `npm install`
3. Set up environment variables:
   - `NEXT_PUBLIC_GEMINI_API_KEY` for Google Generative AI access
   - `NEXT_PUBLIC_GEMINI_MODEL_NAME` (default: gemini-2.0-flash)
4. Run the development server: `npm run dev`
5. Access the app at http://localhost:3000

## Development Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Project Status
✅ Phase 1: Data Pipeline & Scrapers - COMPLETED  
✅ Phase 2: Database Integration - COMPLETED  
✅ Phase 3: API Development - COMPLETED  
✅ Phase 4: UI Implementation - COMPLETED  
✅ Phase 5: Integration & Testing - COMPLETED  

The project is complete with ~860 products and ~840 pricing records successfully integrated into the system. All core components (scrapers, data pipeline, UPC generation, store categorization, data import, API, UI) are implemented and functional.

## Directory Structure
- `/app` - Next.js App Router pages
- `/components` - React components
- `/lib` - Utility functions and state stores
- `/db` - Database schema and configurations
- `/scripts` - Data scraping and processing scripts
- `/public` - Static assets

## Environment Variables
- `NEXT_PUBLIC_GEMINI_API_KEY` - Google Gemini API key
- `NEXT_PUBLIC_GEMINI_MODEL_NAME` - Name of the Gemini model to use (default: gemini-2.0-flash)