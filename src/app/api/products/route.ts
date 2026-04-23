import { NextRequest, NextResponse } from "next/server";
import { localDb } from "@/db/index";
import { products, pricing } from "@/db/schema";
import { eq, like, and, or } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 100);
    const offset = parseInt(searchParams.get("offset") || "0", 10);
    const storeId = searchParams.get("storeId");

    let productList;

    if (search) {
      productList = await localDb
        .select()
        .from(products)
        .where(
          or(
            like(products.normalizedName, `%${search}%`),
            like(products.brand, `%${search}%`)
          )
        )
        .limit(limit)
        .offset(offset);
    } else {
      productList = await localDb.select().from(products).limit(limit).offset(offset);
    }

    // If storeId provided, fetch pricing for each product
    if (storeId && productList.length > 0) {
      const productIds = productList.map((p) => p.id);
      const parsedStoreId = parseInt(storeId, 10);
      
      const pricingRecords = await localDb
        .select()
        .from(pricing)
        .where(eq(pricing.storeId, parsedStoreId));

      const pricingMap = new Map(pricingRecords.filter(p => productIds.includes(p.productId)).map((p) => [p.productId, p]));

      const productsWithPricing = productList.map((product) => ({
        id: product.id,
        name: product.normalizedName,
        brand: product.brand,
        category: null,
        standardUnit: product.standardUnit,
        imageUrl: null,
        upc: product.upc,
        currentPricing: pricingMap.get(product.id) ? {
          id: pricingMap.get(product.id).id,
          price: pricingMap.get(product.id).price,
          isOnSale: false,
          salePrice: null,
        } : null,
      }));

      return NextResponse.json(
        {
          products: productsWithPricing,
          pagination: {
            limit,
            offset,
            count: productsWithPricing.length,
          },
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
          },
        }
      );
    }

    return NextResponse.json(
      {
        products: productList.map(p => ({
          id: p.id,
          name: p.normalizedName,
          brand: p.brand,
          category: null,
          standardUnit: p.standardUnit,
          imageUrl: null,
          upc: p.upc,
        })),
        pagination: {
          limit,
          offset,
          count: productList.length,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
