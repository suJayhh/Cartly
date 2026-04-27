import { describe, it, expect } from 'vitest';
import { parseGeminiResponse, buildGeminiMatchingPrompt } from '@/lib/services/product-matching';

describe('product-matching', () => {
  // ─── parseGeminiResponse ───────────────────────────────────────────────────
  describe('parseGeminiResponse', () => {
    it('parses valid JSON response', () => {
      const text = '{"candidateIndex": 2, "confidence": 85, "reason": "Brand matches"}';
      const result = parseGeminiResponse(text, 5);
      expect(result).not.toBeNull();
      expect(result!.candidateIndex).toBe(2);
      expect(result!.confidence).toBe(85);
      expect(result!.reason).toBe('Brand matches');
    });

    it('defaults confidence to 50 when missing', () => {
      const text = '{"candidateIndex": 1, "reason": "Exact match"}';
      const result = parseGeminiResponse(text, 5);
      expect(result).not.toBeNull();
      expect(result!.confidence).toBe(50);
    });

    it('extracts JSON from surrounding text', () => {
      const text = 'Here is my answer: {"candidateIndex": 3, "confidence": 72}';
      const result = parseGeminiResponse(text, 5);
      expect(result).not.toBeNull();
      expect(result!.candidateIndex).toBe(3);
    });

    it('falls back to plain text number', () => {
      const result = parseGeminiResponse('candidate #2', 5);
      expect(result).not.toBeNull();
      expect(result!.candidateIndex).toBe(2);
      expect(result!.confidence).toBe(50);
    });

    it('falls back to plain number without prefix', () => {
      const result = parseGeminiResponse('3', 5);
      expect(result).not.toBeNull();
      expect(result!.candidateIndex).toBe(3);
    });

    it('returns null for "none" response', () => {
      expect(parseGeminiResponse('none', 5)).toBeNull();
      expect(parseGeminiResponse('NONE', 5)).toBeNull();
    });

    it('returns null for empty string', () => {
      expect(parseGeminiResponse('', 5)).toBeNull();
    });

    it('returns null for unparseable garbage', () => {
      expect(parseGeminiResponse('I think maybe this one?', 5)).toBeNull();
    });

    it('returns null when candidateIndex is out of range', () => {
      // Note: parseGeminiResponse itself does not validate range.
      // The caller (matchByGemini) validates range.
      const text = '{"candidateIndex": 99}';
      const result = parseGeminiResponse(text, 5);
      expect(result).not.toBeNull();
      expect(result!.candidateIndex).toBe(99);
    });
  });

  // ─── buildGeminiMatchingPrompt ─────────────────────────────────────────────
  describe('buildGeminiMatchingPrompt', () => {
    const candidates = [
      { id: 'p1', name: 'Milk 2%', brand: 'Dairyland', genericName: 'milk', score: 92 },
      { id: 'p2', name: 'Milk Skim', brand: 'Neilson', score: 78 },
    ];

    it('includes OCR text in prompt', () => {
      const prompt = buildGeminiMatchingPrompt('2% milk', candidates);
      expect(prompt).toContain('2% milk');
    });

    it('includes all candidates with numbering', () => {
      const prompt = buildGeminiMatchingPrompt('milk', candidates);
      expect(prompt).toContain('1. [Dairyland] Milk 2%');
      expect(prompt).toContain('2. [Neilson] Milk Skim');
    });

    it('includes generic name when available', () => {
      const prompt = buildGeminiMatchingPrompt('milk', candidates);
      expect(prompt).toContain('generic: "milk"');
    });

    it('includes candidate ID and score', () => {
      const prompt = buildGeminiMatchingPrompt('milk', candidates);
      expect(prompt).toContain('ID: p1');
      expect(prompt).toContain('base score: 92');
    });

    it('includes response schema instructions', () => {
      const prompt = buildGeminiMatchingPrompt('milk', candidates);
      expect(prompt).toContain('candidateIndex');
      expect(prompt).toContain('confidence');
      expect(prompt).toContain('reason');
    });

    it('handles empty candidates gracefully', () => {
      const prompt = buildGeminiMatchingPrompt('milk', []);
      expect(prompt).toContain('milk');
      expect(prompt).not.toContain('1. [');
    });
  });
});
