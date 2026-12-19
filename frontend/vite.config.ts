import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/** Ensure the base path starts and ends with a slash, e.g. `Flickr-Photo-Search` -> `/Flickr-Photo-Search/`. */
function normalizeBase(base: string | undefined): string {
  const trimmed = (base ?? '').trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const base = normalizeBase(env.VITE_BASE_PATH ?? process.env.VITE_BASE_PATH);

  return {
    base,
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: {
        '/api': {
          target: process.env.GATEWAY_URL ?? 'http://127.0.0.1:4000',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: true,
    },
  };
});
