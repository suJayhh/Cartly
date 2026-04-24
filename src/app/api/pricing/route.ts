import { NextResponse } from 'next/server';
import { db } from '@/db';
import { pricing, stores } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get('productId');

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

    // Mark best price
    const minPrice = sortedResults.length > 0 ? sortedResults[0].price : 0;
    
    const formattedPricing = sortedResults.map((item) => ({
      ...item,
      isBestPrice: item.price === minPrice,
      isFlyerDeal: !!item.flyerProofUrl,
      validUntil: item.validUntil ? new Date(item.validUntil).toISOString() : null,
    }));

    return NextResponse.json({ pricing: formattedPricing });
  } catch (error) {
    console.error('Error fetching pricing:', error);
    return NextResponse.json({ error: 'Failed to fetch pricing' }, { status: 500 });
  }
}
