import { describe, it, expect } from 'vitest';
import { encrypt, decrypt } from '@/lib/auth';

describe('auth', () => {
  // NOTE: JWT_SECRET must be set in the test environment.
  // Vitest loads .env.local automatically if present.

  describe('encrypt / decrypt round-trip', () => {
    it('encrypts and decrypts a payload', async () => {
      const payload = { userId: 'device-123', role: 'user' };
      const token = await encrypt(payload);
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(20);

      const decrypted = await decrypt(token);
      expect(decrypted.userId).toBe('device-123');
      expect(decrypted.role).toBe('user');
    });

    it('includes issued-at and expiration claims', async () => {
      const payload = { userId: 'test' };
      const token = await encrypt(payload);
      const decrypted = await decrypt(token);
      expect(decrypted.iat).toBeDefined();
      expect(decrypted.exp).toBeDefined();
      expect(decrypted.exp).toBeGreaterThan(decrypted.iat as number);
    });

    it('throws on tampered token', async () => {
      const token = await encrypt({ userId: 'test' });
      const tampered = token.slice(0, -5) + 'xxxxx';
      await expect(decrypt(tampered)).rejects.toThrow();
    });

    it('throws on invalid token string', async () => {
      await expect(decrypt('not-a-valid-jwt')).rejects.toThrow();
    });

    it('preserves additional custom claims', async () => {
      const payload = { userId: 'u1', storeId: 's1', customFlag: true };
      const token = await encrypt(payload);
      const decrypted = await decrypt(token);
      expect(decrypted.storeId).toBe('s1');
      expect(decrypted.customFlag).toBe(true);
    });
  });
});
