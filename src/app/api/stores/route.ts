import { NextResponse } from "next/server";
import { db } from "@/db";
import { stores } from "@/db/schema";

export async function GET() {
  try {
    const allStores = await db.select().from(stores);
    return NextResponse.json(allStores);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch stores" }, { status: 500 });
  }
}
