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
  it('migra save da versão 1 até a 3 sem perder dados', () => {
    const v2 = startGame('Ana', '👩', 7);
    const { bank: _bank, economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v2;
    const v1 = { ...resto, version: 1, debts: [{ id: 'fies', kind: 'fies', label: 'FIES', principal: 100, annualRate: 0.065, yearsLeft: 10, annualPayment: 0, carencia: true }] };
    const m = migrate(JSON.parse(JSON.stringify(v1)));
    expect(m?.version).toBe(3);
    expect(m?.economy.current.selic).toBe(0.12);
    expect(m?.bank.cardInvoice).toBe(0);
    expect(m?.debts[0].system).toBe('price');
    expect(m?.cash).toBe(v2.cash);
    expect(m?.rngState).toBe(v2.rngState);
  });
  it('migra save da versão 2 para a 3', () => {
    const v3 = startGame('Ana', '👩', 7);
    const { economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v3;
    const m = migrate(JSON.parse(JSON.stringify({ ...resto, version: 2 })));
    expect(m?.version).toBe(3);
    expect(m?.economy.current.selic).toBe(0.12);
    expect(m?.investments).toEqual({});
    expect(m?.market.index.cdb).toEqual([100]);
    expect(m?.cash).toBe(v3.cash);
    expect(m?.rngState).toBe(v3.rngState);
  });
  it('migra a casa própria da versão 2 com cost igual ao valor', () => {
    const v3 = startGame('Ana', '👩', 7);
    const { economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v3;
    const v2 = { ...resto, version: 2, housing: { kind: 'propria', tier: 'padrao', value: 123 } };
    expect(migrate(JSON.parse(JSON.stringify(v2)))?.housing).toEqual({ kind: 'propria', tier: 'padrao', value: 123, cost: 123 });
  });
  it('migrate aceita v3 válido sem mudar nada', () => {
    const s = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('migrate recusa v3 sem economy ou market', () => {
    const { economy: _e, ...semEconomy } = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(semEconomy)))).toBeNull();
  });
  it('migrate recusa versão desconhecida', () => {
    expect(migrate({ version: 4 })).toBeNull();
    expect(migrate({ version: 1 })).toBeNull();
  });
});
