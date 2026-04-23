import { NextRequest, NextResponse } from "next/server";
import { localDb } from "@/db/index";
import { pricing, products, stores } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get("storeId");
    const productId = searchParams.get("productId");

    // Handle productId-only request (cross-store price comparison)
    if (productId && !storeId) {
      const parsedProductId = parseInt(productId, 10);
      
      // Get pricing for this product across all stores
      const pricingRecords = await localDb
        .select({
          storeId: pricing.storeId,
          price: pricing.price,
          rawName: pricing.rawName,
          updatedAt: pricing.updatedAt,
          storeName: stores.name,
          slug: stores.slug,
        })
        .from(pricing)
        .innerJoin(stores, eq(pricing.storeId, stores.id))
        .where(eq(pricing.productId, parsedProductId))
        .orderBy(asc(pricing.price)); // Sort by price ascending

      const result = pricingRecords.map((record) => ({
        storeId: record.storeId,
        storeName: record.storeName || "Unknown Store",
        chainBrand: record.slug, // Use slug as chain brand
        price: record.price,
        originalPrice: record.price,
        isOnSale: false,
        salePrice: null,
        validFrom: null,
        validTo: null,
      }));

      return NextResponse.json(
        {
          productId: parsedProductId,
          pricing: result,
          count: result.length,
          cheapestStore: result[0]?.storeName || null,
          lowestPrice: result[0]?.price || null,
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
          },
        }
      );
    }

    // Handle storeId-only request (existing functionality)
    if (!storeId) {
      return NextResponse.json(
        { error: "storeId or productId parameter is required" },
        { status: 400 }
      );
    }

    // Build query conditions
    const parsedStoreId = parseInt(storeId, 10);
    const conditions = [eq(pricing.storeId, parsedStoreId)];
    if (productId) {
      conditions.push(eq(pricing.productId, parseInt(productId, 10)));
    }

    // Fetch pricing with product and store details
    const pricingRecords = await localDb
      .select({
        id: pricing.id,
        price: pricing.price,
        rawName: pricing.rawName,
        updatedAt: pricing.updatedAt,
        productId: products.id,
        productName: products.normalizedName,
        productBrand: products.brand,
        productStandardUnit: products.standardUnit,
        productUpc: products.upc,
        storeId: stores.id,
        storeName: stores.name,
        storeSlug: stores.slug,
      })
      .from(pricing)
      .innerJoin(products, eq(pricing.productId, products.id))
      .innerJoin(stores, eq(pricing.storeId, stores.id))
      .where(and(...conditions));

    return NextResponse.json(
      {
        pricing: pricingRecords.map(record => ({
          id: record.id,
          price: record.price,
          rawName: record.rawName,
          isOnSale: false,
          salePrice: null,
          validFrom: null,
          validTo: null,
          flyerProofUrl: null,
          sourceUrl: null,
          product: {
            id: record.productId,
            name: record.productName,
            brand: record.productBrand,
            category: null,
            standardUnit: record.productStandardUnit,
            imageUrl: null,
            upc: record.productUpc,
          },
          store: {
            id: record.storeId,
            name: record.storeName,
            chainBrand: record.storeSlug,
            address: null,
          },
        })),
        storeId: parsedStoreId,
        productId: productId ? parseInt(productId, 10) : null,
        count: pricingRecords.length,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching pricing:", error);
    return NextResponse.json(
      { error: "Failed to fetch pricing" },
      { status: 500 }
    );
  }
}
