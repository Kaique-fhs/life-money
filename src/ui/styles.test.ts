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
  ['--texto', '--card'],
  ['--texto', '--superficie'],
  ['--texto-suave', '--card'],
  ['--texto-suave', '--superficie'],
  ['--verde', '--card'],
  ['--verde', '--superficie'],
  ['--vermelho', '--card'],
  ['--vermelho', '--superficie'],
  ['--cartao-resolvido', '--card'],
  ['--cartao-resolvido', '--superficie'],
  ['--amarelo', '--painel'],
  ['--tab-texto', '--painel'],
  ['--tab-ativa', '--painel'],
  ['--verde', '--painel'],
  ['--vermelho', '--painel'],
  ['--texto-sobre-amarelo', '--amarelo'],
  ['--aviso-texto', '--aviso-fundo'],
  ['--texto', '--opcao-fundo'],
  ['--texto-sobre-amarelo', '--verde'],
  ['--amarelo', '--superficie'],
];

describe('estilos: contraste AA e alvos de toque', () => {
  it.each(PARES)('%s sobre %s tem contraste >= 4,5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });
  it('branco sobre o azul do seletor tem contraste >= 4,5:1', () => {
    expect(contrast('#FFFFFF', token('--azul'))).toBeGreaterThanOrEqual(4.5);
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
  it('labels de checkbox têm alvo de toque de 44px e inputs de cartão usam esquema escuro', () => {
    expect(css).toMatch(/\.card label\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.card (input|select)[^{]*\{[^}]*color-scheme:\s*dark/);
  });
  it('campos têm 48px e borda de superfície', () => {
    expect(css).toMatch(/\.card input[^{]*\{[^}]*min-height:\s*48px/);
    expect(css).toMatch(/\.card input[^{]*\{[^}]*border:[^;}]*var\(--superficie-borda\)/);
  });
  it('botão principal afunda ao apertar', () => {
    expect(css).toMatch(/\.btn:active\s*\{[^}]*translateY\(/);
    expect(css).toMatch(/\.btn\s*\{[^}]*box-shadow:[^;]*var\(--amarelo-sombra\)/);
  });
  it('texto sobre amarelo usa o token próprio', () => {
    expect(css).toMatch(/\.abas \[role='tab'\]\[aria-selected='true'\]\s*\{[^}]*var\(--texto-sobre-amarelo\)/);
    expect(css).toMatch(/\.btn\s*\{[^}]*var\(--texto-sobre-amarelo\)/);
    expect(css).toMatch(/\.selo\s*\{[^}]*var\(--texto-sobre-amarelo\)/);
    expect(css).toMatch(/\.faixa\s*\{[^}]*var\(--texto-sobre-amarelo\)/);
    // toda regra com fundo amarelo traz a cor de texto própria
    const regras = [...css.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);
    for (const r of regras.filter((x) => /background:\s*var\(--amarelo\)/.test(x))) {
      expect(r).toMatch(/color:\s*var\(--texto-sobre-amarelo\)/);
    }
  });
  it('ícone da seção fica visível: fundo de superfície com borda amarela', () => {
    expect(css).toMatch(/\.secao-icone\s*\{[^}]*background:\s*var\(--superficie\)[^}]*border:\s*2px solid var\(--amarelo\)/);
  });
  it('chip e label de curso com alvo de 44px', () => {
    expect(css).toMatch(/\.chip\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.curso label\s*\{[^}]*min-height:\s*44px/);
  });
  it('tópico da virada do ano tem alvo de toque de 44px e selos legíveis', () => {
    expect(css).toMatch(/\.topico-cab\s*\{[^}]*min-height:\s*4[48]px/);
    expect(css).toMatch(/\.selo\.selo-bom\s*\{[^}]*var\(--verde\)[^}]*var\(--texto-sobre-amarelo\)/);
    expect(css).toMatch(/\.selo\.selo-ruim\s*\{[^}]*var\(--aviso-fundo\)[^}]*var\(--aviso-texto\)/);
  });
  it('radio do seletor com 44px', () => {
    expect(css).toMatch(/\.seletor \[role='radio'\]\s*\{[^}]*min-height:\s*44px/);
  });
  it('sem superfície branca nem texto escuro fixo', () => {
    expect(css).not.toMatch(/background:\s*#fff(fff)?\b/i);
    expect(css).not.toMatch(/#1E2430/i);
  });
  it('fontes: Nunito no corpo e Baloo 2 nos botões', () => {
    expect(css).toMatch(/body\s*\{[^}]*font-family:\s*'Nunito'/);
    expect(css).toMatch(/\.btn\s*\{[^}]*'Baloo 2'/);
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

describe('classes do bloco Virada do ano', () => {
  it('não existe regra .destaque solta: só .numero.destaque (outra tela usa essa classe)', () => {
    const soltas = css.match(/(?<!\.numero)\.destaque(?![\w-])/g) ?? [];
    expect(soltas).toEqual([]);
    expect(css).toMatch(/\.numero\.destaque/);
  });
});
