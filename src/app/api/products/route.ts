import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const upc = searchParams.get("upc");

  try {
    if (id) {
      const product = await db.query.products.findFirst({
        where: eq(products.id, id),
      });
      return NextResponse.json(product);
    }
    
    if (upc) {
      const product = await db.query.products.findFirst({
        where: eq(products.upc, upc),
      });
      return NextResponse.json(product);
    }

    const allProducts = await db.select().from(products).limit(100);
    return NextResponse.json(allProducts);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
