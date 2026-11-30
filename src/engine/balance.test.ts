import { describe, expect, it } from 'vitest';
import { playYear, type Estrategia } from './bot';
import type { GameOverReason, GameState } from './types';
import { startGame } from './year';

const PARTIDAS = 100;
// Trava de segurança: a morte natural encerra bem antes disso.
const IDADE_LIMITE = 130;

interface Partida { seed: number; reason: GameOverReason | null; age: number; fiAge: number | null }

function jogar(seed: number, e?: Estrategia): Partida {
  let s: GameState = startGame('Bot', 'x', seed);
  while (!s.gameOver && s.age < IDADE_LIMITE) s = playYear(s, e);
  return { seed, reason: s.gameOver?.reason ?? null, age: s.gameOver?.age ?? s.age, fiAge: s.fiAge };
}

const mediana = (xs: number[]): number => {
  const o = [...xs].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};

function resumo(ps: Partida[]) {
  const frac = (f: (p: Partida) => boolean): number => ps.filter(f).length / ps.length;
  return {
    medianaIdadeFinal: mediana(ps.map((p) => p.age)),
    falencia18a25: frac((p) => p.reason === 'falencia' && p.age <= 25),
    esgotamentoAntes41: frac((p) => p.reason === 'esgotamento' && p.age < 41),
    independencia: frac((p) => p.fiAge !== null),
    morte: frac((p) => p.reason === 'morte'),
    falencia: frac((p) => p.reason === 'falencia'),
    esgotamento: frac((p) => p.reason === 'esgotamento'),
    medianaIdadeFi: mediana(ps.filter((p) => p.fiAge !== null).map((p) => p.fiAge!)),
  };
}

describe('bot (jogador razoável)', () => {
  it('é determinístico: a mesma semente dá a mesma partida', () => {
    expect(jogar(7)).toEqual(jogar(7));
  });
  it('com a semente 7 o bot faz o ENEM até os 25 anos', () => {
    let s: GameState = startGame('Bot', 'x', 7);
    let nota: number | null = null;
    while (!s.gameOver && s.age <= 25 && nota === null) {
      s = playYear(s);
      nota = s.career.enem.ultimaNota;
    }
    expect(nota).not.toBeNull();
  });
  it('joga um ano por chamada e não mexe em jogo encerrado', () => {
    const s = startGame('Bot', 'x', 3);
    const next = playYear(s);
    expect(next.age).toBe(18);
    const over = { ...next, gameOver: { reason: 'morte' as const, age: 18 } };
    expect(playYear(over)).toBe(over);
  });
});

describe('balanceamento por simulação', () => {
  it(`${PARTIDAS} partidas até o fim batem as metas`, () => {
    const ps = Array.from({ length: PARTIDAS }, (_, i) => jogar(i + 1));
    const r = resumo(ps);
    console.table(r);
    expect(r.medianaIdadeFinal).toBeGreaterThan(60);
    expect(r.falencia18a25).toBeLessThan(0.05);
    expect(r.esgotamentoAntes41).toBeLessThan(0.15);
    expect(r.independencia).toBeGreaterThanOrEqual(0.1);
    // Teto 0.7 (era 0.6): começar aos 17 e entrar na faculdade aos 18 dá um ano a mais de carreira (ADR-002, adendo).
    expect(r.independencia).toBeLessThanOrEqual(0.7);
  }, 120_000);
});

// Variante só para registro: o mesmo bot estudando em tempo integral (sem renda e sem cheque especial).
// Não há meta aqui; a taxa fica visível no console para acompanhar o risco de falência do estudante.
describe('balanceamento: estudo em tempo integral (registro, sem meta)', () => {
  it(`${PARTIDAS} partidas em tempo integral registram a falência entre 18 e 25 anos`, () => {
    const ps = Array.from({ length: PARTIDAS }, (_, i) => jogar(i + 1, { meioPeriodo: false }));
    const r = resumo(ps);
    console.info(`Tempo integral: falência entre 18 e 25 anos em ${Math.round(r.falencia18a25 * 100)}% das partidas.`);
    console.table(r);
  }, 120_000);
});
