import { NextRequest, NextResponse } from "next/server";
import { localDb } from "@/db/index";
import { stores } from "@/db/schema";
import { eq, like, sql } from "drizzle-orm";

// Haversine formula for distance calculation (in km)
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const postalCode = searchParams.get("postalCode");
    const lat = searchParams.get("lat");
    const lon = searchParams.get("lon");
    const radiusKm = parseFloat(searchParams.get("radius") || "10");

    // If location provided, filter by radius
    if (lat && lon) {
      const userLat = parseFloat(lat);
      const userLon = parseFloat(lon);
      
      const allStores = await localDb.select().from(stores);
      
      // Calculate distances and filter by radius
      const nearbyStores = allStores
        .map((store) => ({
          id: store.id,
          name: store.name,
          slug: store.slug,
          chainBrand: store.slug, // Use slug as chain brand
          logoUrl: store.logoUrl,
          address: null,
          postalCode: null,
          latitude: store.latitude || null,
          longitude: store.longitude || null,
          distance: store.latitude && store.longitude
            ? haversineDistance(userLat, userLon, store.latitude, store.longitude)
            : null,
        }))
        .filter((store) => store.distance !== null && store.distance <= radiusKm)
        .sort((a, b) => (a.distance || 0) - (b.distance || 0));

      return NextResponse.json(
        {
          stores: nearbyStores,
          filter: { lat: userLat, lon: userLon, radiusKm },
          count: nearbyStores.length,
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
          },
        }
      );
    }

    if (postalCode) {
      // Filter by postal code prefix
      const storeList = await localDb
        .select()
        .from(stores)
        .where(like(stores.slug, `${postalCode}%`));

      return NextResponse.json(
        {
          stores: storeList.map(s => ({
            id: s.id,
            name: s.name,
            slug: s.slug,
            chainBrand: s.slug,
            logoUrl: s.logoUrl,
            address: null,
            postalCode: null,
          })),
          filter: { postalCode },
          count: storeList.length,
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
          },
        }
      );
    }

    // Return all stores
    const storeList = await localDb.select().from(stores);

    return NextResponse.json(
      {
        stores: storeList.map(s => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          chainBrand: s.slug,
          logoUrl: s.logoUrl,
          address: null,
          postalCode: null,
        })),
        count: storeList.length,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching stores:", error);
    return NextResponse.json(
      { error: "Failed to fetch stores" },
      { status: 500 }
    );
  }
}
