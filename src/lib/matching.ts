/**
 * Fuzzy Product Matching Library
 * Uses Levenshtein distance and token set ratio for intelligent matching
 * Includes caching for performance optimization
 */

import * as fuzzball from 'fuzzball';
import { localDb } from '@/db/index';
import { products } from '@/db/schema';
import { fuzzyMatchCache, getMatchCacheKey } from './cache';

// Types for fuzzy matching results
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
  score: number;
}

// Confidence threshold (70%)
const MATCH_THRESHOLD = 70;

/**
 * Normalize a string for comparison
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .replace(/\s+/g, ' ')        // Normalize whitespace
    .trim();
}

/**
 * Calculate Levenshtein ratio between two strings
 */
export function levenshteinRatio(a: string, b: string): number {
  return fuzzball.ratio(a, b);
}

/**
 * Calculate token set ratio (better for multi-word matches)
 */
export function tokenSetRatio(a: string, b: string): number {
  return fuzzball.token_set_ratio(a, b);
}

/**
 * Get the best similarity score between two strings
 */
export function getSimilarityScore(query: string, candidate: string): number {
  const q = normalize(query);
  const c = normalize(candidate);
  
  return Math.max(
    levenshteinRatio(q, c),
    tokenSetRatio(q, c),
    fuzzball.partial_ratio(q, c)
  );
}

/**
 * Search products using fuzzy matching
 * Returns products with similarity scores above threshold
 */
export async function fuzzySearchProducts(
  query: string,
  limit: number = 10
): Promise<{ id: string; name: string; brand: string; score: number }[]> {
  // Get all products
  const allProducts = await localDb.select({
    id: products.id,
    name: products.normalizedName,
    brand: products.brand,
  }).from(products);

  // Score each product
  const scored = allProducts.map(p => ({
    id: p.id,
    name: p.name,
    brand: p.brand || '',
    score: getSimilarityScore(query, `${p.brand || ''} ${p.name}`)
  }));

  // Sort by score descending and filter by threshold
  return scored
    .filter(p => p.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Match a single item against the product database
 * Returns the best match above threshold
 * Uses caching for improved performance
 */
export async function matchItem(item: string): Promise<{
  matched: boolean;
  productId?: string;
  productName?: string;
  brand?: string;
  confidence: number;
} | null> {
  // Check cache first
  const cacheKey = getMatchCacheKey(item);
  const cached = fuzzyMatchCache.get(cacheKey);
  
  if (cached) {
    return {
      matched: true,
      productId: cached.productId,
      productName: cached.productName,
      brand: cached.brand,
      confidence: cached.confidence
    };
  }

  // Cache miss - perform fuzzy search
  const matches = await fuzzySearchProducts(item, 1);
  
  if (matches.length === 0 || matches[0].score < MATCH_THRESHOLD) {
    return null;
  }

  const best = matches[0];
  
  // Store in cache for future requests
  fuzzyMatchCache.set(cacheKey, {
    productId: best.id,
    productName: best.name,
    brand: best.brand,
    confidence: best.score
  });

  return {
    matched: true,
    productId: best.id,
    productName: best.name,
    brand: best.brand,
    confidence: best.score
  };
}

/**
 * Match multiple items and return all results
 */
export async function matchItems(
  items: string[]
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
      const match = await matchItem(item);
      
      if (match) {
        return {
          originalItem: item,
          ...match
        };
      }
      
      return {
        originalItem: item,
        matched: false,
        confidence: 0
      };
    })
  );

  return {
    matches: results,
    unmatchedItems: results.filter(r => !r.matched).map(r => r.originalItem)
  };
}

// Type exports for API routes