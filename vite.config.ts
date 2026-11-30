import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { pwaOptions } from './src/pwaConfig.ts'

// https://vite.dev/config/
// No build, o jogo fica em https://kaique-fhs.github.io/life-money/; no dev, na raiz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/life-money/' : '/',
  plugins: [react(), VitePWA(pwaOptions)],
  test: { environment: 'jsdom', setupFiles: './src/setupTests.ts', globals: true, exclude: ['**/node_modules/**', '**/dist/**', '.worktrees/**'] },
}))
