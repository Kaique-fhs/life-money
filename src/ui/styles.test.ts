/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/ui/styles.css', 'utf-8');


function token(name: string): string {
  const m = css.match(new RegExp(`${name}: *(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`token ${name} não definido em styles.css`);
  return m[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// [texto, fundo]: todos precisam de contraste AA (>= 4,5:1) para texto normal.
const PARES: [string, string][] = [
  ['--verde-sobre-claro', '--card'],
  ['--vermelho-sobre-claro', '--card'],
  ['--texto-suave', '--card'],
  ['--texto', '--card'],
  ['--cartao-resolvido', '--card'],
  ['--verde-sobre-escuro', '--painel'],
  ['--vermelho-sobre-escuro', '--painel'],
  ['--amarelo', '--painel'],
  ['--aviso-texto', '--aviso-fundo'],
  ['--texto', '--amarelo'],
  ['--tab-texto', '--painel'],
  ['--tab-ativa', '--painel'],
];

describe('estilos: contraste AA e alvos de toque', () => {
  it.each(PARES)('%s sobre %s tem contraste >= 4,5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });
  it('aba inativa não usa opacidade para esmaecer o texto', () => {
    expect(css).not.toMatch(/aria-selected='false'\][^}]*opacity/);
  });
  it('forma de pagamento não escolhida tem aparência própria e alvo de 44px', () => {
    expect(css).toMatch(/\.escolha-pagamento \.btn\[aria-pressed='false'\]\s*\{[^}]*var\(--texto-suave\)/);
    expect(css).toMatch(/\.escolha-pagamento \.btn\s*\{[^}]*min-height:\s*44px/);
  });
  it('cartão resolvido usa cor de texto própria, sem opacidade', () => {
    expect(css).toMatch(/\.cartao\.resolvido\s*\{[^}]*var\(--cartao-resolvido\)/);
    expect(css).not.toMatch(/\.cartao[^{]*\{[^}]*opacity/);
  });
  it('seguro não contratado tem aparência própria', () => {
    expect(css).toMatch(/\.lista-seguros \.btn\[aria-pressed='false'\]\s*\{[^}]*var\(--texto-suave\)/);
  });
  it('labels de checkbox têm alvo de toque de 44px e inputs de cartão usam esquema claro', () => {
    expect(css).toMatch(/\.card label\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.card input[^{]*\{[^}]*color-scheme:\s*light/);
  });
  it('foco visível com contorno amarelo', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:[^;}]*var\(--amarelo\)/);
  });
  it('body não estoura a largura e tem overflow-x escondido', () => {
    expect(css).toMatch(/body\s*\{[^}]*max-width:\s*100%/);
    expect(css).toMatch(/body\s*\{[^}]*overflow-x:\s*hidden/);
  });
  it('sem transições com prefers-reduced-motion', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*transition:\s*none/);
  });
  it('fundo urbano é fixo, discreto e vem de public/fundo-cidade.svg', () => {
    expect(css).toMatch(/body::before\s*\{[^}]*fundo-cidade\.svg/);
    expect(css).toMatch(/body::before\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/body::before\s*\{[^}]*opacity:\s*0?\.[0-9]+/);
    expect(css).toMatch(/body::before\s*\{[^}]*pointer-events:\s*none/);
  });
  it('abas: 5 cabem em 360px (flex 1, min-width 0, texto pequeno)', () => {
    expect(css).toMatch(/\.tabbar button\s*\{[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.tabbar button\s*\{[^}]*flex-direction:\s*column/);
  });
  it('valores quebram linha em vez de estourar', () => {
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
    expect(css).toMatch(/clamp\(/);
  });
});
