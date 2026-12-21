import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Base relativa: o build funciona em qualquer subcaminho (GitHub Pages, CDN ou arquivo local).
  base: './',
  plugins: [react()],
  build: { target: 'es2022' },
  test: {
    // Os testes de domínio rodam em Node; os de componentes pedem jsdom em cada arquivo.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
