import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base: the build works from any sub-path (GitHub Pages, a CDN folder, file preview).
  base: './',
  plugins: [react()],
  build: { target: 'es2022' },
  test: {
    // Pure domain tests run in Node; component tests opt into jsdom per file.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
