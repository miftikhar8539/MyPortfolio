import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Strict E: drive workspace configuration — cache and dist stay local inside this repo.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  cacheDir: fileURLToPath(new URL('./.vite', import.meta.url)),
  server: { port: 5173, strictPort: false },
  preview: { port: 4173, strictPort: false },
  build: {
    outDir: 'dist',
    assetsDir: 'bundles',
    emptyOutDir: true,
    sourcemap: false,
  },
});
