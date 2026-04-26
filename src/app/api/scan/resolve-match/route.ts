/**
 * Resolve Match API
 *
 * POST /api/scan/resolve-match
 *
 * Called when a user manually resolves an unmatched scanned item by picking
 * a product from search results. Returns price comparison data for the chosen
 * product across available stores.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getProductPrices } from '@/lib/services/price-comparison';
import { db } from '@/db';
import { products, stores } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { originalName, productId } = body;

    if (!originalName || !productId) {
      return NextResponse.json(
        { error: 'Both originalName and productId are required' },
        { status: 400 }
      );
    }

    // Fetch the resolved product
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product) {
      return NextResponse.json(
        { error: `Product with id "${productId}" not found` },
        { status: 404 }
      );
    }

    // Fetch prices across stores
    const priceComparison = await getProductPrices(productId);

    const pricingList = priceComparison?.prices ?? [];
    const allStores = await db.select().from(stores);

    return NextResponse.json({
      resolved: true,
      product: {
        id: product.id,
        name: product.normalizedName,
        brand: product.brand,
        genericName: product.genericName,
        category: product.category,
        standardUnit: product.standardUnit,
      },
      pricing: pricingList.map(p => ({
        storeId: p.storeId,
        storeName: allStores.find(s => s.id === p.storeId)?.name || p.storeId,
        price: p.price,
        unitPrice: p.unitPrice,
        unitSize: p.unitSize,
        isFlyerDeal: p.isFlyerDeal ?? false,
      })),
      bestPrice: priceComparison?.bestPrice ?? null,
      bestStore: priceComparison?.bestPriceStore ?? null,
      averagePrice: priceComparison?.averagePrice ?? null,
    });
  } catch (error) {
    console.error('[resolve-match] Error:', error);
    return NextResponse.json(
      { error: 'Failed to resolve match',
        details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
