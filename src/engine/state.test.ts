import { describe, expect, it } from 'vitest';
import { rngFrom } from './rng';
import { newGame, netWorth, price } from './state';
import type { GameState } from './types';

describe('state', () => {
  it('newGame começa igual para todos', () => {
    const s = newGame('Ana', '👩', 123);
    expect(s).toMatchObject({ age: 18, year: 1, cash: 0, happiness: 100, health: 90, housing: { kind: 'pais' }, car: null, gameOver: null });
    expect(s.career.current).toBeNull();
    expect(s.log[0].text).toContain('18 anos');
  });
  it('newGame guarda o estado inicial do rng da semente', () => {
    expect(newGame('A', 'x', 123).rngState).toBe(rngFrom(123).state());
  });
  it('netWorth soma bens e desconta dívidas', () => {
    const s = { ...newGame('A', 'x', 1), cash: 1000, car: { tier: 'popular', value: 5000 }, housing: { kind: 'propria', tier: 'economica', value: 20000 },
      debts: [{ id: 'f', kind: 'fies', label: 'FIES', principal: 7000, annualRate: 0.034, yearsLeft: 10, annualPayment: 800, carencia: false }] } as GameState;
    expect(netWorth(s)).toBe(19000);
  });
  it('price aplica inflação acumulada', () => {
    const s = { ...newGame('A', 'x', 1), priceIndex: 1.045 };
    expect(price(100000, s)).toBe(104500);
  });
});
