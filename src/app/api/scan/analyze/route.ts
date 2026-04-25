/**
 * Scan Analyze Route — Enhanced with Product Matching + Price Comparison Services
 * 
 * POST /api/scan/analyze
 * 
 * Accepts:
 * - productId + currentStoreId: Direct product lookup
 * - rawText + upc?: OCR-based matching
 * 
 * Returns full price comparison with savings calculation.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getProductPrices, calculateSavings, matchProduct, type ProductPriceComparison } from '@/lib/services';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, currentStoreId, rawText, upc, detectedPrice } = body;

    // ─── Case 1: Direct product lookup ─────────────────────────────────
    if (productId && currentStoreId) {
      const comparison = await getProductPrices(productId);

      if (!comparison) {
        return NextResponse.json(
          { error: 'Product not found' },
          { status: 404 }
        );
      }

      const savings = calculateSavings(comparison, currentStoreId);

      return NextResponse.json({
        product: {
          id: comparison.productId,
          name: comparison.productName,
          brand: comparison.brand,
          standardUnit: comparison.standardUnit,
        },
        prices: comparison.prices,
        bestPrice: comparison.bestPrice,
        bestPriceStore: comparison.bestPriceStore,
        averagePrice: comparison.averagePrice,
        priceRange: comparison.priceRange,
        flyerDealsCount: comparison.flyerDealsCount,
        savings: savings
          ? {
              homeStorePrice: savings.homeStorePrice,
              bestPrice: savings.bestPrice,
              bestPriceStore: savings.bestPriceStore,
              amount: savings.savings,
              percentage: savings.savingsPercentage,
              isFlyerDeal: savings.isFlyerDeal,
            }
          : null,
      });
    }

    // ─── Case 2: OCR-based matching ────────────────────────────────────
    if (rawText) {
      const matchResult = await matchProduct({
        rawText,
        upc,
        detectedPrice,
      });

      if (!matchResult.matched || !matchResult.productId) {
        return NextResponse.json({
          matched: false,
          rawText,
          confidence: matchResult.confidence,
          strategy: matchResult.strategy,
          message: 'Could not match to a product in our database',
        });
      }

      // Get price comparison for the matched product
      const comparison = await getProductPrices(String(matchResult.productId));

      const savings = currentStoreId && comparison
        ? calculateSavings(comparison, currentStoreId)
        : null;

      return NextResponse.json({
        matched: true,
        match: {
          productId: matchResult.productId,
          productName: matchResult.productName,
          brand: matchResult.brand,
          confidence: matchResult.confidence,
          strategy: matchResult.strategy,
          standardUnit: matchResult.standardUnit,
        },
        prices: comparison?.prices || [],
        bestPrice: comparison?.bestPrice || null,
        bestPriceStore: comparison?.bestPriceStore || null,
        averagePrice: comparison?.averagePrice || null,
        priceRange: comparison?.priceRange || null,
        flyerDealsCount: comparison?.flyerDealsCount || 0,
        savings: savings
          ? {
              homeStorePrice: savings.homeStorePrice,
              bestPrice: savings.bestPrice,
              bestPriceStore: savings.bestPriceStore,
              amount: savings.savings,
              percentage: savings.savingsPercentage,
              isFlyerDeal: savings.isFlyerDeal,
            }
          : null,
      });
    }

    return NextResponse.json(
      { error: 'Provide either (productId + currentStoreId) or rawText' },
      { status: 400 }
    );
  } catch (error) {
    console.error('[scan/analyze] Error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal server error', details: message },
      { status: 500 }
    );
  }
}
