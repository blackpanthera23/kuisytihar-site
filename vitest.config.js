import { defineConfig, configDefaults } from 'vitest/config';

// Vitest reads this file instead of vite.config.js, so the multi-page build
// inputs there do not affect tests.
//
// Test files live in tests/ or in a __tests__/ folder next to the module they
// test (audits/, scripts/, src/ or the project root). The extra excludes keep
// build output, backups, design variants and spec files out of every run.
export default defineConfig({
  test: {
    include: [
      'tests/**/*.test.js',
      '__tests__/**/*.test.js',
      'audits/**/*.test.js',
      'scripts/**/*.test.js',
      'src/**/*.test.js',
    ],
    exclude: [
      ...configDefaults.exclude,
      'dist/**',
      '.backups/**',
      'variants/**',
      '.kiro/**',
    ],
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
  },
});
