/**
 * Product Matching Service
 * 
 * Resolves scanned items (OCR text, UPC codes) to products in the database.
 * Supports three matching strategies:
 * 1. UPC exact match (highest confidence)
 * 2. Fuzzy name match (using existing matching.ts)
 * 3. Gemini AI-assisted match (fallback for ambiguous OCR text)
 */

import { db } from '@/db';
import { products } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { matchItem, fuzzySearchProducts, type FuzzyMatchResult } from '@/lib/matching';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface MatchInput {
  /** Raw text from OCR or user input */
  rawText: string;
  /** UPC barcode if available */
  upc?: string;
  /** Detected price from receipt/label (optional) */
  detectedPrice?: number;
}

export interface ProductMatch {
  /** Whether a match was found */
  matched: boolean;
  /** Matched product ID */
  productId?: number;
  /** Matched product name */
  productName?: string;
  /** Matched product brand */
  brand?: string;
  /** Confidence score 0-100 */
  confidence: number;
  /** Which strategy produced the match */
  strategy: 'upc' | 'fuzzy' | 'gemini' | 'none';
  /** Detected price from input */
  detectedPrice?: number;
  /** Normalized unit for price comparison */
  standardUnit?: string | null;
}

export interface BatchMatchResult {
  results: ProductMatch[];
  matchedCount: number;
  unmatchedCount: number;
  averageConfidence: number;
}

// ─── Strategy 1: UPC Exact Match ────────────────────────────────────────────

async function matchByUPC(upc: string): Promise<ProductMatch | null> {
  const product = await db.query.products.findFirst({
    where: eq(products.upc, upc),
  });

  if (!product) return null;

  return {
    matched: true,
    productId: product.id,
    productName: product.normalizedName || product.upc || 'Unknown',
    brand: product.brand || undefined,
    confidence: 100,
    strategy: 'upc',
    standardUnit: product.standardUnit,
  };
}

// ─── Strategy 2: Fuzzy Name Match ───────────────────────────────────────────

async function matchByFuzzyName(text: string): Promise<ProductMatch | null> {
  const result = await matchItem(text);

  if (!result || !result.matched) return null;

  return {
    matched: true,
    productId: result.productId ? parseInt(result.productId, 10) : undefined,
    productName: result.productName,
    brand: result.brand,
    confidence: result.confidence,
    strategy: 'fuzzy',
  };
}

// ─── Strategy 3: Gemini AI-Assisted Match ───────────────────────────────────

async function matchByGemini(rawText: string): Promise<ProductMatch | null> {
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    // First, get candidate products from fuzzy search with low threshold
    const candidates = await fuzzySearchProducts(rawText, 5);

    if (candidates.length === 0) return null;

    // Use Gemini to pick the best match from candidates
    const candidateList = candidates
      .map((c, i) => `${i + 1}. ${c.brand} ${c.name} (ID: ${c.id}, score: ${c.score})`)
      .join('\n');

    const prompt = `You are a grocery product matching assistant. Given the OCR text from a receipt or product label, select the best matching product from the candidate list. If none match well, respond with "NONE".

OCR Text: "${rawText}"

Candidates:
${candidateList}

Respond with ONLY the candidate number (1-${candidates.length}) or "NONE".`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 10 },
        }),
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (text === 'NONE') return null;

    const index = parseInt(text, 10) - 1;
    if (isNaN(index) || index < 0 || index >= candidates.length) return null;

    const chosen = candidates[index];
    return {
      matched: true,
      productId: parseInt(chosen.id, 10),
      productName: chosen.name,
      brand: chosen.brand,
      confidence: Math.min(chosen.score + 5, 95), // Slight boost for AI verification
      strategy: 'gemini',
    };
  } catch (error) {
    console.error('Gemini matching error:', error);
    return null;
  }
}

// ─── Main Matching Function ─────────────────────────────────────────────────

/**
 * Match a single input against the product database.
 * Tries strategies in order: UPC → Fuzzy → Gemini
 */
export async function matchProduct(input: MatchInput): Promise<ProductMatch> {
  const noMatch: ProductMatch = {
    matched: false,
    confidence: 0,
    strategy: 'none',
    detectedPrice: input.detectedPrice,
  };

  // Strategy 1: UPC exact match (if UPC provided)
  if (input.upc) {
    const upcResult = await matchByUPC(input.upc);
    if (upcResult) {
      return { ...upcResult, detectedPrice: input.detectedPrice };
    }
  }

  // Strategy 2: Fuzzy name match
  const fuzzyResult = await matchByFuzzyName(input.rawText);
  if (fuzzyResult && fuzzyResult.confidence >= 70) {
    return { ...fuzzyResult, detectedPrice: input.detectedPrice };
  }

  // Strategy 3: Gemini AI-assisted match (for low-confidence fuzzy or no match)
  const geminiResult = await matchByGemini(input.rawText);
  if (geminiResult) {
    return { ...geminiResult, detectedPrice: input.detectedPrice };
  }

  // Return fuzzy result even if below 70 if we have nothing else
  if (fuzzyResult && fuzzyResult.confidence >= 50) {
    return { ...fuzzyResult, detectedPrice: input.detectedPrice };
  }

  return noMatch;
}

/**
 * Match multiple items in batch.
 * Processes items concurrently with a concurrency limit.
 */
export async function matchProducts(
  inputs: MatchInput[],
  concurrency: number = 5
): Promise<BatchMatchResult> {
  const results: ProductMatch[] = [];

  // Process in batches to avoid overwhelming the DB
  for (let i = 0; i < inputs.length; i += concurrency) {
    const batch = inputs.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(matchProduct));
    results.push(...batchResults);
  }

  const matched = results.filter((r) => r.matched);
  const unmatched = results.filter((r) => !r.matched);

  return {
    results,
    matchedCount: matched.length,
    unmatchedCount: unmatched.length,
    averageConfidence:
      matched.length > 0
        ? matched.reduce((sum, r) => sum + r.confidence, 0) / matched.length
        : 0,
  };
}
