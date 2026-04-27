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
  /** Generic name / category descriptor for the matched product */
  genericName?: string | null;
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
  const body = await request.json().catch(() => null);
  const { image, homeStoreId }: { image: string; homeStoreId?: string } = body || {};

  if (!image) {
    return NextResponse.json(
      { error: 'Image data is required' },
      { status: 400 }
    );
  }

  console.log('[scan/analyze-image] Starting E2E pipeline...');

  // Step 1: Extract items from image via Gemini
  console.log('[scan/analyze-image] Step 1: Gemini OCR extraction...');
  let cartAnalysis;
  try {
    cartAnalysis = await analyzeCartImage(image);
  } catch (geminiError) {
    console.error('[scan/analyze-image] Gemini extraction failed:', geminiError);
    const message = geminiError instanceof Error ? geminiError.message : 'Unknown error';
    const isUnavailable = message.includes('unavailable');
    return NextResponse.json(
      { error: isUnavailable ? 'Vision service temporarily unavailable' : 'Image extraction failed', details: message },
      { status: isUnavailable ? 503 : 502 }
    );
  }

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
    
    let match: ProductMatch;
    try {
      match = await matchProduct({ rawText, category: item.category, size: item.size });
    } catch (matchError) {
      console.error(`[scan/analyze-image] Matching failed for "${rawText}":`, matchError);
      match = { matched: false, confidence: 0, strategy: 'none', productName: rawText };
    }

    const matchedItem: ExtractedItemWithMatch = {
      ocrText: item.name,
      brand: item.brand,
      size: item.size,
      category: item.category,
      match,
      genericName: match.genericName,
    };

    // Step 3: Get prices for matched products
    if (match.matched && match.productId) {
      console.log(`[scan/analyze-image] Matched: ${rawText} → ${match.productName} (confidence: ${match.confidence}%, strategy: ${match.strategy})`);

      try {
        const priceComparison = await getProductPrices(match.productId);
        matchedItem.priceComparison = priceComparison;

        // Step 4: Calculate savings if home store is known
        if (homeStoreId && priceComparison) {
          try {
            const savingsResult = calculateBatchSavings([priceComparison], homeStoreId);
            matchedItem.savings = savingsResult.items.length > 0 ? savingsResult.items[0] : null;
          } catch (savingsError) {
            console.error(`[scan/analyze-image] Savings calculation failed for "${match.productName}":`, savingsError);
          }
        }
      } catch (pricingError) {
        console.error(`[scan/analyze-image] Pricing lookup failed for "${match.productName}":`, pricingError);
      }
    } else {
      console.log(`[scan/analyze-image] No match: ${rawText} (strategy: ${match.strategy})`);
    }

    matchedItems.push(matchedItem);
  }

  // Step 5: Build aggregate cart summary
  const matchedResults = matchedItems.filter((i) => i.match.matched && i.priceComparison);
  let cartSummary: AnalyzeImageResult['cartSummary'] | undefined;
  
  if (matchedResults.length > 0 && homeStoreId) {
    try {
      cartSummary = calculateBatchSavings(
        matchedResults.map((i) => i.priceComparison!).filter(Boolean) as ProductPriceComparison[],
        homeStoreId
      );
    } catch (cartSummaryError) {
      console.error('[scan/analyze-image] Cart summary calculation failed:', cartSummaryError);
    }
  }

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
}
