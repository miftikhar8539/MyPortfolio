import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { fill } from './render.js';
import vercel from './vercel.json' with { type: 'json' };

// The local preview sends the same security headers as the live site.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value.replace('; upgrade-insecure-requests', '')]));
delete headers['Strict-Transport-Security'];

export default defineConfig({
  plugins: [{ name: 'content', transformIndexHtml: { order: 'pre', handler: fill } }],
  build: {
    assetsDir: 'bundles',
    rollupOptions: { input: { home: resolve(import.meta.dirname, 'index.html'), missing: resolve(import.meta.dirname, '404.html') } },
  },
  preview: { headers },
});
