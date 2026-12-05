import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['pipeline/test/**/*.test.ts', 'site/test/**/*.test.ts'],
    testTimeout: 60_000,
  },
});
