import { describe, it, expect } from 'vitest';
import { isValidPostalCode, formatPostalCode, calculateDistance } from '@/lib/location';

describe('location utilities', () => {
  // ─── isValidPostalCode ─────────────────────────────────────────────────────
  describe('isValidPostalCode', () => {
    it('accepts valid Canadian postal codes', () => {
      expect(isValidPostalCode('M6H1L9')).toBe(true);
      expect(isValidPostalCode('M6H 1L9')).toBe(true);
      expect(isValidPostalCode('M1B 4S9')).toBe(true);
      expect(isValidPostalCode('K1A 0B1')).toBe(true);
    });

    it('accepts lowercase postal codes', () => {
      expect(isValidPostalCode('m6h1l9')).toBe(true);
      expect(isValidPostalCode('m6h 1l9')).toBe(true);
    });

    it('rejects invalid postal codes', () => {
      expect(isValidPostalCode('12345')).toBe(false);
      expect(isValidPostalCode('M6H')).toBe(false);
      expect(isValidPostalCode('M6H 1L9 1')).toBe(false);
      expect(isValidPostalCode('')).toBe(false);
      expect(isValidPostalCode('M6H-1L9-ABC')).toBe(false);
    });

    it('rejects US ZIP codes', () => {
      expect(isValidPostalCode('90210')).toBe(false);
      expect(isValidPostalCode('90210-1234')).toBe(false);
    });
  });

  // ─── formatPostalCode ──────────────────────────────────────────────────────
  describe('formatPostalCode', () => {
    it('formats unspaced code', () => {
      expect(formatPostalCode('M6H1L9')).toBe('M6H 1L9');
      expect(formatPostalCode('m6h1l9')).toBe('M6H 1L9');
    });

    it('preserves already-formatted code', () => {
      expect(formatPostalCode('M6H 1L9')).toBe('M6H 1L9');
    });

    it('handles hyphen separator', () => {
      expect(formatPostalCode('M6H-1L9')).toBe('M6H 1L9');
    });

    it('returns original for wrong length', () => {
      expect(formatPostalCode('M6H')).toBe('M6H');
      expect(formatPostalCode('M6H1L99')).toBe('M6H1L99');
    });
  });

  // ─── calculateDistance ─────────────────────────────────────────────────────
  describe('calculateDistance', () => {
    it('returns 0 for same point', () => {
      expect(calculateDistance(43.65, -79.38, 43.65, -79.38)).toBe(0);
    });

    it('calculates reasonable distance between Toronto and Ottawa', () => {
      // Toronto ~ 43.65, -79.38 | Ottawa ~ 45.42, -75.70
      const distance = calculateDistance(43.65, -79.38, 45.42, -75.70);
      // Should be roughly 350 km
      expect(distance).toBeGreaterThan(300);
      expect(distance).toBeLessThan(400);
    });

    it('calculates reasonable distance between Toronto and New York', () => {
      // Toronto ~ 43.65, -79.38 | NYC ~ 40.71, -74.01
      const distance = calculateDistance(43.65, -79.38, 40.71, -74.01);
      // Should be roughly 550 km
      expect(distance).toBeGreaterThan(500);
      expect(distance).toBeLessThan(600);
    });

    it('is symmetric', () => {
      const d1 = calculateDistance(0, 0, 10, 10);
      const d2 = calculateDistance(10, 10, 0, 0);
      expect(d1).toBeCloseTo(d2, 5);
    });
  });
});
