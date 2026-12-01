/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // API_PROXY_TARGET lets the browser tests point the UI at their own throwaway API server
        target: process.env.API_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  test: {
    // Vitest: unit tests only (Playwright browser tests live in /e2e)
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
