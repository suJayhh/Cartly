import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: false,
    dir: './tests',
    env: {
      JWT_SECRET: process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests-only',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
