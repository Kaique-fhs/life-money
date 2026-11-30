import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { pwaOptions } from './src/pwaConfig.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), VitePWA(pwaOptions)],
  test: { environment: 'jsdom', setupFiles: './src/setupTests.ts', globals: true, exclude: ['**/node_modules/**', '**/dist/**', '.worktrees/**'] },
})
