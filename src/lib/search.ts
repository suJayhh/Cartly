import Fuse, { type IFuseOptions } from 'fuse.js';
import type { Product } from '@/lib/types';

let fuseInstance: Fuse<Product> | null = null;

export function initializeFuzzySearch(products: Product[]): void {
  const options: IFuseOptions<Product> = {
    keys: [
      { name: 'name', weight: 0.7 },
      { name: 'brand', weight: 0.3 }
    ],
    threshold: 0.4, // Lower = stricter matching
    includeScore: true,
    minMatchCharLength: 3
  };
  
  fuseInstance = new Fuse(products, options);
}

export function searchProducts(query: string): Product[] {
  if (!fuseInstance || !query.trim()) return [];
  return fuseInstance.search(query).map(result => result.item);
}

export function matchScannedItem(itemName: string, products: Product[]): Product | null {
  const tempFuse = new Fuse(products, {
    keys: [{ name: 'name', weight: 1 }],
    threshold: 0.3,
    includeScore: true
  });
  
  const results = tempFuse.search(itemName);
  if (results.length > 0 && results[0].score !== undefined && results[0].score < 0.3) {
    return results[0].item;
  }
  
  return null;
}
