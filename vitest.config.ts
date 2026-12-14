/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Limited thread workers start reliably on this Windows workspace.
    pool: 'threads',
    maxWorkers: 2,
    testTimeout: 20000,
    hookTimeout: 20000,
  },
  esbuild: {
    jsx: 'automatic',
  },
})