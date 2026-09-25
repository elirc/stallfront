import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const source = (name: string) =>
  fileURLToPath(new URL(`../../packages/${name}/src/index.ts`, import.meta.url));
const api = process.env.API_URL ?? 'http://localhost:4100';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@stallfront/contracts': source('contracts'),
      '@stallfront/money': source('money'),
    },
  },
  server: { port: 5170, strictPort: true, proxy: { '/api': api, '/health': api, '/uploads': api } },
});
