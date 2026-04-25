import { describe, it, expect } from 'vitest';
import { normalize, isMatch, matchSingleItem, matchItems, matchToShoppingListItem, type ProductItem } from '../lib/clientMatching';

// Test data
const sampleProducts: ProductItem[] = [
  { item_id: 1, name: '2% Milk 4L', brand: 'Dairyland', price: 4.99, source_store: 'walmart', upc: '123456789', normalized_name: '2 milk 4l' },
  { item_id: 2, name: 'Whole Wheat Bread', brand: 'Dempsters', price: 3.49, source_store: 'no-frills', upc: '234567890', normalized_name: 'whole wheat bread' },
  { item_id: 3, name: 'Large Eggs Dozen', brand: 'Burnbrae', price: 5.29, source_store: 'loblaws', upc: '345678901', normalized_name: 'large eggs dozen' },
  { item_id: 4, name: '2% Milk 4L', brand: 'Neilson', price: 5.49, source_store: 'loblaws', upc: '456789012', normalized_name: '2 milk 4l' },
  { item_id: 5, name: 'Oranges 3lb Bag', brand: 'Navel', price: 3.99, source_store: 'walmart', upc: '567890123', normalized_name: 'oranges 3lb bag' },
];

describe('normalize', () => {
  it('lowercases text', () => {
    expect(normalize('HELLO World')).toBe('hello world');
  });

  it('removes punctuation', () => {
    expect(normalize("President's Choice!")).toBe('presidents choice');
  });

  it('collapses multiple spaces', () => {
    expect(normalize('hello   world')).toBe('hello world');
  });

  it('trims whitespace', () => {
    expect(normalize('  hello  ')).toBe('hello');
  });

  it('returns empty string for empty input', () => {
    expect(normalize('')).toBe('');
  });
});

describe('isMatch', () => {
  it('matches exact normalized names', () => {
    expect(isMatch('2 milk 4l', '2 milk 4l')).toBe(true);
  });

  it('matches with 60% token overlap', () => {
    expect(isMatch('whole wheat bread loaf', 'whole wheat bread')).toBe(true);
  });

  it('rejects insufficient overlap', () => {
    expect(isMatch('chicken breast organic', 'whole wheat bread')).toBe(false);
  });

  it('matches "Milk" against "2 milk 4l"', () => {
    // "milk" is a significant token that exists in "2 milk 4l"
    expect(isMatch('Milk', '2 milk 4l')).toBe(true);
  });

  it('matches "eggs" against "large eggs dozen"', () => {
    expect(isMatch('Eggs', 'large eggs dozen')).toBe(true);
  });
});

describe('matchSingleItem', () => {
  it('returns matched=true for a matching item', () => {
    const result = matchSingleItem('Milk', sampleProducts);
    expect(result.matched).toBe(true);
    expect(result.originalItem).toBe('Milk');
    expect(result.matchedProduct).toBeDefined();
  });

  it('returns matched=false for no match', () => {
    const result = matchSingleItem('XYZ Nonexistent Product 123', sampleProducts);
    expect(result.matched).toBe(false);
  });

  it('includes cheapest price and store', () => {
    const result = matchSingleItem('Milk', sampleProducts);
    expect(result.cheapestPrice).toBeDefined();
    expect(result.cheapestStore).toBeDefined();
  });

  it('calculates savings when not cheapest', () => {
    const result = matchSingleItem('Milk', sampleProducts);
    if (result.matched) {
      expect(typeof result.savings).toBe('number');
    }
  });
});

describe('matchItems', () => {
  it('processes multiple items', () => {
    const { results, totalSavings, matchCount } = matchItems(['Milk', 'Bread', 'XYZ'], sampleProducts);
    expect(results.length).toBe(3);
    expect(matchCount).toBeGreaterThanOrEqual(1);
    expect(matchCount).toBeLessThanOrEqual(2);
  });

  it('calculates total savings', () => {
    const { totalSavings } = matchItems(['Milk', 'Eggs'], sampleProducts);
    expect(totalSavings).toBeGreaterThanOrEqual(0);
  });

  it('returns all results even when none match', () => {
    const { results, matchCount } = matchItems(['Nonexistent1', 'Nonexistent2'], sampleProducts);
    expect(results.length).toBe(2);
    expect(matchCount).toBe(0);
  });

  it('handles empty input', () => {
    const { results, matchCount, totalSavings } = matchItems([], sampleProducts);
    expect(results).toEqual([]);
    expect(matchCount).toBe(0);
    expect(totalSavings).toBe(0);
  });
});

describe('matchToShoppingListItem', () => {
  it('converts a matched result to ShoppingListItem', () => {
    const matchResult = matchSingleItem('Milk', sampleProducts);
    if (matchResult.matched) {
      const item = matchToShoppingListItem(matchResult);
      expect(item).not.toBeNull();
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('name');
      expect(item?.quantity).toBe(1);
      expect(item?.checked).toBe(false);
      expect(item).toHaveProperty('price');
    }
  });

  it('returns null for unmatched result', () => {
    const unmatched = { originalItem: 'Nonexistent', matched: false };
    const item = matchToShoppingListItem(unmatched as unknown as Parameters<typeof matchToShoppingListItem>[0]);
    expect(item).toBeNull();
  });

  it('returns null for null matchedProduct', () => {
    const badMatch = { originalItem: 'Test', matched: true, matchedProduct: null };
    const item = matchToShoppingListItem(badMatch as unknown as Parameters<typeof matchToShoppingListItem>[0]);
    expect(item).toBeNull();
  });
});
