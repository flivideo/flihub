import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    // AS-13a: HOME is a temp folder and the event / trace addresses are off (scripts/vitest-seal-*.ts).
    globalSetup: ['../scripts/vitest-seal-global.ts'],
    setupFiles: ['../scripts/vitest-seal-setup.ts'],
    testTimeout: 10000,
    hookTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      thresholds: {
        lines: 27,
        functions: 20,
        branches: 18,
      },
    },
  },
});
