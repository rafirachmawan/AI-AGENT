import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@shared': path.resolve(import.meta.dirname, 'shared'),
    },
  },
  server: {
    port: 5173,
    watch: {
      ignored: ['**/workspace/**', '**/data/**'],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', () => {
            // Suppress transient startup/restart proxy noise
          });
        },
      },
      '/ws': {
        target: 'ws://127.0.0.1:3001',
        ws: true,
        configure: (proxy) => {
          proxy.on('error', () => {
            // Suppress transient WebSocket proxy ECONNREFUSED/ECONNABORTED during restarts
          });
          proxy.on('proxyReqWs', (_proxyReq, _req, socket) => {
            socket.on('error', () => {
              // Prevent unhandled socket errors from crashing or spamming logs
            });
          });
        },
      },
    },
  },
});
