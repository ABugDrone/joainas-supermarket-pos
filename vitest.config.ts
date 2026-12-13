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
    // Use the default pool. The threads variant intermittently fails to start
    // workers on this Windows workspace.
    testTimeout: 20000,
    hookTimeout: 20000,
  },
  esbuild: {
    jsx: 'automatic',
  },
})