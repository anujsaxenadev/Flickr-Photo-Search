import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['services/*/src/**/*.test.ts', 'packages/*/src/**/*.test.ts', 'frontend/src/**/*.test.ts'],
    environment: 'node',
    reporters: 'default',
  },
});
