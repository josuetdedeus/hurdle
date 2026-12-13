import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 20000,
    hookTimeout: 20000,
    maxConcurrency: 4,
    poolOptions: {
      threads: {
        maxThreads: 4,
      },
    },
  },
});
