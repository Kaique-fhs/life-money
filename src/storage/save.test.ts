import { beforeEach, describe, expect, it } from 'vitest';
import { endYear, startGame } from '../engine/year';
import { SAVE_KEY, clearGame, loadGame, migrate, saveGame } from './save';

beforeEach(() => localStorage.clear());

describe('save', () => {
  it('save/load preserva rngState e o resultado do fim do ano', () => {
    const s = startGame('Ana', '👩', 77);
    saveGame(s);
    const loaded = loadGame()!;
    expect(loaded).toEqual(s);
    expect(endYear(loaded)).toEqual(endYear(s));
  });
  it('loadGame retorna null para JSON inválido e versão diferente', () => {
    localStorage.setItem(SAVE_KEY, '{quebrado'); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 99 })); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1 })); expect(loadGame()).toBeNull();
  });
  it('loadGame retorna null se ausente ou com forma errada', () => {
    expect(loadGame()).toBeNull();
    const s = startGame('Ana', '👩', 3);
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, log: 'x' })); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, cash: '1' })); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, 'null'); expect(loadGame()).toBeNull();
  });
  it('clearGame apaga o save', () => {
    saveGame(startGame('Ana', '👩', 3));
    clearGame();
    expect(loadGame()).toBeNull();
  });
  it('migra save da versão 1 para a 2 sem perder dados', () => {
    const v2 = startGame('Ana', '👩', 7);
    const { bank: _bank, ...resto } = v2;
    const v1 = { ...resto, version: 1, debts: [{ id: 'fies', kind: 'fies', label: 'FIES', principal: 100, annualRate: 0.065, yearsLeft: 10, annualPayment: 0, carencia: true }] };
    const m = migrate(JSON.parse(JSON.stringify(v1)));
    expect(m?.version).toBe(2);
    expect(m?.bank.cardInvoice).toBe(0);
    expect(m?.debts[0].system).toBe('price');
    expect(m?.cash).toBe(v2.cash);
    expect(m?.rngState).toBe(v2.rngState);
  });
  it('migrate recusa versão desconhecida', () => {
    expect(migrate({ version: 3 })).toBeNull();
    expect(migrate({ version: 1 })).toBeNull();
  });
});
