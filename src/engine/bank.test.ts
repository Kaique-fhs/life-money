import { describe, expect, it } from 'vitest';
import { bankClose, bankEvents, cardLimit, closingProjection, creditLimit, forcedSale, pay } from './bank';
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
  it('projeção conta os juros: -2.000 com limite 2.500 vira falência', () => {
    const p = closingProjection(comRenda(-brl(2000)));
    expect(p.cashAfter).toBe(-brl(2000) - Math.round(brl(2000) * compound(0.08, 12)));
    expect(p.forcedSale).toBe(true);
    expect(p.bankrupt).toBe(true);
  });
  it('eventos do banco com sorte total aumentam limites e mudam juros', () => {
    const r = bankEvents(comRenda(0), fixedRng([0, 0, 0, 0.25]));
    expect(r.state.bank.overdraftFraction).toBeCloseTo(0.6);
    expect(r.state.bank.cardFactor).toBe(1.25);
    expect(r.state.bank.overdraftRate).toBe(0.07);
    expect(r.notes).toHaveLength(3);
  });
});
