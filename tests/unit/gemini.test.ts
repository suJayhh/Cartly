import { describe, it, expect } from 'vitest';
import { validateExtractionResponse, extractItems, buildCartAnalysisPrompt } from '@/lib/gemini';

describe('gemini extraction', () => {
  // ─── validateExtractionResponse ────────────────────────────────────────────
  describe('validateExtractionResponse', () => {
    it('returns items from standard { items: [...] } shape', () => {
      const data = {
        items: [
          { name: 'Milk', brand: 'Dairyland', size: '4L', category: 'dairy' },
          { name: 'Bread', brand: 'Dempsters', size: '675g', category: 'bakery' },
        ],
      };
      const result = validateExtractionResponse(data);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Milk');
      expect(result[0].brand).toBe('Dairyland');
    });

    it('returns empty array for null input', () => {
      expect(validateExtractionResponse(null)).toEqual([]);
    });

    it('returns empty array for non-object input', () => {
      expect(validateExtractionResponse('string')).toEqual([]);
      expect(validateExtractionResponse(123)).toEqual([]);
    });

    it('falls back to first array property found', () => {
      const data = {
        products: [
          { name: 'Eggs', brand: 'Burnbrae' },
        ],
      };
      const result = validateExtractionResponse(data);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Eggs');
    });

    it('returns empty array when no arrays found', () => {
      expect(validateExtractionResponse({ foo: 'bar', baz: 123 })).toEqual([]);
    });
  });

  // ─── extractItems ──────────────────────────────────────────────────────────
  describe('extractItems', () => {
    it('extracts name, brand, size, category', () => {
      const raw = [
        { name: 'Bananas', brand: 'Chiquita', size: '1 bunch', category: 'produce' },
      ];
      const result = extractItems(raw);
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Bananas',
        brand: 'Chiquita',
        size: '1 bunch',
        category: 'produce',
      });
    });

    it('skips items without a name', () => {
      const raw = [
        { name: 'Valid', brand: 'Brand' },
        { brand: 'NoName', size: '500g' },
        { name: '', brand: 'Empty' },
      ];
      const result = extractItems(raw);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Valid');
    });

    it('skips null/undefined items', () => {
      const raw = [
        { name: 'Valid' },
        null,
        undefined,
        { name: 'Also Valid' },
      ];
      const result = extractItems(raw);
      expect(result).toHaveLength(2);
    });

    it('trims whitespace from strings', () => {
      const raw = [
        { name: '  Milk  ', brand: '  Dairyland  ' },
      ];
      const result = extractItems(raw);
      expect(result[0].name).toBe('Milk');
      expect(result[0].brand).toBe('Dairyland');
    });

    it('ignores non-string properties', () => {
      const raw = [
        { name: 'Item', brand: 123, size: true, category: null },
      ];
      const result = extractItems(raw);
      expect(result[0].name).toBe('Item');
      expect(result[0].brand).toBeUndefined();
      expect(result[0].size).toBeUndefined();
      expect(result[0].category).toBeUndefined();
    });

    it('returns empty array for empty input', () => {
      expect(extractItems([])).toEqual([]);
    });
  });

  // ─── buildCartAnalysisPrompt ───────────────────────────────────────────────
  describe('buildCartAnalysisPrompt', () => {
    it('returns a non-empty string', () => {
      const prompt = buildCartAnalysisPrompt();
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(100);
    });

    it('includes extraction guidelines', () => {
      const prompt = buildCartAnalysisPrompt();
      expect(prompt).toContain('Extraction Guidelines');
    });

    it('includes category list', () => {
      const prompt = buildCartAnalysisPrompt();
      expect(prompt).toContain('produce');
      expect(prompt).toContain('dairy');
      expect(prompt).toContain('pantry');
      expect(prompt).toContain('pharmacy');
    });

    it('includes JSON response schema', () => {
      const prompt = buildCartAnalysisPrompt();
      expect(prompt).toContain('Response Schema');
      expect(prompt).toContain('"items"');
      expect(prompt).toContain('"name"');
      expect(prompt).toContain('"brand"');
      expect(prompt).toContain('"size"');
      expect(prompt).toContain('"category"');
    });

    it('instructs to separate identical items', () => {
      const prompt = buildCartAnalysisPrompt();
      expect(prompt).toContain('Separate identical items');
    });
  });
});
