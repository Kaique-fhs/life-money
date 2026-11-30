import { describe, expect, it } from 'vitest';
import { brl } from './money';
import { insuranceAnnualCost, insuranceCostLines, toggleInsurance } from './insurance';
import { sellCar, annualCostLines } from './lifestyle';
import { forcedSale } from './bank';
import { openYear } from './year';
import { defaultFamily, newGame } from './state';
import { comRenda } from './testFixtures';
import type { Child, GameState } from './types';

const filho = (): Child => ({ name: 'Bia', age: 3, school: 'publica', college: 'publica', withEx: false });
const rico = (): GameState => comRenda(brl(1000000));
const lines = (s: GameState) => annualCostLines(s, brl(60000)).filter((l) => l.label.startsWith('Seguro'));

describe('seguros', () => {
  it('novo jogo: versão 5, seguros desligados, fluxo de eventos próprio', () => {
    const s = newGame('A', 'x', 1);
    expect(s.version).toBe(6);
    expect(s.insurance).toEqual({ saude: false, auto: false, residencial: false, vida: false });
    expect(s.events.rngState).not.toBe(s.rngState);
    expect(s.events.rngState).not.toBe(s.economy.rngState);
    expect(s.events).toMatchObject({ cards: [], pendingHealth: [], pendingHappiness: [], rentFactor: 1, collectibles: [] });
  });
  it('plano de saúde custa R$ 450/mês mais R$ 150 por filho em casa', () => {
    const s = newGame('A', 'x', 1);
    expect(insuranceAnnualCost(s, 'saude')).toBe(brl(5400));
    const c = { ...s, family: { ...defaultFamily(), children: [filho(), filho()] } };
    expect(insuranceAnnualCost(c, 'saude')).toBe(brl(9000));
  });
  it('seguro auto é 4% do valor do carro; sem carro é recusado', () => {
    const s = { ...rico(), car: { tier: 'popular', value: brl(100000) } } as GameState;
    expect(insuranceAnnualCost(s, 'auto')).toBe(brl(4000));
    expect(toggleInsurance(rico(), 'auto')).toEqual({ ok: false, error: 'Você não tem carro.' });
  });
  it('residencial com os pais é recusado; inquilino paga o mínimo', () => {
    expect(toggleInsurance(rico(), 'residencial')).toEqual({ ok: false, error: 'Seguro residencial é para quem tem casa ou aluga.' });
    const inq = { ...rico(), housing: { kind: 'aluguel', tier: 'padrao' } } as GameState;
    expect(insuranceAnnualCost(inq, 'residencial')).toBe(30000);
    const dono = { ...rico(), housing: { kind: 'propria', tier: 'padrao', value: brl(1000000), cost: brl(1000000) } } as GameState;
    expect(insuranceAnnualCost(dono, 'residencial')).toBe(brl(1000));
  });
  it('ligar não cobra na hora; a abertura seguinte cobra; desligar é grátis e sem reembolso', () => {
    const s = rico();
    const r = toggleInsurance(s, 'vida'); if (!r.ok) throw 0;
    expect(r.state.insurance.vida).toBe(true);
    expect(r.state.cash).toBe(s.cash);
    expect(r.state.currentYear).toEqual(s.currentYear);
    // A cobrança vem da linha de abertura do ano, antes do sorteio dos imprevistos.
    expect(lines(r.state)).toEqual([{ label: 'Seguro: Seguro de vida', amount: -brl(600) }]);
    const aberto = openYear(r.state);
    expect(aberto.currentYear).toContainEqual({ label: 'Seguro: Seguro de vida', amount: -brl(600) });
    const off = toggleInsurance(r.state, 'vida'); if (!off.ok) throw 0;
    expect(off.state.cash).toBe(r.state.cash);
    expect(off.state.insurance.vida).toBe(false);
    expect(lines(off.state)).toEqual([]);
  });
  it('ligar sem saldo é aceito (contratar não cobra)', () => {
    const r = toggleInsurance(newGame('A', 'x', 1), 'saude');
    expect(r.ok && r.state.insurance.saude).toBe(true);
  });
  it('vender o carro desliga o seguro auto', () => {
    const s = { ...rico(), car: { tier: 'popular', value: brl(50000) } } as GameState;
    const r = toggleInsurance(s, 'auto'); if (!r.ok) throw 0;
    expect(r.state.insurance.auto).toBe(true);
    const v = sellCar(r.state); if (!v.ok) throw 0;
    expect(v.state.insurance.auto).toBe(false);
  });
  it('seguro auto ligado sem carro não é cobrado na abertura (carro vendido à força)', () => {
    const base = { ...rico(), car: { tier: 'popular', value: brl(50000) } } as GameState;
    const r = toggleInsurance(base, 'auto'); if (!r.ok) throw 0;
    const forcado = forcedSale({ ...r.state, cash: -brl(10) }, 0).state;
    expect(forcado.car).toBeNull();
    expect(forcado.insurance.auto).toBe(false);
    // mesmo ligado à mão sem carro, não renova
    expect(insuranceCostLines({ ...r.state, car: null })).toEqual([]);
  });
});
