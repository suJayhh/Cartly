import { NextRequest, NextResponse } from "next/server";
import { localDb } from "@/db/index";
import { scanHistory, scanItems } from "@/db/schema";
import { eq } from "drizzle-orm";

interface ScanItem {
  productId?: number;
  detectedName: string;
  detectedPrice?: number;
  matchedCompetitorPriceId?: number;
}

interface SaveScanBody {
  userId: string;
  items: ScanItem[];
  totalSavings: number;
  imageUrl?: string;
  storeId?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body: SaveScanBody = await request.json();

    // Validate required fields
    if (!body.userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "items array is required and must not be empty" },
        { status: 400 }
      );
    }

    const now = Math.floor(Date.now() / 1000);

    // Insert scan history record
    const scanResult = await localDb.insert(scanHistory).values({
      userId: body.userId,
      storeId: body.storeId || null,
      scannedAt: now,
    }).returning({ id: scanHistory.id });

    const scanId = scanResult[0]?.id;

    if (!scanId) {
      throw new Error("Failed to create scan record");
    }

    // Insert scan items
    const scanItemsRecords = body.items.map((item) => ({
      scanId: scanId,
      productId: item.productId || 0,
      priceFound: item.detectedPrice || null,
    })).filter(item => item.productId !== 0);

    if (scanItemsRecords.length > 0) {
      await localDb.insert(scanItems).values(scanItemsRecords);
    }

    // Return the created scan record
    return NextResponse.json(
      {
        success: true,
        scan: {
          id: scanId,
          userId: body.userId,
          totalSavings: body.totalSavings,
          itemCount: body.items.length,
          createdAt: new Date(now * 1000).toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving scan:", error);
    return NextResponse.json(
      { error: "Failed to save scan" },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve scan history
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "userId parameter is required" },
        { status: 400 }
      );
    }

    const scanHistoryRecords = await localDb
      .select()
      .from(scanHistory)
      .where(eq(scanHistory.userId, userId));

    // Fetch items for each scan
    const scansWithItems = await Promise.all(
      scanHistoryRecords.map(async (scan) => {
        const items = await localDb
          .select()
          .from(scanItems)
          .where(eq(scanItems.scanId, scan.id));
        return { 
          id: scan.id,
          userId: scan.userId,
          storeId: scan.storeId,
          scannedAt: scan.scannedAt,
          items 
        };
      })
    );

    return NextResponse.json(
      {
        scans: scansWithItems,
        count: scansWithItems.length,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=60",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching scans:", error);
    return NextResponse.json(
      { error: "Failed to fetch scans" },
      { status: 500 }
    );
  }
}
