import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiTarget = process.env.VITE_API_BASE_URL?.startsWith('http')
  ? new URL(process.env.VITE_API_BASE_URL).origin
  : 'http://127.0.0.1:5000';

const browserProcessShim = {
  name: 'browser-process-env-shim',
  transformIndexHtml() {
    return [
      {
        tag: 'script',
        children: 'window.process = window.process || { env: {} };',
        injectTo: 'head-prepend',
      },
    ];
  },
};

export default defineConfig({
  plugins: [react(), browserProcessShim],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
