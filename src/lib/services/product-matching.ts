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
  /** Category hint from Gemini extraction (produce, dairy, pantry, etc.) */
  category?: string;
  /** Size hint from Gemini extraction (e.g., "500ml", "1kg") */
  size?: string;
}

export interface ProductMatch {
  /** Whether a match was found */
  matched: boolean;
  /** Matched product ID */
  productId?: string;
  /** Matched product name */
  productName?: string;
  /** Matched product brand */
  brand?: string;
  /** Generic/description name for category matching */
  genericName?: string | null;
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
    genericName: product.genericName,
    confidence: 100,
    strategy: 'upc',
    standardUnit: product.standardUnit,
  };
}

// ─── Strategy 2: Fuzzy Name Match ───────────────────────────────────────────

async function matchByFuzzyName(
  text: string,
  category?: string,
  size?: string,
): Promise<ProductMatch | null> {
  const result = await matchItem(text, { category, size });

  if (!result || !result.matched) return null;

  return {
    matched: true,
    productId: result.productId ? String(result.productId) : undefined,
    productName: result.productName,
    brand: result.brand,
    confidence: result.confidence,
    strategy: 'fuzzy',
  };
}

// ─── Strategy 3: Gemini AI-Assisted Match ───────────────────────────────────

/** Parse and validate Gemini's structured match response */
interface GeminiMatchResponse {
  candidateIndex: number;  // 1-based index into candidates list
  confidence: number;       // 0-100 AI confidence
  reason: string;           // brief explanation
}

export function parseGeminiResponse(text: string, maxIndex: number): GeminiMatchResponse | null {
  // Try JSON parsing first
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed && typeof parsed.candidateIndex === 'number') {
        return {
          candidateIndex: parsed.candidateIndex,
          confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 50,
          reason: typeof parsed.reason === 'string' ? parsed.reason : '',
        };
      }
    }
  } catch (e) {
    // Fall through to fallback parsing
  }

  // Fallback: extract candidate number from plain text
  const numberMatch = text.match(/^(?:candidate\s*)?#?(\d+)/i);
  if (numberMatch) {
    return {
      candidateIndex: parseInt(numberMatch[1], 10),
      confidence: 50,
      reason: '',
    };
  }

  // Fallback: check for "none" or similar
  if (/none/i.test(text) || text.trim() === '') {
    return null;
  }

  return null;
}

/** Build the Gemini matching prompt with strict criteria */
export function buildGeminiMatchingPrompt(rawText: string, candidates: Array<{id: string; name: string; brand: string; genericName?: string; score: number}>): string {
  const candidateList = candidates
    .map((c, i) => `${i + 1}. [${c.brand}] ${c.name}${c.genericName ? ` | generic: "${c.genericName}"` : ''} | ID: ${c.id} | base score: ${Math.round(c.score)}`)
    .join('\n');

  return `You are a grocery product matching assistant. Match the OCR text from a receipt or product label to the correct product from the candidate list.

**Matching Criteria (ALL must align for a valid match):**
- Product name/type: e.g., "Tylenol Extra Strength" must match "Tylenol Extra Strength Caplets", NOT "Tylenol PM"
- Brand: Must be exact or common abbreviation (e.g., "PC" = "President's Choice")
- **Generic description**: If the OCR text matches the product's generic description (e.g., "cola", "peanut butter"), that is a strong match signal — especially for store-brand items
- Size/weight: Close match (e.g., "500ml" ≈ "500 mL", "1kg" ≠ "500g")
- Variant: e.g., "Extra Strength" ≠ "Regular", "Organic" ≠ "Conventional"
- If OCR text is ambiguous (e.g., just "Tylenol"), choose the most common/default variant

**Instructions:**
1. Compare each candidate against the OCR text using all criteria above
2. Select the single best matching candidate
3. Assign a confidence score (0-100):
   - 90-100: All criteria match perfectly
   - 70-89: Minor size/weight variation, but brand and type match
   - 50-69: Only brand matches, variant unclear
   - Below 50: Do not select - return candidateIndex 0
4. If NO candidate meets criteria, set candidateIndex to 0

**OCR Text:** "${rawText}"

**Candidates:**
${candidateList}

**Response (JSON only):**
\`\`\`json
{
  "candidateIndex": <number 1-${candidates.length}, or 0 if none match>,
  "confidence": <number 0-100>,
  "reason": "<1 sentence explaining the match>"
}
\`\`\``;
}

async function matchByGemini(
  rawText: string,
  category?: string,
  size?: string,
): Promise<ProductMatch | null> {
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) return null;

  const MAX_RETRIES = 2;

  try {
    // First, get candidate products from fuzzy search with low threshold,
    // scoped by category when available — includes genericName for prompt
    const candidates = await fuzzySearchProducts(rawText, 5, { category, size });

    if (candidates.length === 0) return null;

    const prompt = buildGeminiMatchingPrompt(rawText, candidates);

    let retries = 0;

    while (retries <= MAX_RETRIES) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 150 },
          }),
        }
      );

      if (!response.ok) {
        console.error(`Gemini API returned status ${response.status}`);
        return null;
      }

      const data: { candidates?: { content?: { parts?: { text?: string }[] } }[] } = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

      const parsed = parseGeminiResponse(text, candidates.length);
      if (parsed !== null && parsed.candidateIndex >= 1 && parsed.candidateIndex <= candidates.length) {
        // Valid response - calculate final confidence as weighted average
        const chosen = candidates[parsed.candidateIndex - 1];
        const aiConfidence = Math.max(0, Math.min(100, parsed.confidence));
        const finalConfidence = Math.round((chosen.score * 0.5 + aiConfidence * 0.5));

        // Only return if confidence meets threshold
        if (finalConfidence >= 50) {
          return {
            matched: true,
            productId: String(chosen.id),
            productName: chosen.name,
            brand: chosen.brand,
            confidence: Math.min(finalConfidence, 95),
            strategy: 'gemini',
          };
        }
        return null;
      }

      // Response is invalid - retry
      retries++;
      if (retries <= MAX_RETRIES) {
        console.warn(`Gemini returned unparseable response (attempt ${retries}/${MAX_RETRIES}), retrying...`);
      }
    }

    console.error('Gemini failed to return valid match response after retries');
    return null;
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

  // Strategy 2: Fuzzy name match (with category/size scoping)
  const fuzzyResult = await matchByFuzzyName(input.rawText, input.category, input.size);
  if (fuzzyResult && fuzzyResult.confidence >= 70) {
    return { ...fuzzyResult, detectedPrice: input.detectedPrice };
  }

  // Strategy 3: Gemini AI-assisted match (for low-confidence fuzzy or no match)
  const geminiResult = await matchByGemini(input.rawText, input.category, input.size);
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
