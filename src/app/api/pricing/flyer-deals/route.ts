/**
 * Flyer Deals API
 * 
 * GET /api/pricing/flyer-deals
 * 
 * Query params:
 * - storeId: Filter by store (optional)
 * - page: Page number (default 1)
 * - limit: Items per page (default 20, max 50)
 * 
 * Returns currently active flyer deals (validUntil > now).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getFlyerDeals } from '@/lib/services';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    if (storeId && !storeId.trim()) {
      return NextResponse.json(
        { error: 'Invalid storeId parameter' },
        { status: 400 }
      );
    }

    const offset = (page - 1) * limit;
    const deals = await getFlyerDeals({
      storeId: storeId || undefined,
      limit,
      offset,
    });

    return NextResponse.json({
      deals: deals.flatMap((comp) =>
        comp.prices
          .filter((p) => p.isFlyerDeal)
          .map((p) => ({
            productId: comp.productId,
            productName: comp.productName,
            brand: comp.brand,
            storeId: p.storeId,
            storeName: p.storeName,
            price: p.price,
            unitPrice: p.unitPrice,
            unitSize: p.unitSize,
            flyerProofUrl: p.flyerProofUrl,
            validUntil: p.validUntil,
            daysRemaining: p.validUntil
              ? Math.max(0, Math.ceil((p.validUntil.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
              : null,
          }))
      ),
      page,
      limit,
    });
  } catch (error) {
    console.error('Flyer deals error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
