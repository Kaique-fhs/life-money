import { describe, expect, it } from 'vitest';
import { bankClose, bankEvents, cardLimit, closingProjection, creditLimit, forcedSale, pay } from './bank';
import { saleBreakdown } from './sale';
import type { Holding } from './types';
import { brl, compound } from './money';
import { fixedRng } from './rng';
import { comRenda } from './testFixtures';
import { startGame } from './year';

describe('bank', () => {
  it('limites saem da renda do ano', () => {
    const s = comRenda(0);
    expect(creditLimit(s)).toBe(brl(2500));
    expect(cardLimit(s)).toBe(brl(5000));
    expect(creditLimit(startGame('A', 'x', 1))).toBe(0);
  });
  it('conta pode ir até o limite do cheque especial', () => {
    const r = pay(comRenda(brl(100)), 'Lazer', brl(2600), 'conta');
    expect(r.ok && r.state.cash).toBe(-brl(2500));
    expect(pay(comRenda(brl(100)), 'Lazer', brl(2601), 'conta')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('cartão vai para a fatura e não mexe na conta', () => {
    const r = pay(comRenda(brl(100)), 'Lazer: Viagem nacional', brl(3000), 'cartao');
    if (!r.ok) throw new Error();
    expect(r.state.cash).toBe(brl(100));
    expect(r.state.bank.cardInvoice).toBe(brl(3000));
    expect(r.state.bank.cardLines).toEqual([{ label: 'Lazer: Viagem nacional', amount: -brl(3000) }]);
    expect(r.state.currentYear).toHaveLength(1);
  });
  it('cartão recusa acima do disponível e sem renda', () => {
    const cheio = { ...comRenda(0), bank: { ...comRenda(0).bank, cardInvoice: brl(4000), revolving: brl(500) } };
    expect(pay(cheio, 'x', brl(501), 'cartao')).toEqual({ ok: false, error: 'Limite do cartão insuficiente.' });
    expect(pay(startGame('A', 'x', 1), 'x', 1, 'cartao')).toEqual({ ok: false, error: 'Limite do cartão insuficiente.' });
  });
  it('patch não sobrescreve cash nem bank', () => {
    const s = comRenda(brl(100));
    const r = pay(s, 'x', brl(10), 'conta', { cash: 999, age: 40 });
    if (!r.ok) throw new Error();
    expect(r.state.cash).toBe(brl(90));
    expect(r.state.age).toBe(40);
  });

  it('fatura sai da conta; o que falta vira rotativo sem juros no mesmo fechamento', () => {
    const s = { ...comRenda(brl(1000)), bank: { ...comRenda(0).bank, cardInvoice: brl(3000) } };
    const r = bankClose(s);
    expect(r.state.cash).toBe(0);
    expect(r.state.bank.revolving).toBe(brl(2000));
    expect(r.state.bank.cardInvoice).toBe(0);
    expect(r.state.bank.cardLines).toEqual([]);
    expect(r.lines).toEqual([{ label: 'Fatura do cartão', amount: -brl(1000) }]);
  });
  it('rotativo de anos anteriores paga 12 meses de 12%', () => {
    const s = { ...comRenda(0), bank: { ...comRenda(0).bank, revolving: brl(1000) } };
    expect(bankClose(s).state.bank.revolving).toBe(brl(1000) + Math.round(brl(1000) * compound(0.12, 12)));
  });
  it('juros do cheque usam a taxa do banco do jogador', () => {
    const s = { ...comRenda(-brl(1000)), bank: { ...comRenda(0).bank, overdraftRate: 0.06 } };
    expect(bankClose(s).lines).toEqual([{ label: 'Juros do cheque especial', amount: -Math.round(brl(1000) * compound(0.06, 12)) }]);
  });
  it('cartão estourado cobra o excedente na conta', () => {
    const s = { ...comRenda(0), bank: { ...comRenda(0).bank, revolving: brl(5000) } };
    const r = bankClose(s); // 5000 + juros > limite 5000
    expect(r.state.bank.revolving).toBe(brl(5000));
    expect(r.lines[0].label).toBe('Cartão estourado: excedente cobrado na conta');
  });
  it('venda forçada da casa financiada quita o financiamento', () => {
    const casa = { kind: 'propria' as const, tier: 'padrao' as const, value: brl(450000), cost: brl(450000) };
    const divida = { id: 'd1', kind: 'imobiliario' as const, label: 'Financiamento', principal: brl(300000), annualRate: 0.15, yearsLeft: 20, annualPayment: 0, carencia: false, system: 'sac' as const };
    const s = { ...comRenda(-brl(10000)), housing: casa, debts: [divida] };
    const r = forcedSale(s, brl(2500));
    expect(r.state.cash).toBe(-brl(10000) + brl(360000) - brl(300000));
    expect(r.state.debts).toEqual([]);
    expect(r.state.housing).toEqual({ kind: 'aluguel', tier: 'economica' });
    expect(r.bankrupt).toBe(false);
  });
  it('venda forçada da casa leva ao aluguel econômico com o fator de aluguel zerado', () => {
    const casa = { kind: 'propria' as const, tier: 'padrao' as const, value: brl(450000), cost: brl(450000) };
    const base = comRenda(-brl(10000));
    const s = { ...base, housing: casa, events: { ...base.events, rentFactor: 1.4 } };
    expect(forcedSale(s, brl(2500)).state.events.rentFactor).toBe(1);
  });
  it('projeção conta os juros: -2.000 com limite 2.500 vira falência', () => {
    const p = closingProjection(comRenda(-brl(2000)));
    expect(p.cashAfter).toBe(-brl(2000) - Math.round(brl(2000) * compound(0.08, 12)));
    expect(p.forcedSale).toBe(true);
    expect(p.bankrupt).toBe(true);
  });
  it('garantia aumenta o limite em 70% do valor', () => {
    const s = { ...comRenda(0), investments: { cdb: { value: brl(10000), cost: brl(10000), pledged: true } } };
    expect(creditLimit(s)).toBe(brl(2500) + brl(7000));
  });
  it('ativo fora da garantia não conta no limite', () => {
    const s = { ...comRenda(0), investments: { cdb: { value: brl(10000), cost: brl(10000), pledged: false } } };
    expect(creditLimit(s)).toBe(brl(2500));
  });
  it('venda forçada vende primeiro a garantia, depois renda fixa, só o necessário', () => {
    const h = (value: number, pledged: boolean): Holding => ({ value, cost: value, pledged });
    const s = {
      ...comRenda(-brl(5000)),
      investments: { nuvra: h(brl(3000), true), cdb: h(brl(10000), false) },
      car: { tier: 'popular' as const, value: 7500000 },
    };
    const r = forcedSale(s, 0);
    expect(r.state.investments.nuvra).toBeUndefined();
    expect(r.state.investments.cdb?.value).toBe(brl(8000));
    expect(r.state.cash).toBe(0);
    expect(r.state.car).not.toBeNull();
    expect(r.bankrupt).toBe(false);
    expect(r.lines).toEqual([
      { label: 'Venda forçada: Nuvra Tecnologia', amount: brl(3000) },
      { label: 'Venda forçada: CDB Banco Aurora (FGC)', amount: brl(2000) },
    ]);
  });
  it('venda forçada segue a ordem renda fixa, ouro, FII, ação, cripto', () => {
    const h = (value: number): Holding => ({ value, cost: value, pledged: false });
    const s = {
      ...comRenda(-brl(100)),
      investments: { bitnova: h(brl(1000)), nuvra: h(brl(1000)), fii_logos: h(brl(1000)), ouro: h(brl(1000)), cdb: h(brl(1000)) },
    };
    expect(forcedSale(s, 0).lines.map((l) => l.label)).toEqual(['Venda forçada: CDB Banco Aurora (FGC)']);
    const r2 = forcedSale({ ...s, cash: -brl(3500) }, 0);
    expect(r2.lines.map((l) => l.label)).toEqual([
      'Venda forçada: CDB Banco Aurora (FGC)', 'Venda forçada: Ouro', 'Venda forçada: Logos Logística', 'Venda forçada: Nuvra Tecnologia',
    ]);
    expect(r2.state.investments.nuvra?.value).toBe(brl(500));
  });
  it('venda forçada não deixa faltar 1 centavo', () => {
    const casos: [number, number, number][] = [[333, 100, 101], [10001, 3, 7777], [999, 1, 800], [5000, 1234, 4000], [12345, 6789, 3001]];
    for (const [value, cost, need] of casos) {
      const s = { ...comRenda(-need), investments: { ouro: { value, cost, pledged: false } } };
      const r = forcedSale(s, 0);
      expect(r.state.cash).toBeGreaterThanOrEqual(0);
      expect(r.bankrupt).toBe(false);
    }
  });
  it('venda forçada varre valores com lucro: o líquido cobre a falta e nunca vende mais que o valor', () => {
    // O laço de +1 centavo é rede de segurança: em varredura de ~3 milhões de combinações o teto (ceil) já bastou.
    // Aqui a conta final é conferida em toda combinação da grade, inclusive com a falta maior que a posição.
    for (let value = 97; value <= 400; value += 7) {
      for (let cost = 1; cost < value; cost += 11) {
        for (let need = 1; need <= value + 20; need += 9) {
          const s = { ...comRenda(-need), investments: { ouro: { value, cost, pledged: false } } };
          const r = forcedSale(s, 0);
          const vendido = r.lines.filter((l) => l.label === 'Venda forçada: Ouro').reduce((a, l) => a + l.amount, 0);
          expect(vendido).toBeLessThanOrEqual(value);
          const net = r.lines.reduce((a, l) => a + l.amount, 0);
          if (need <= value - Math.round(0.15 * Math.max(0, value - cost))) expect(net).toBeGreaterThanOrEqual(need);
        }
      }
    }
  });
  it('venda forçada ignora posição zerada sem linha nem NaN', () => {
    const s = {
      ...comRenda(-brl(100)),
      investments: { bitnova: { value: 0, cost: 0, pledged: false }, cdb: { value: brl(500), cost: brl(500), pledged: false } },
    };
    const r = forcedSale(s, 0);
    expect(r.lines.map((l) => l.label)).toEqual(['Venda forçada: CDB Banco Aurora (FGC)']);
    expect(r.lines.every((l) => Number.isFinite(l.amount))).toBe(true);
    expect(Number.isNaN(r.state.cash)).toBe(false);
    expect(r.state.cash).toBeGreaterThanOrEqual(0);
    const so = forcedSale({ ...comRenda(-brl(100)), investments: { bitnova: { value: 0, cost: 0, pledged: false } } }, 0);
    expect(so.lines).toEqual([]);
    expect(so.state.cash).toBe(-brl(100));
  });
  it('venda forçada parcial com lucro desconta o IR', () => {
    const s = { ...comRenda(-brl(1000)), investments: { ouro: { value: brl(2000), cost: brl(1000), pledged: false } } };
    const r = forcedSale(s, 0);
    const bruto = Math.ceil(100000 / (1 - 0.15 * 0.5));
    expect(bruto).toBe(108109);
    expect(r.state.investments.ouro?.value).toBe(brl(2000) - bruto);
    expect(r.state.cash).toBeGreaterThanOrEqual(0);
    expect(r.state.cash).toBeLessThan(brl(1));
    expect(r.lines.map((l) => l.label)).toEqual(['Venda forçada: Ouro', 'IR sobre lucro: Ouro']);
    expect(saleBreakdown(brl(2000), brl(1000), bruto, 0).net).toBeGreaterThanOrEqual(100000);
  });
  it('imóvel alugado entra antes do carro', () => {
    const s = {
      ...comRenda(-brl(100000)),
      rentals: [{ id: 'r1', tier: 'economica' as const, value: brl(300000), cost: brl(300000) }],
      car: { tier: 'popular' as const, value: 7500000 },
    };
    const r = forcedSale(s, 0);
    expect(r.state.rentals).toEqual([]);
    expect(r.state.car).not.toBeNull();
    expect(r.lines).toEqual([{ label: 'Venda forçada: imóvel econômico', amount: Math.round(brl(300000) * 0.8) }]);
    expect(r.bankrupt).toBe(false);
  });
  it('imóvel alugado com lucro paga IR e vem antes do carro', () => {
    const s = {
      ...comRenda(-brl(300000)),
      rentals: [{ id: 'r1', tier: 'economica' as const, value: brl(300000), cost: brl(200000) }],
      car: { tier: 'popular' as const, value: 7500000 },
    };
    const r = forcedSale(s, 0);
    const venda = Math.round(brl(300000) * 0.8);
    expect(r.lines.map((l) => l.label)).toEqual(['Venda forçada: imóvel econômico', 'IR sobre lucro: imóvel', 'Venda forçada: carro']);
    expect(r.lines[1].amount).toBe(-Math.round((venda - brl(200000)) * 0.15));
  });
  it('eventos do banco com sorte total aumentam limites e mudam juros', () => {
    const r = bankEvents(comRenda(0), fixedRng([0, 0, 0, 0.25]));
    expect(r.state.bank.overdraftFraction).toBeCloseTo(0.6);
    expect(r.state.bank.cardFactor).toBe(1.25);
    expect(r.state.bank.overdraftRate).toBe(0.07);
    expect(r.notes).toHaveLength(3);
  });
});
