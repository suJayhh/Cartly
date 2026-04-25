import { describe, it, expect } from 'vitest';
import { extractJsonArray } from '../lib/geminiParsing';

describe('extractJsonArray', () => {
  describe('strict mode (default)', () => {
    it('parses a bare JSON array of strings', () => {
      const result = extractJsonArray('["Milk", "Bread", "Eggs"]');
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread', 'Eggs']);
    });

    it('handles array of objects with name field', () => {
      const result = extractJsonArray('[{"name": "Milk"}, {"name": "Bread"}]');
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('strips markdown json code fences', () => {
      const result = extractJsonArray('```json\n["Milk", "Bread"]\n```');
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('handles plain ``` fences without json keyword', () => {
      const result = extractJsonArray('```\n["Milk", "Bread"]\n```');
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('returns failure for empty string', () => {
      const result = extractJsonArray('');
      expect(result.success).toBe(false);
      expect(result.items).toEqual([]);
      expect(result.error).toBeDefined();
    });

    it('returns failure for object wrapper in strict mode', () => {
      const result = extractJsonArray('{"items": ["Milk", "Bread"]}', true);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Expected JSON array');
    });

    it('returns failure for non-JSON text', () => {
      const result = extractJsonArray('Hello, here are some groceries');
      expect(result.success).toBe(false);
      expect(result.error).toContain('JSON parse failed');
    });

    it('returns failure for null', () => {
      const result = extractJsonArray(null as unknown as string);
      expect(result.success).toBe(false);
    });

    it('returns failure for undefined', () => {
      const result = extractJsonArray(undefined as unknown as string);
      expect(result.success).toBe(false);
    });
  });

  describe('loose mode', () => {
    it('handles { items: [...] } wrapper', () => {
      const result = extractJsonArray('{"items": ["Milk", "Bread"]}', false);
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('handles { products: [...] } wrapper', () => {
      const result = extractJsonArray('{"products": ["Milk", "Bread"]}', false);
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('handles { groceries: [...] } wrapper', () => {
      const result = extractJsonArray('{"groceries": ["Milk", "Bread"]}', false);
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('falls back to bare array if no wrapper matches', () => {
      const result = extractJsonArray('["Milk", "Bread"]', false);
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });
  });

  describe('edge cases', () => {
    it('filters out empty strings from array', () => {
      const result = extractJsonArray('["Milk", "", "Bread", null]');
      expect(result.success).toBe(true);
      expect(result.items).toContain('Milk');
      expect(result.items).toContain('Bread');
    });

    it('handles complex grocery item names', () => {
      const input = '["President\'s Choice White Cheddar Mac & Cheese", "No Name 2% Milk 4L"]';
      const result = extractJsonArray(input);
      expect(result.success).toBe(true);
      expect(result.items.length).toBe(2);
    });

    it('handles extra whitespace', () => {
      const result = extractJsonArray('  ["Milk", "Bread"]  ');
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });

    it('handles array of objects with item field', () => {
      const result = extractJsonArray('[{"item": "Milk"}, {"item": "Bread"}]');
      expect(result.success).toBe(true);
      expect(result.items).toEqual(['Milk', 'Bread']);
    });
  });
});
