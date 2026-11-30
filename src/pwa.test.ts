import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { pwaOptions } from './pwaConfig'

const raiz = resolve(__dirname, '..')

describe('configuração do PWA', () => {
  it('atualiza sozinho e traz o manifest do Life Money', () => {
    expect(pwaOptions.registerType).toBe('autoUpdate')
    expect(pwaOptions.manifest).toMatchObject({
      name: 'Life Money',
      short_name: 'Life Money',
      lang: 'pt-BR',
      start_url: '.',
      display: 'standalone',
      background_color: '#0F1626',
      theme_color: '#0F1626',
    })
  })

  it('faz precache de svg, png, webmanifest e woff2 para funcionar offline', () => {
    const padroes = pwaOptions.workbox?.globPatterns ?? []
    expect(padroes).toEqual(['**/*.{js,css,html,svg,png,webmanifest,woff2}'])
  })

  it('declara ícones que existem em public/', () => {
    const icones = (pwaOptions.manifest as { icons: { src: string; sizes: string; type: string }[] }).icons
    expect(icones.length).toBeGreaterThanOrEqual(3)
    expect(icones.some((i) => i.sizes === '192x192' && i.type === 'image/png')).toBe(true)
    expect(icones.some((i) => i.sizes === '512x512' && i.type === 'image/png')).toBe(true)
    for (const i of icones) expect(existsSync(resolve(raiz, 'public', i.src))).toBe(true)
  })

  it('index.html tem theme-color, apple-touch-icon e description', () => {
    const html = readFileSync(resolve(raiz, 'index.html'), 'utf8')
    expect(html).toContain('name="theme-color" content="#0F1626"')
    expect(html).toContain('rel="apple-touch-icon"')
    expect(html).toContain('name="description"')
    expect(existsSync(resolve(raiz, 'public/icone-192.png'))).toBe(true)
  })
})
