import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the site at https://<user>.github.io/mental-maths/.
  // If the repo is renamed, change this to match.
  base: '/mental-maths/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
