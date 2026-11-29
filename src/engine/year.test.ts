import { describe, expect, it } from 'vitest';
import { brl } from './money';
import { newGame } from './state';
import type { GameState } from './types';
import { annualDebtPayments, endYear, openYear, startGame } from './year';

describe('ciclo do ano', () => {
  it('primeiro ano aos 18 sem renda não gera dívida', () => {
    const s = startGame('Ana', '👩', 99);
    expect(s.cash).toBe(0);
    expect(s.currentYear).toEqual([]);
    expect(endYear(s).gameOver).toBeNull();
  });
  it('fim do ano avança idade e gera relatório', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000) });
    expect(s.age).toBe(19); expect(s.year).toBe(2);
    expect(s.lastReport!.age).toBe(18);
    expect(s.lastReport!.happiness).toContainEqual({ label: 'Sem lazer no ano', delta: -5 });
    expect(s.priceIndex).toBeCloseTo(1.045);
  });
  it('conta negativa dentro de limite zero leva à falência sem bens', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: -brl(1000) });
    expect(s.gameOver).toEqual({ reason: 'falencia', age: 18 });
    expect(s.log[s.log.length - 1].text).toBe('Fim: falência aos 18 anos.');
  });
  it('venda forçada do carro evita falência', () => {
    const base = startGame('Ana', '👩', 99);
    const s = endYear({ ...base, cash: -brl(10000), car: { tier: 'popular', value: 7500000 } });
    expect(s.gameOver).toBeNull(); expect(s.car).toBeNull();
    expect(s.lastReport!.money).toContainEqual({ label: 'Venda forçada: carro', amount: 7500000 });
  });
  it('dois anos seguidos de esgotamento encerram o jogo', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40, burnoutStreak: 1 });
    expect(s.gameOver?.reason).toBe('esgotamento');
  });
  it('primeiro ano de esgotamento aplica penalidade e segue o jogo', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40 });
    expect(s.gameOver).toBeNull();
    expect(s.burnoutStreak).toBe(1);
    expect(s.burnoutPenalty).toBe(true);
    expect(s.lastReport!.events).toContain('Esgotamento: afastado do trabalho, salário −30% no próximo ano.');
  });
  it('morte por saúde 0', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(100000), health: 1 });
    expect(s.gameOver).toEqual({ reason: 'morte', age: 18 });
  });
  it('endYear é idempotente após gameOver', () => {
    const over = { ...startGame('A', 'x', 1), gameOver: { reason: 'morte', age: 80 } } as GameState;
    expect(endYear(over)).toBe(over);
  });
  it('endYear não muta o estado de entrada', () => {
    const base = { ...startGame('A', 'x', 5), cash: brl(5000) };
    const snap = JSON.stringify(base);
    endYear(base);
    expect(JSON.stringify(base)).toBe(snap);
  });
  it('mesma semente, mesmo resultado', () => {
    const a = endYear({ ...startGame('A', 'x', 5), cash: brl(5000) });
    const b = endYear({ ...startGame('A', 'x', 5), cash: brl(5000) });
    expect(a).toEqual(b);
  });
  it('FIES entra na carência e não sai da conta', () => {
    const study = { courseId: 'computacao', mode: 'particular', fies: true, partTime: false, yearsDone: 0, yearsTotal: 4 } as const;
    const s = openYear({ ...newGame('A', 'x', 1), year: 2, career: { ...newGame('A', 'x', 1).career, study } } as GameState);
    expect(s.debts[0]).toMatchObject({ kind: 'fies', carencia: true, principal: Math.round(150000 * 12 * 1.045) });
    expect(s.cash).toBe(0);
  });
  it('parcela da dívida abate o principal pelos juros do ano', () => {
    const debt = { id: 'fies', kind: 'fies', label: 'FIES', principal: 1000000, annualRate: 0.1, yearsLeft: 3, annualPayment: 400000, carencia: false } as const;
    const s = openYear({ ...newGame('A', 'x', 1), year: 2, cash: brl(10000), debts: [debt] });
    expect(s.currentYear).toContainEqual({ label: 'Parcela: FIES', amount: -400000 });
    expect(s.debts[0]).toMatchObject({ principal: 1000000 - (400000 - 100000), yearsLeft: 2 });
    expect(annualDebtPayments(s)).toBe(400000);
  });
  it('dívida quitada é removida', () => {
    const debt = { id: 'fies', kind: 'fies', label: 'FIES', principal: 400000, annualRate: 0.1, yearsLeft: 1, annualPayment: 440000, carencia: false } as const;
    const s = openYear({ ...newGame('A', 'x', 1), year: 2, cash: brl(10000), debts: [debt] });
    expect(s.debts).toEqual([]);
  });
  it('FIES sai da carência na formatura', () => {
    const study = { courseId: 'computacao', mode: 'particular', fies: true, partTime: false, yearsDone: 3, yearsTotal: 4 } as const;
    const base = startGame('A', 'x', 1);
    const debt = { id: 'fies', kind: 'fies', label: 'FIES', principal: 2000000, annualRate: 0.034, yearsLeft: 10, annualPayment: 0, carencia: true } as const;
    const s = endYear({ ...base, cash: brl(100000), career: { ...base.career, study }, debts: [debt] });
    expect(s.career.study).toBeNull();
    expect(s.debts[0].carencia).toBe(false);
    expect(s.debts[0].yearsLeft).toBe(9); // 10 na formatura, -1 na parcela já cobrada na abertura do ano seguinte
    expect(s.debts[0].annualPayment).toBeGreaterThan(0);
  });
});
