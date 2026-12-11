import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  resolve:
    mode === 'preview'
      ? {
          alias: {
            '@forge/bridge': resolve(__dirname, 'src/preview/forgeBridgeShim.ts'),
          },
        }
      : undefined,
  server: {
    fs: {
      allow: ['../..'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
}));
