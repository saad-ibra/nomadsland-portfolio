import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  return {
    plugins: [react()],
    server: {
      host: true,
      port: 3000,
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: true,
    },
    build: {
      sourcemap: !isProd,
      minify: isProd,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          nomadsland: resolve(__dirname, 'nomadsland/index.html'),
          blogs: resolve(__dirname, 'blogs/index.html'),
          contact: resolve(__dirname, 'contact/index.html'),
          relatrix: resolve(__dirname, 'relatrix/index.html'),
        },
      },
    },
  };
});
