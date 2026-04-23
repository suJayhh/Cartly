import { NextRequest, NextResponse } from "next/server";
import { analyzeReceipt } from "@/lib/gemini";
import { getMockScanResults } from "@/lib/mockScanResults";
import { matchItem, matchItems, type FuzzyMatchResult } from "@/lib/matching";
import { localDb } from "@/db/index";
import { products, pricing, stores } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { Product, Store } from "@/lib/types";

// Interface for price comparison result
interface PriceComparison {
  productId: number;
  productName: string;
  brand: string;
  confidence: number;
  currentStorePrice: number | null;
  currentStoreName: string | null;
  cheapestPrice: number | null;
  cheapestStoreName: string | null;
  potentialSavings: number | null;
  flyerProofUrl: string | null;
}

// Interface for analyzed item with price comparison
interface AnalyzedItem {
  name: string;
  estimatedPrice?: number;
  matchConfidence?: number;
  priceComparison?: PriceComparison | null;
}

// Main analyze response interface
interface AnalyzeResponse {
  items: AnalyzedItem[];
  totalEstimated: number;
  totalMatched: number;
  totalPotentialSavings: number;
  confidence: number;
  analyzedAt: string;
  selectedStoreId: number;
  selectedStoreName: string;
  storesCompared: number;
}

/**
 * Get the selected store (first available store as default)
 */
async function getSelectedStore(): Promise<{ id: number; name: string; slug: string } | null> {
  try {
    const result = await localDb
      .select({ id: stores.id, name: stores.name, slug: stores.slug })
      .from(stores)
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error("Error fetching store:", error);
    return null;
  }
}

/**
 * Get all stores for price comparison
 */
async function getAllStores(): Promise<{ id: number; name: string; slug: string }[]> {
  try {
    return await localDb
      .select({ id: stores.id, name: stores.name, slug: stores.slug })
      .from(stores);
  } catch (error) {
    console.error("Error fetching stores:", error);
    return [];
  }
}

/**
 * Get pricing for a product across all stores
 */
async function getProductPricing(productId: number): Promise<{
  storeId: number;
  storeName: string;
  price: number;
  isOnSale: boolean;
  salePrice: number | null;
  flyerProofUrl: string | null;
}[]> {
  try {
    const result = await localDb
      .select({
        storeId: pricing.storeId,
        storeName: stores.name,
        price: pricing.price,
        isOnSale: pricing.isOnSale,
        salePrice: pricing.salePrice,
        flyerProofUrl: pricing.flyerProofUrl,
      })
      .from(pricing)
      .innerJoin(stores, eq(pricing.storeId, stores.id))
      .where(eq(pricing.productId, productId));
    
    return result.map(r => ({
      storeId: r.storeId,
      storeName: r.storeName,
      price: r.isOnSale && r.salePrice !== null ? r.salePrice : r.price,
      isOnSale: r.isOnSale ?? false,
      salePrice: r.salePrice,
      flyerProofUrl: r.flyerProofUrl,
    }));
  } catch (error) {
    console.error("Error fetching pricing:", error);
    return [];
  }
}

/**
 * Compare prices for a matched product across all stores
 */
async function comparePrices(
  productId: number,
  productName: string,
  brand: string,
  confidence: number,
  selectedStoreId: number,
  selectedStoreName: string,
  allStores: { id: number; name: string }[]
): Promise<PriceComparison | null> {
  const pricingData = await getProductPricing(productId);
  
  if (pricingData.length === 0) {
    return null;
  }
  
  // Find current store price
  const currentStorePricing = pricingData.find(p => p.storeId === selectedStoreId);
  const currentStorePrice = currentStorePricing?.price ?? null;
  
  // Find cheapest price across all stores
  let cheapestPrice: number | null = null;
  let cheapestStoreName: string | null = null;
  let cheapestFlyerProofUrl: string | null = null;
  
  for (const p of pricingData) {
    if (cheapestPrice === null || p.price < cheapestPrice) {
      cheapestPrice = p.price;
      cheapestStoreName = p.storeName;
      if (p.flyerProofUrl) {
        cheapestFlyerProofUrl = p.flyerProofUrl;
      }
    }
  }
  
  // Calculate potential savings
  let potentialSavings: number | null = null;
  if (currentStorePrice !== null && cheapestPrice !== null && currentStorePrice > cheapestPrice) {
    potentialSavings = Math.round((currentStorePrice - cheapestPrice) * 100) / 100;
  }
  
  return {
    productId,
    productName,
    brand,
    confidence,
    currentStorePrice,
    currentStoreName: selectedStoreName,
    cheapestPrice,
    cheapestStoreName,
    potentialSavings,
    flyerProofUrl: cheapestFlyerProofUrl,
  };
}

export async function POST(request: NextRequest) {
  try {
    // Check if the request is multipart form data
    const contentType = request.headers.get("content-type") || "";

    // Parse request body
    let itemsToAnalyze: string[] = [];
    let useMockData = false;
    
    if (contentType.includes("multipart/form-data")) {
      // Parse multipart form data for image upload
      const formData = await request.formData();
      const image = formData.get("image") as File | null;

      if (!image) {
        return NextResponse.json(
          { error: "Image file is required" },
          { status: 400 }
        );
      }

      // Validate file type
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowedTypes.includes(image.type)) {
        return NextResponse.json(
          { error: "Invalid file type. Allowed: JPEG, PNG, WebP, GIF" },
          { status: 400 }
        );
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024;
      if (image.size > maxSize) {
        return NextResponse.json(
          { error: "File size exceeds 10MB limit" },
          { status: 400 }
        );
      }

      // Read image as base64 for API call
      const arrayBuffer = await image.arrayBuffer();
      const base64Image = Buffer.from(arrayBuffer).toString("base64");
      const imageDataUrl = `data:${image.type};base64,${base64Image}`;

      // Call Gemini 2.0 Flash to analyze the receipt
      const result = await analyzeReceipt(imageDataUrl);
      itemsToAnalyze = result.items.map(item => item.name);
    } else {
      // Parse JSON body for direct item analysis
      const body = await request.json();
      itemsToAnalyze = body.items || [];
      useMockData = body.useMockData || !process.env.GEMINI_API_KEY;
    }

    // Get selected store and all stores
    const selectedStore = await getSelectedStore();
    if (!selectedStore) {
      return NextResponse.json(
        { error: "No stores configured. Please set up stores first." },
        { status: 400 }
      );
    }

    const allStores = await getAllStores();
    const apiKey = process.env.GEMINI_API_KEY;

    // If no API key, use mock data or direct item matching
    if (!apiKey || useMockData) {
      const mockResults = getMockScanResults();
      itemsToAnalyze = mockResults.items.map(item => item.name);
    }

    // Match items against product database using fuzzy matching
    const matchResults = await matchItems(itemsToAnalyze);
    
    // Build price comparison for each matched item
    const analyzedItems: AnalyzedItem[] = [];
    let totalPotentialSavings = 0;

    for (const match of matchResults.matches) {
      const analyzedItem: AnalyzedItem = {
        name: match.originalItem,
        matchConfidence: match.confidence,
      };

      if (match.matched && match.productId) {
        // Get price comparison data
        const priceComparison = await comparePrices(
          match.productId,
          match.productName || "",
          match.brand || "",
          match.confidence,
          selectedStore.id,
          selectedStore.name,
          allStores
        );
        
        analyzedItem.priceComparison = priceComparison;
        
        if (priceComparison?.potentialSavings) {
          totalPotentialSavings += priceComparison.potentialSavings;
        }
      }

      analyzedItems.push(analyzedItem);
    }

    // Add unmatched items with null price comparison
    for (const unmatchedItem of matchResults.unmatchedItems) {
      analyzedItems.push({
        name: unmatchedItem,
        matchConfidence: 0,
        priceComparison: null,
      });
    }

    const totalMatched = matchResults.matches.filter(m => m.matched).length;
    const totalEstimated = analyzedItems.reduce(
      (sum, item) => sum + (item.priceComparison?.currentStorePrice || 0),
      0
    );

    const avgConfidence = matchResults.matches.length > 0 
      ? matchResults.matches.reduce((sum, m) => sum + m.confidence, 0) / matchResults.matches.length 
      : 0;

    const response: AnalyzeResponse = {
      items: analyzedItems,
      totalEstimated: Math.round(totalEstimated * 100) / 100,
      totalMatched,
      totalPotentialSavings: Math.round(totalPotentialSavings * 100) / 100,
      confidence: Math.round(avgConfidence * 100) / 100,
      analyzedAt: new Date().toISOString(),
      selectedStoreId: selectedStore.id,
      selectedStoreName: selectedStore.name,
      storesCompared: allStores.length,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error("Error analyzing items:", error);
    
    // Handle rate limit errors
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    if (errorMessage.includes("429") || errorMessage.includes("rate limit")) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again later." },
        { status: 429 }
      );
    }
    
    // Handle API errors
    if (errorMessage.includes("API key") || errorMessage.includes("authentication")) {
      return NextResponse.json(
        { error: "Invalid API key configuration." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: "Failed to analyze items. Please try again." },
      { status: 500 }
    );
  }
}
