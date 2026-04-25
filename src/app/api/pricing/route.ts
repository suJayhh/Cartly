import { NextResponse } from 'next/server';
import { db } from '@/db';
import { pricing, stores } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { calculateSavings } from '@/lib/services';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get('productId');
  const homeStoreId = searchParams.get('homeStoreId');

  if (!productId) {
    return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
  }

  try {
    // Join pricing with stores to get store names and details
    const results = await db
      .select({
        storeId: pricing.storeId,
        storeName: stores.name,
        storeSlug: stores.slug,
        storeLogoUrl: stores.logoUrl,
        price: pricing.price,
        unitPrice: pricing.unitPrice,
        unitSize: pricing.unitSize,
        rawName: pricing.rawName,
        flyerProofUrl: pricing.flyerProofUrl,
        validUntil: pricing.validUntil,
      })
      .from(pricing)
      .innerJoin(stores, eq(pricing.storeId, stores.id))
      .where(eq(pricing.productId, productId));

    // Sort by price ascending
    const sortedResults = results.sort((a, b) => a.price - b.price);

    // Build comparison object for savings calculation
    const bestPrice = sortedResults.length > 0 ? sortedResults[0].price : null;
    const prices = sortedResults.map((item) => ({
      storeId: item.storeId,
      storeName: item.storeName,
      price: item.price,
      flyerProofUrl: item.flyerProofUrl,
      validUntil: item.validUntil ? new Date(item.validUntil) : null,
      isBestPrice: item.price === bestPrice,
      isFlyerDeal: !!item.flyerProofUrl && !!item.validUntil && new Date(item.validUntil) > new Date(),
    }));

    const comparison = {
      productId,
      productName: sortedResults[0]?.rawName || 'Unknown',
      prices,
      bestPrice,
      bestPriceStore: sortedResults[0]?.storeName || null,
      standardUnit: null,
      brand: null,
      averagePrice: null,
      priceRange: sortedResults.length > 0
        ? { min: sortedResults[0].price, max: sortedResults[sortedResults.length - 1].price }
        : null,
      flyerDealsCount: prices.filter((p) => p.isFlyerDeal).length,
    };

    // Calculate savings if home store specified
    const savings = homeStoreId ? calculateSavings(comparison, homeStoreId) : null;

    // Format response
    const formattedPricing = sortedResults.map((item) => ({
      storeId: item.storeId,
      storeName: item.storeName,
      storeSlug: item.storeSlug,
      storeLogoUrl: item.storeLogoUrl,
      price: item.price,
      unitPrice: item.unitPrice,
      unitSize: item.unitSize,
      rawName: item.rawName,
      flyerProofUrl: item.flyerProofUrl,
      validUntil: item.validUntil ? new Date(item.validUntil).toISOString() : null,
      isBestPrice: item.price === bestPrice,
      isFlyerDeal: !!item.flyerProofUrl && !!item.validUntil && new Date(item.validUntil) > new Date(),
    }));

    return NextResponse.json({
      pricing: formattedPricing,
      ...(savings ? { savings } : {}),
    });
  } catch (error) {
    console.error('Error fetching pricing:', error);
    return NextResponse.json({ error: 'Failed to fetch pricing' }, { status: 500 });
  }
}
