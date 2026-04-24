/**
 * Batch Price Comparison API
 * 
 * POST /api/pricing/compare
 * 
 * Accepts a list of product IDs and an optional home store ID.
 * Returns per-product price comparisons plus aggregate savings.
 */

import { NextRequest, NextResponse } from 'next/server';
import { batchComparePrices, calculateBatchSavings } from '@/lib/services';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productIds, homeStoreId } = body as {
      productIds: string[];
      homeStoreId?: string;
    };

    if (!Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json(
        { error: 'productIds must be a non-empty array' },
        { status: 400 }
      );
    }

    if (productIds.length > 50) {
      return NextResponse.json(
        { error: 'Maximum 50 products per batch request' },
        { status: 400 }
      );
    }

    // Get batch comparison data
    const result = await batchComparePrices(productIds, homeStoreId);

    // If home store is specified, calculate detailed savings
    const savings = homeStoreId
      ? calculateBatchSavings(result.comparisons, homeStoreId)
      : null;

    return NextResponse.json({
      comparisons: result.comparisons.map((comp) => ({
        productId: comp.productId,
        productName: comp.productName,
        brand: comp.brand,
        standardUnit: comp.standardUnit,
        prices: comp.prices,
        bestPrice: comp.bestPrice,
        bestPriceStore: comp.bestPriceStore,
        averagePrice: comp.averagePrice,
        priceRange: comp.priceRange,
        flyerDealsCount: comp.flyerDealsCount,
      })),
      summary: {
        totalItems: result.totalItems,
        itemsWithSavings: result.itemsWithSavings,
        totalPotentialSavings: result.totalPotentialSavings,
        ...(savings
          ? {
              totalHomeStoreCost: savings.totalHomeStoreCost,
              totalBestCost: savings.totalBestCost,
              totalSavings: savings.totalSavings,
              totalSavingsPercentage: savings.totalSavingsPercentage,
              topSavingsItems: savings.topSavingsItems,
            }
          : {}),
      },
    });
  } catch (error) {
    console.error('Batch compare error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
