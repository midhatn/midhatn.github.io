import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps the build portable: works at midhatn.github.io/ and at any
// project-page subpath without changing a line of config.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    // ES2017 keeps the shipped bundle parseable on older Smart-TV browsers (Chromium 68/69,
    // Safari 11+) while still allowing dynamic import() for lazy Three.js chunks.
    target: 'es2017',
    cssTarget: 'chrome61',
    chunkSizeWarningLimit: 1600,
    assetsInlineLimit: 0,
  },
});
