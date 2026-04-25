/**
 * Scan Image Analysis - End-to-End Pipeline
 *
 * Receives a base64-encoded image of a grocery cart/receipt,
 * extracts items via Gemini OCR, matches each to the product database,
 * retrieves store prices, and calculates savings.
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeCartImage } from '@/lib/gemini';
import { matchProduct, getProductPrices, calculateBatchSavings } from '@/lib/services';
import type { ProductMatch } from '@/lib/services/product-matching';
import type { ProductPriceComparison, SavingsResult } from '@/lib/services/price-comparison';

// ─── Types ───────────────────────────────────────────────────────────────────

interface ExtractedItemWithMatch {
  /** Original item description from Gemini OCR */
  ocrText: string;
  brand?: string;
  size?: string;
  category?: string;
  /** Match result from product database */
  match: ProductMatch;
  /** Price comparison data (only present if matched) */
  priceComparison?: ProductPriceComparison | null;
  /** Savings analysis (only present if matched and home store known) */
  savings?: SavingsResult | null;
}

interface AnalyzeImageResult {
  /** Items detected, matched, and priced */
  items: ExtractedItemWithMatch[];
  summary: {
    totalDetected: number;
    matchedCount: number;
    unmatchedCount: number;
    averageMatchConfidence: number;
  };
  /** Aggregate savings across the whole cart */
  cartSummary?: {
    totalHomeStoreCost: number;
    totalBestCost: number;
    totalSavings: number;
    totalSavingsPercentage: number;
    topSavingsItems: SavingsResult[];
  };
  /** Warnings from image analysis */
  warnings?: string[];
}

// ─── Endpoint ────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image, homeStoreId }: { image: string; homeStoreId?: string } = body;

    if (!image) {
      return NextResponse.json(
        { error: 'Image data is required' },
        { status: 400 }
      );
    }

    console.log('[scan/analyze-image] Starting E2E pipeline...');

    // Step 1: Extract items from image via Gemini
    console.log('[scan/analyze-image] Step 1: Gemini OCR extraction...');
    const cartAnalysis = await analyzeCartImage(image);

    if (cartAnalysis.items.length === 0) {
      return NextResponse.json({
        error: 'No items detected in image',
        warnings: cartAnalysis.warnings,
      }, { status: 400 });
    }

    console.log(`[scan/analyze-image] Extracted ${cartAnalysis.items.length} items`);

    // Step 2: Match each item to product database
    console.log('[scan/analyze-image] Step 2: Product matching...');
    const matchedItems: ExtractedItemWithMatch[] = [];

    for (const item of cartAnalysis.items) {
      const rawText = item.brand ? `${item.brand} ${item.name}` : item.name;
      const match = await matchProduct({ rawText });

      const matchedItem: ExtractedItemWithMatch = {
        ocrText: item.name,
        brand: item.brand,
        size: item.size,
        category: item.category,
        match,
      };

      // Step 3: Get prices for matched products
      if (match.matched && match.productId) {
        console.log(`[scan/analyze-image] Matched: ${rawText} → ${match.productName} (confidence: ${match.confidence}%, strategy: ${match.strategy})`);

        const priceComparison = await getProductPrices(match.productId);
        matchedItem.priceComparison = priceComparison;

        // Step 4: Calculate savings if home store is known
        if (homeStoreId && priceComparison) {
          const savingsResult = calculateBatchSavings([priceComparison], homeStoreId);
          matchedItem.savings = savingsResult.items.length > 0 ? savingsResult.items[0] : null;
        }
      } else {
        console.log(`[scan/analyze-image] No match: ${rawText} (strategy: ${match.strategy})`);
      }

      matchedItems.push(matchedItem);
    }

    // Step 5: Build aggregate cart summary
    const matchedResults = matchedItems.filter((i) => i.match.matched && i.priceComparison);
    const cartSummary = matchedResults.length > 0 && homeStoreId
      ? calculateBatchSavings(
          matchedResults.map((i) => i.priceComparison!).filter(Boolean) as ProductPriceComparison[],
          homeStoreId
        )
      : undefined;

    // Build response
    const result: AnalyzeImageResult = {
      items: matchedItems,
      summary: {
        totalDetected: cartAnalysis.items.length,
        matchedCount: matchedResults.length,
        unmatchedCount: cartAnalysis.items.length - matchedResults.length,
        averageMatchConfidence:
          matchedResults.length > 0
            ? matchedResults.reduce((sum, i) => sum + i.match.confidence, 0) / matchedResults.length
            : 0,
      },
      cartSummary,
      warnings: cartAnalysis.warnings,
    };

    console.log(`[scan/analyze-image] Pipeline complete: ${result.summary.matchedCount}/${result.summary.totalDetected} matched`);

    return NextResponse.json(result);
  } catch (error) {
    console.error('[scan/analyze-image] Pipeline error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Internal server error', details: message },
      { status: 500 }
    );
  }
}
