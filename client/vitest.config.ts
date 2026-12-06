import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    // AS-13a: HOME is a temp folder and the event / trace addresses are off (scripts/vitest-seal-*.ts).
    globalSetup: ['../scripts/vitest-seal-global.ts'],
    setupFiles: ['../scripts/vitest-seal-setup.ts', './src/test/setup.ts'],
    testTimeout: 10000,
    hookTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      thresholds: {
        lines: 28,
        functions: 15,
        branches: 25,
      },
    },
  },
});
