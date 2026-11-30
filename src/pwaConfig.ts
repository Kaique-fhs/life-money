import type { VitePWAOptions } from 'vite-plugin-pwa'

// Opções do PWA (importadas por vite.config.ts). Ícones próprios em public/.
export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'autoUpdate',
  manifest: {
    name: 'Life Money',
    short_name: 'Life Money',
    lang: 'pt-BR',
    start_url: '.',
    display: 'standalone',
    background_color: '#0F1626',
    theme_color: '#0F1626',
    icons: [
      { src: 'icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icone-mascara.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
  },
}
