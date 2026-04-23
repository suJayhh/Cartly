/**
 * Simple in-memory cache with TTL support
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class Cache<T> {
  private store: Map<string, CacheEntry<T>>;
  private defaultTTL: number;

  constructor(defaultTTLMs: number = 3600000) { // 1 hour default
    this.store = new Map();
    this.defaultTTL = defaultTTLMs;
  }

  /**
   * Get a value from cache if it exists and hasn't expired
   */
  get(key: string): T | null {
    const entry = this.store.get(key);
    
    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      // Entry expired, remove it
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  /**
   * Set a value in cache with optional custom TTL
   */
  set(key: string, value: T, ttlMs?: number): void {
    const ttl = ttlMs ?? this.defaultTTL;
    const expiresAt = Date.now() + ttl;
    
    this.store.set(key, { value, expiresAt });
  }

  /**
   * Check if a key exists in cache (and hasn't expired)
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Delete a specific key from cache
   */
  delete(key: string): boolean {
    return this.store.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Get cache stats
   */
  stats(): { size: number; keys: string[] } {
    // Clean up expired entries first
    const now = Date.now();
    const validKeys: string[] = [];
    
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      } else {
        validKeys.push(key);
      }
    }

    return {
      size: validKeys.length,
      keys: validKeys,
    };
  }
}

// Fuzzy match result cache (1 hour TTL)
export const fuzzyMatchCache = new Cache<{
  productId: string;
  productName: string;
  brand: string;
  confidence: number;
}>(3600000);

// Price comparison cache (1 hour TTL)
export const priceComparisonCache = new Cache<{
  currentStorePrice: number | null;
  currentStoreName: string | null;
  cheapestPrice: number | null;
  cheapestStoreName: string | null;
  potentialSavings: number | null;
  flyerProofUrl: string | null;
}>(3600000);

// Normalize item string for cache key
export function getMatchCacheKey(item: string): string {
  return item.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

// Get cache key for price comparison
export function getPriceCacheKey(productId: string, allStoreIds: string[]): string {
  return `${productId}:${allStoreIds.sort().join(',')}`;
}

// Export cache instances for stats/debugging
export { Cache };