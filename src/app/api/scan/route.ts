import { NextResponse } from "next/server";
import { db } from "@/db";
import { scanHistory, scanItems } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { storeId, items } = await req.json();

    // 1. Create scan history record
    const scanId = crypto.randomUUID();
    const [scan] = await db.insert(scanHistory).values({
      id: scanId,
      userId: session.userId,
      storeId,
      scannedAt: new Date(),
    }).returning();

    // 2. Save items with savings calculation
    if (items && items.length > 0) {
      const itemsToInsert = items.map((item: { productId: string | number; priceFound: number; homeStorePrice: number; bestStoreId?: string; bestPrice?: number }) => ({
        id: crypto.randomUUID(),
        scanId: scan.id,
        productId: String(item.productId),
        priceFound: item.priceFound,
        homeStorePrice: item.homeStorePrice,
        bestStoreId: item.bestStoreId,
        bestPrice: item.bestPrice,
        savings: (item.homeStorePrice || 0) - (item.bestPrice || 0),
      }));

      await db.insert(scanItems).values(itemsToInsert);
    }

    return NextResponse.json({ scanId: scan.id, success: true });
  } catch (error) {
    console.error("Scan save error:", error);
    return NextResponse.json({ error: "Failed to save scan" }, { status: 500 });
  }
}
