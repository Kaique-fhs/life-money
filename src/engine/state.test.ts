import { describe, expect, it } from 'vitest';
import { rngFrom } from './rng';
import { brl } from './money';
import { newGame, netWorth, price } from './state';
import type { GameState } from './types';

describe('state', () => {
  it('newGame começa igual para todos', () => {
    const s = newGame('Ana', '👩', 123);
    expect(s).toMatchObject({ age: 17, year: 1, cash: 0, happiness: 100, health: 90, housing: { kind: 'pais' }, car: null, gameOver: null });
    expect(s.career.current).toBeNull();
    expect(s.log[0].text).toBe('Você tem 17 anos e está no 3º ano do ensino médio.');
  });
  it('newGame guarda o estado inicial do rng da semente', () => {
    expect(newGame('A', 'x', 123).rngState).toBe(rngFrom(123).state());
  });
  it('netWorth soma bens e desconta dívidas', () => {
    const s = { ...newGame('A', 'x', 1), cash: 1000, car: { tier: 'popular', value: 5000 }, housing: { kind: 'propria', tier: 'economica', value: 20000, cost: 20000 },
      debts: [{ id: 'f', kind: 'fies', label: 'FIES', principal: 7000, annualRate: 0.034, yearsLeft: 10, annualPayment: 800, carencia: false, system: 'price' }] } as GameState;
    expect(netWorth(s)).toBe(19000);
  });
  it('price aplica inflação acumulada', () => {
    const s = { ...newGame('A', 'x', 1), priceIndex: 1.045 };
    expect(price(100000, s)).toBe(104500);
  });
  it('novo jogo tem banco zerado, versão 5 e defaults do Plano 3', () => {
    const s = newGame('A', 'x', 1);
    expect(s.version).toBe(6);
    expect(s.economy.current).toEqual({ year: 1, ipca: 0.045, selic: 0.12, phase: 'normal' });
    expect(s.economy.history).toEqual([]);
    expect(s.investments).toEqual({});
    expect(s.rentals).toEqual([]);
    expect(s.market.index.cdb).toEqual([100]);
    expect(s.market.lastReturn).toEqual({});
    expect(s.retired).toBe(false);
    expect(s.inss).toEqual({ years: 0, sumRealGross: 0 });
    expect(s.netWorthHistory).toEqual([]);
    expect(s.bank).toEqual({ overdraftRate: 0.08, overdraftFraction: 0.5, cardFactor: 1, cardInvoice: 0, cardLines: [], revolving: 0, nextDebtId: 1 });
  });
  it('netWorth desconta fatura e rotativo', () => {
    const s = { ...newGame('A', 'x', 1), cash: brl(1000) };
    expect(netWorth({ ...s, bank: { ...s.bank, cardInvoice: brl(300), revolving: brl(200) } })).toBe(brl(500));
  });
});
