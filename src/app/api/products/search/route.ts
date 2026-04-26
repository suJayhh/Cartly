/**
 * Product Search API
 *
 * GET /api/products/search?q=...
 *
 * Returns top product matches from the database using fuzzy search.
 * Used by the scan result resolution UI to allow users to manually
 * search for and select the correct product for unmatched items.
 */

import { NextRequest, NextResponse } from 'next/server';
import { fuzzySearchProducts } from '@/lib/matching';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim();
  const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 50);

  if (!query || query.length === 0) {
    return NextResponse.json(
      { error: 'Search query parameter "q" is required' },
      { status: 400 }
    );
  }

  try {
    const results = await fuzzySearchProducts(query, limit);

    return NextResponse.json({
      query,
      products: results.map((r) => ({
        id: r.id,
        name: r.name,
        brand: r.brand || null,
        genericName: r.genericName || null,
        score: r.score,
      })),
      total: results.length,
    });
  } catch (error) {
    console.error('[products/search] Error:', error);
    return NextResponse.json(
      { error: 'Search failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
