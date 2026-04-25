import { NextRequest, NextResponse } from 'next/server';
import { matchProduct, type ProductMatch } from '@/lib/services/product-matching';
import { 
  batchComparePrices, 
  calculateBatchSavings, 
  calculateSavings,
  type BatchComparisonResult, 
  type BatchSavingsResult 
} from '@/lib/services/price-comparison';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ShoppingListItem {
  /** Product name/description (e.g., "Tylenol Extra Strength 500mg") */
  name: string;
  /** UPC barcode if available */
  upc?: string;
  /** User's desired home store ID */
  homeStoreId?: string;
}

export interface BatchAnalysisRequest {
  items: ShoppingListItem[];
  /** Default home store ID for savings calculations */
  homeStoreId?: string;
  /** Only include current flyer deals */
  flyerDealsOnly?: boolean;
}

interface ShoppingListMatch {
  inputName: string;
  upc?: string;
  matched: boolean;
  productId?: string;
  productName?: string;
  confidence: number;
  strategy: string;
}

interface BatchAnalysisResult {
  matches: ShoppingListMatch[];
  comparisons: BatchComparisonResult | null;
  savings: BatchSavingsResult | null;
  stats: {
    totalItems: number;
    matchedItems: number;
    unmatchedItems: number;
    matchRate: number;
  };
}

// ─── POST: Analyze Shopping List ────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as Partial<BatchAnalysisRequest>;

    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: 'Request must include a non-empty "items" array' },
        { status: 400 }
      );
    }

    if (body.items.length > 50) {
      return NextResponse.json(
        { error: 'Maximum 50 items per shopping list' },
        { status: 400 }
      );
    }

    const homeStoreId = body.homeStoreId;

    // Step 1: Match all items to products
    const matchPromises = body.items.map(async (item) => {
      const match = await matchProduct({
        rawText: item.name,
        upc: item.upc,
      });

      const shoppingListMatch: ShoppingListMatch = {
        inputName: item.name,
        upc: item.upc,
        matched: match.matched,
        productId: match.productId,
        productName: match.productName,
        confidence: match.confidence,
        strategy: match.strategy,
      };

      return shoppingListMatch;
    });

    const matches = await Promise.all(matchPromises);

    // Step 2: Extract matched product IDs for price comparison
    const matchedProductIds = matches
      .filter((m) => m.matched && m.productId)
      .map((m) => m.productId!);

    // Step 3: Get batch price comparisons if we have matches
    let comparisons: BatchComparisonResult | null = null;
    let savings: BatchSavingsResult | null = null;

    if (matchedProductIds.length > 0) {
      comparisons = await batchComparePrices(matchedProductIds, homeStoreId);

      // Calculate savings if home store is specified
      if (homeStoreId && comparisons.comparisons.length > 0) {
        savings = calculateBatchSavings(comparisons.comparisons, homeStoreId);
      }
    }

    // Step 4: Build result
    const result: BatchAnalysisResult = {
      matches,
      comparisons,
      savings,
      stats: {
        totalItems: body.items.length,
        matchedItems: matches.filter((m) => m.matched).length,
        unmatchedItems: matches.filter((m) => !m.matched).length,
        matchRate: matches.filter((m) => m.matched).length / body.items.length,
      },
    };

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('/api/scan/shoplist-batch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// ─── GET: Get current flyer deals (convenience endpoint) ────────────────────

import { getFlyerDeals, normalizeUnitPrice } from '@/lib/services/price-comparison';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const storeId = searchParams.get('storeId') || undefined;
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const deals = await getFlyerDeals({
      storeId,
      limit: Math.min(limit, 100),
      offset,
    });

    return NextResponse.json({
      deals,
      total: deals.length,
      hasMore: deals.length >= limit,
    }, { status: 200 });
  } catch (error) {
    console.error('/api/scan/shoplist-batch GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
