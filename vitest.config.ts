import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/options/**', 'src/popup/**', 'src/styles/**'],
    },
  },
  resolve: {
    alias: {
      '@':           path.resolve(__dirname, './src'),
      '@shared':     path.resolve(__dirname, './src/shared'),
      '@storage':    path.resolve(__dirname, './src/storage'),
      '@rule-engine': path.resolve(__dirname, './src/rule-engine'),
      '@fuzzy':      path.resolve(__dirname, './src/fuzzy-matching'),
      '@scanner':    path.resolve(__dirname, './src/form-scanner'),
      '@autofill':   path.resolve(__dirname, './src/autofill-engine'),
      '@nav':        path.resolve(__dirname, './src/navigation-engine'),
      '@ocr':        path.resolve(__dirname, './src/ocr'),
    },
  },
});
