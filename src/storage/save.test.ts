import { beforeEach, describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../engine/types';
import { defaultEnem, defaultEvents, defaultFamily } from '../engine/state';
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
  it('migra save da versão 1 até a 6 sem perder dados', () => {
    const v2 = startGame('Ana', '👩', 7);
    const { insurance: _ins, events: _ev, family: _f, bank: _bank, economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v2;
    const v1 = { ...resto, version: 1, debts: [{ id: 'fies', kind: 'fies', label: 'FIES', principal: 100, annualRate: 0.065, yearsLeft: 10, annualPayment: 0, carencia: true }] };
    const m = migrate(JSON.parse(JSON.stringify(v1)));
    expect(m?.version).toBe(6);
    expect(m?.family).toEqual(defaultFamily());
    expect(m?.economy.current.selic).toBe(0.12);
    expect(m?.bank.cardInvoice).toBe(0);
    expect(m?.debts[0].system).toBe('price');
    expect(m?.cash).toBe(v2.cash);
    expect(m?.rngState).toBe(v2.rngState);
  });
  it('migra save da versão 2 até a 6', () => {
    const v3 = startGame('Ana', '👩', 7);
    const { insurance: _ins, events: _ev, family: _f, economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v3;
    const m = migrate(JSON.parse(JSON.stringify({ ...resto, version: 2 })));
    expect(m?.version).toBe(6);
    expect(m?.family).toEqual(defaultFamily());
    expect(m?.economy.current.selic).toBe(0.12);
    expect(m?.investments).toEqual({});
    expect(m?.market.index.cdb).toEqual([100]);
    expect(m?.cash).toBe(v3.cash);
    expect(m?.rngState).toBe(v3.rngState);
  });
  it('migra a casa própria da versão 2 com cost igual ao valor', () => {
    const v3 = startGame('Ana', '👩', 7);
    const { insurance: _ins, events: _ev, family: _f, economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v3;
    const v2 = { ...resto, version: 2, housing: { kind: 'propria', tier: 'padrao', value: 123 } };
    expect(migrate(JSON.parse(JSON.stringify(v2)))?.housing).toEqual({ kind: 'propria', tier: 'padrao', value: 123, cost: 123 });
  });
  it('migra v3 para v6', () => {
    const s = startGame('Ana', '👩', 7);
    const { insurance: _ins, events: _ev, family: _f, ...resto } = s;
    const m = migrate(JSON.parse(JSON.stringify({ ...resto, version: 3 })));
    // events nasce do rngState atual do save (não da semente do novo jogo)
    expect(m).toEqual({ ...s, version: 6, family: defaultFamily(), events: defaultEvents(((s.rngState ^ 0x85ebca6b) >>> 0)) });
    expect(m?.cash).toBe(s.cash);
    expect(m?.rngState).toBe(s.rngState);
  });
  it('migra v4 para v5', () => {
    const s = startGame('Ana', '👩', 7);
    const { insurance: _ins, events: _ev, ...resto } = s;
    const m = migrate(JSON.parse(JSON.stringify({ ...resto, version: 4 })));
    expect(m?.version).toBe(6);
    expect(m?.insurance).toEqual({ saude: false, auto: false, residencial: false, vida: false });
    expect(m?.events.rngState).toBe(((s.rngState ^ 0x85ebca6b) >>> 0));
    expect(m?.cash).toBe(s.cash);
    expect(m?.rngState).toBe(s.rngState);
  });
  it('migrate recusa v5 sem insurance ou events', () => {
    const { insurance: _i, ...semSeguro } = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(semSeguro)))).toBeNull();
    const { events: _e, ...semEventos } = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(semEventos)))).toBeNull();
  });
  it('migrate aceita v5 válido sem mudar nada', () => {
    const s = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('migrate recusa v5 sem economy, market ou family', () => {
    const { economy: _e, ...semEconomy } = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(semEconomy)))).toBeNull();
    const { family: _f, ...semFamily } = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify(semFamily)))).toBeNull();
  });
  it('save v6 continua carregando', () => {
    // partida do Plano 5 (versão 5, com seguros e eventos) jogada alguns anos e gravada como JSON.
    let s = startGame('Ana', '👩', 7);
    for (let i = 0; i < 3; i++) s = endYear(s);
    expect(s.version).toBe(SAVE_VERSION);
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    expect(loadGame()).toEqual(s);
  });
  it('migra v5 para v6 acrescentando o ENEM vazio', () => {
    const s = startGame('Ana', '👩', 7);
    const { enem: _enem, ...career } = s.career;
    const m = migrate(JSON.parse(JSON.stringify({ ...s, version: 5, career })));
    expect(m?.version).toBe(6);
    expect(m?.career.enem).toEqual(defaultEnem());
    expect(m?.cash).toBe(s.cash);
    expect(m?.rngState).toBe(s.rngState);
  });
  it('migra v5 com vestibular marcado para a inscrição no ENEM', () => {
    const s = startGame('Ana', '👩', 7);
    const { enem: _enem, ...resto } = s.career;
    const career = { ...resto, pendingVestibular: { courseId: 'medicina', cursinho: true, partTime: false } };
    const m = migrate(JSON.parse(JSON.stringify({ ...s, version: 5, career })));
    expect(m?.version).toBe(6);
    expect(m?.career.enem.inscrito).toEqual({ cursinho: true });
    expect(m?.career).not.toHaveProperty('pendingVestibular');
  });
  it('migrate recusa v5 com career inválido', () => {
    const s = startGame('Ana', '👩', 7);
    expect(migrate(JSON.parse(JSON.stringify({ ...s, version: 5, career: null })))).toBeNull();
  });
  it('migrate recusa versão desconhecida', () => {
    expect(migrate({ version: 7 })).toBeNull();
    expect(migrate({ version: 1 })).toBeNull();
  });
});
