import { join } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['html', 'text-summary'],
      branchCoverage: true,
    },
    restoreMocks: true,
  },
  resolve: {
    alias: {
      '@': join(__dirname, './platform')
    }
  }
});