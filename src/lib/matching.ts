/**
 * Fuzzy Product Matching Library
 * Uses Levenshtein distance and token set ratio for intelligent matching.
 * Supports category-scoped search and standardUnit size comparison to
 * improve scan-to-DB alignment.
 */

import * as fuzzball from 'fuzzball';
import { db } from '@/db/index';
import { products } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { fuzzyMatchCache, getMatchCacheKey } from './cache';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FuzzyMatchResult {
  originalItem: string;
  matched: boolean;
  productId?: string;
  productName?: string;
  brand?: string;
  confidence: number;
}

export interface FuzzySearchResult {
  id: string;
  name: string;
  brand: string;
  genericName?: string;
  score: number;
}

export interface MatchItemOptions {
  /** Category hint from Gemini (produce, dairy, pantry, etc.) */
  category?: string;
  /** Size hint from Gemini (e.g., "500ml", "1kg") */
  size?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

/** Minimum confidence threshold for a valid match */
const MATCH_THRESHOLD = 70;

/** Confidence boost applied when the requested size aligns with the
 *  product's standardUnit (added on top of the fuzzy text score). */
const SIZE_BOOST_FULL = 15;   // values within 5%
const SIZE_BOOST_GOOD = 8;    // values within 20%
const SIZE_BOOST_MODERATE = 4; // values within 40%

// ─── Text Normalisation ───────────────────────────────────────────────────────

/**
 * Normalize a string for comparison.
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .replace(/\s+/g, ' ')        // Normalize whitespace
    .trim();
}

// ─── Fuzzy Scoring ────────────────────────────────────────────────────────────

/**
 * Calculate Levenshtein ratio between two strings.
 */
export function levenshteinRatio(a: string, b: string): number {
  return fuzzball.ratio(a, b);
}

/**
 * Calculate token set ratio (better for multi-word matches).
 */
export function tokenSetRatio(a: string, b: string): number {
  return fuzzball.token_set_ratio(a, b);
}

/**
 * Get the best similarity score between two strings.
 */
export function getSimilarityScore(query: string, candidate: string): number {
  const q = normalize(query);
  const c = normalize(candidate);

  return Math.max(
    levenshteinRatio(q, c),
    tokenSetRatio(q, c),
    fuzzball.partial_ratio(q, c),
  );
}

// ─── Size / StandardUnit Comparison ───────────────────────────────────────────

/**
 * Compare a Gemini-extracted size hint with a DB standardUnit and return
 * a confidence boost (0-15).
 *
 * Examples:
 *   Gemini "500ml"   vs  DB "500ml"     → 15  (perfect)
 *   Gemini "1kg"     vs  DB "1.05kg"    → 15  (within 5%)
 *   Gemini "12-pack" vs  DB "12-count"  → 15  (count match)
 *   Gemini "500g"    vs  DB "1kg"       → 0   (wrong amount)
 */
function getSizeScore(size: string | undefined, standardUnit: string | undefined): number {
  if (!size || !standardUnit) return 0;

  const a = parseSize(size);
  const b = parseSize(standardUnit);

  if (!a || !b) return 0;

  // Both have known unit categories → must be the same category
  if (a.category !== 'unknown' && b.category !== 'unknown' && a.category !== b.category) {
    return 0;
  }

  // Compare numeric values with tolerance
  if (a.value <= 0 || b.value <= 0) {
    // If both are count-like and values are identical (e.g., "each" vs "1-count")
    if (a.category === 'count' && b.category === 'count' && a.value === b.value) {
      return SIZE_BOOST_FULL;
    }
    return 0;
  }

  const ratio = Math.min(a.value, b.value) / Math.max(a.value, b.value);
  if (ratio >= 0.95) return SIZE_BOOST_FULL;
  if (ratio >= 0.80) return SIZE_BOOST_GOOD;
  if (ratio >= 0.60) return SIZE_BOOST_MODERATE;
  return 0;
}

/**
 * Compute a boost when the product's genericName matches the query text.
 * Generic names represent the product category/type (e.g., "cola", "peanut butter").
 * A high-scoring generic name match strongly signals a correct product match,
 * even when the brand differs.
 */
function getGenericNameScore(query: string, genericName: string): number {
  if (!genericName) return 0;

  const similarity = getSimilarityScore(query, genericName);
  
  // Boost if generic name is a strong match — helps store-brand/no-name products
  if (similarity >= 85) return 12;  // Very strong match → full boost
  if (similarity >= 70) return 8;   // Good match → moderate boost
  if (similarity >= 50) return 4;   // Partial match → small boost
  return 0;
}

interface ParsedSize {
  value: number;
  category: 'weight' | 'volume' | 'count' | 'unknown';
}

/**
 * Parse a size string into a numeric value and unit category.
 * Handles: "500ml", "1 kg", "12-pack", "each", "2 lbs", etc.
 */
function parseSize(s: string): ParsedSize | null {
  const raw = s.toLowerCase().trim();

  // Try numeric + unit pattern
  const m = raw.match(/^([\d.]+)\s*(g|kg|lb|lbs?|oz|ml|l|liter|litre|count|pack|each|ea)?/i);
  if (m) {
    const value = parseFloat(m[1]);
    const rawUnit = (m[2] || '').toLowerCase();

    let category: ParsedSize['category'] = 'unknown';
    if (/^(g|kg|lb|lbs?|oz)$/.test(rawUnit)) category = 'weight';
    else if (/^(ml|l|liter|litre)$/.test(rawUnit)) category = 'volume';
    else if (/^(count|pack|each|ea)$/.test(rawUnit)) category = 'count';
    // empty unit → unknown category (still comparable by value alone)

    return { value, category };
  }

  // Only-unit patterns: "each", "ea"
  if (/^(each|ea)$/i.test(raw)) {
    return { value: 1, category: 'count' };
  }

  return null;
}

// ─── Category-Scoped Fuzzy Search ─────────────────────────────────────────────

/**
 * Search products using fuzzy matching, optionally scoped by category.
 * When a size hint is provided, products whose standardUnit matches receive
 * a bonus on top of their text score.
 */
export async function fuzzySearchProducts(
  query: string,
  limit: number = 10,
  options?: MatchItemOptions,
): Promise<FuzzySearchResult[]> {
  // Build where clause
  const conditions = [];
  if (options?.category) {
    conditions.push(eq(products.category, options.category));
  }

  // Fetch matching products
  const allProducts = await db
    .select({
      id: products.id,
      name: products.normalizedName,
      brand: products.brand,
      genericName: products.genericName,
      standardUnit: products.standardUnit,
    })
    .from(products)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  // Score each product against the query text, then apply size boost and generic name boost
  const scored = allProducts.map(p => {
    const textScore = getSimilarityScore(query, `${p.brand || ''} ${p.name}`);
    const sizeBoost = getSizeScore(options?.size, p.standardUnit);
    const genericBoost = getGenericNameScore(query, p.genericName || '');
    const finalScore = Math.min(100, textScore + sizeBoost + genericBoost);

    return {
      id: p.id,
      name: p.name,
      brand: p.brand || '',
      genericName: p.genericName || undefined,
      score: finalScore,
    };
  });

  // Sort by score descending and filter by threshold
  return scored
    .filter(p => p.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// ─── Single-Item Matching ─────────────────────────────────────────────────────

/**
 * Match a single item against the product database.
 * Uses caching for improved performance.
 *
 * When a cache hit occurs the cached confidence is returned as-is
 * (the cache key only includes the item text, not category/size).
 */
export async function matchItem(
  item: string,
  options?: MatchItemOptions,
): Promise<{
  matched: boolean;
  productId?: string;
  productName?: string;
  brand?: string;
  confidence: number;
} | null> {
  // Check cache first (cache is keyed on raw text only)
  const cacheKey = getMatchCacheKey(item);
  const cached = fuzzyMatchCache.get(cacheKey);

  if (cached) {
    return {
      matched: true,
      productId: cached.productId,
      productName: cached.productName,
      brand: cached.brand,
      confidence: cached.confidence,
    };
  }

  // Cache miss – perform scoped fuzzy search
  const matches = await fuzzySearchProducts(item, 1, options);

  if (matches.length === 0 || matches[0].score < MATCH_THRESHOLD) {
    return null;
  }

  const best = matches[0];

  // Store in cache for future requests
  fuzzyMatchCache.set(cacheKey, {
    productId: best.id,
    productName: best.name,
    brand: best.brand,
    confidence: best.score,
  });

  return {
    matched: true,
    productId: best.id,
    productName: best.name,
    brand: best.brand,
    confidence: best.score,
  };
}

// ─── Batch Matching ───────────────────────────────────────────────────────────

/**
 * Match multiple items and return all results.
 */
export async function matchItems(
  items: string[],
  options?: MatchItemOptions,
): Promise<{
  matches: {
    originalItem: string;
    matched: boolean;
    productId?: string;
    productName?: string;
    brand?: string;
    confidence: number;
  }[];
  unmatchedItems: string[];
}> {
  const results = await Promise.all(
    items.map(async (item) => {
      const match = await matchItem(item, options);

      if (match) {
        return {
          originalItem: item,
          ...match,
        };
      }

      return {
        originalItem: item,
        matched: false,
        confidence: 0,
      };
    }),
  );

  return {
    matches: results,
    unmatchedItems: results.filter(r => !r.matched).map(r => r.originalItem),
  };
}

// Type exports for API routes
