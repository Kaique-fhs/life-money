import { describe, expect, it } from 'vitest';
import { financeHouse, loanRate, maxLoan, payOffDebt, paymentDue, takeLoan, annualDebtPayments } from './loans';
import { FINANCIAMENTO } from '../config/bank';
import { CASA_PRECO } from '../config/lifestyle';
import { annuityPayment, brl, formatBRL } from './money';
import { comRenda } from './testFixtures';
import { openYear, startGame } from './year';
import type { Debt } from './types';

const sac = (over: Partial<Debt> = {}): Debt => ({
  id: 'd1', kind: 'imobiliario', label: 'Financiamento imobiliário', principal: brl(300000), annualRate: 0.15,
  yearsLeft: 30, annualPayment: 0, carencia: false, system: 'sac', ...over,
});

describe('empréstimos e financiamento', () => {
  it('parcela SAC cai a cada ano', () => {
    expect(paymentDue(sac({ label: 'F' }))).toBe(brl(10000) + brl(45000));
    expect(paymentDue(sac({ principal: brl(290000), yearsLeft: 29 }))).toBeLessThan(brl(55000));
  });
  it('parcela de dívida em carência é 0 e price usa annualPayment', () => {
    expect(paymentDue(sac({ carencia: true }))).toBe(0);
    expect(paymentDue(sac({ system: 'price', annualPayment: brl(777) }))).toBe(brl(777));
  });
  it('annualDebtPayments soma paymentDue das dívidas fora da carência', () => {
    const s = { ...comRenda(0), debts: [sac(), sac({ id: 'd2', carencia: true }), sac({ id: 'd3', system: 'price' as const, annualPayment: brl(100) })] };
    expect(annualDebtPayments(s)).toBe(brl(55000) + brl(100));
  });
  it('maxLoan: metade da renda anual menos parcelas, trazida a valor presente', () => {
    const r = 0.22;
    expect(maxLoan(comRenda(0), 1)).toBe(Math.floor(brl(30000) * (1 - (1 + r) ** -1) / r));
    expect(maxLoan(startGame('A', 'x', 1), 3)).toBe(0);
  });
  it('empréstimo entra na conta e a primeira parcela sai na abertura do ano seguinte', () => {
    const r = takeLoan(comRenda(0), brl(10000), 2);
    if (!r.ok) throw new Error();
    expect(r.state.cash).toBe(brl(10000));
    expect(r.state.debts[0]).toMatchObject({ kind: 'pessoal', annualPayment: annuityPayment(brl(10000), 0.22, 2), system: 'price', id: 'd1' });
    expect(r.state.bank.nextDebtId).toBe(2);
    expect(r.state.currentYear.at(-1)).toEqual({ label: 'Empréstimo pessoal recebido', amount: brl(10000) });
  });
  it('empréstimo inválido é recusado', () => {
    expect(takeLoan(comRenda(0), brl(100), 6)).toEqual({ ok: false, error: 'Prazo de 1 a 5 anos.' });
    expect(takeLoan(comRenda(0), brl(100), 0)).toEqual({ ok: false, error: 'Prazo de 1 a 5 anos.' });
    expect(takeLoan(comRenda(0), brl(100), 1.5)).toEqual({ ok: false, error: 'Prazo de 1 a 5 anos.' });
    expect(takeLoan(comRenda(0), 0, 2)).toEqual({ ok: false, error: 'Valor inválido.' });
    expect(takeLoan(comRenda(0), 10.5, 2)).toEqual({ ok: false, error: 'Valor inválido.' });
    const r = takeLoan(comRenda(0), brl(1000000), 2);
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/^Valor acima do disponível: R\$ /) });
  });
  it('financiamento: entrada mínima, limite de 30% e casa própria', () => {
    const casa = CASA_PRECO.economica;
    const minimo = Math.ceil(casa * FINANCIAMENTO.entradaMin);
    const rico = { ...comRenda(brl(200000)), currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(300000) }] };
    expect(financeHouse(rico, 'economica', minimo - brl(1), 30)).toEqual({ ok: false, error: `Entrada mínima de 20%: ${formatBRL(minimo)}.` });
    expect(financeHouse(rico, 'economica', minimo, 31)).toEqual({ ok: false, error: 'Prazo de 1 a 30 anos.' });
    const r = financeHouse(rico, 'economica', minimo, 30);
    if (!r.ok) throw new Error();
    expect(r.state.housing).toEqual({ kind: 'propria', tier: 'economica', value: casa, cost: casa });
    expect(r.state.debts[0]).toMatchObject({ kind: 'imobiliario', principal: casa - minimo, system: 'sac', label: 'Financiamento imobiliário' });
    expect(r.state.cash).toBe(brl(200000) - minimo);
    expect(r.state.currentYear.at(-1)).toEqual({ label: 'Entrada: casa economica', amount: -minimo });
    expect(financeHouse(r.state, 'padrao', brl(90000), 30)).toEqual({ ok: false, error: 'Você já tem casa própria.' });
    expect(financeHouse(comRenda(brl(200000)), 'luxo', brl(600000), 30)).toEqual({ ok: false, error: 'Parcela acima de 30% da renda.' });
  });
  it('entrada sem saldo é recusada e entrada igual ao valor é compra à vista', () => {
    const pobre = { ...comRenda(0), currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(300000) }] };
    expect(financeHouse(pobre, 'economica', brl(40000), 30)).toEqual({ ok: false, error: 'Saldo insuficiente.' });
    const r = financeHouse(comRenda(brl(300000)), 'economica', CASA_PRECO.economica, 30);
    if (!r.ok) throw new Error();
    expect(r.state.debts).toEqual([]);
    expect(r.state.housing).toMatchObject({ kind: 'propria' });
    expect(r.state.bank.nextDebtId).toBe(1);
  });
  it('quitação antecipada paga o saldo devedor e remove a dívida', () => {
    const t = takeLoan(comRenda(brl(20000)), brl(10000), 2);
    if (!t.ok) throw new Error();
    const q = payOffDebt(t.state, 'd1');
    if (!q.ok) throw new Error();
    expect(q.state.debts).toEqual([]);
    expect(q.state.cash).toBe(t.state.cash - brl(10000));
    expect(q.state.currentYear.at(-1)).toEqual({ label: 'Quitação: Empréstimo pessoal', amount: -brl(10000) });
    expect(payOffDebt(q.state, 'd1')).toEqual({ ok: false, error: 'Dívida não encontrada.' });
    expect(payOffDebt({ ...t.state, cash: 0 }, 'd1')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('abertura do ano abate a parcela SAC', () => {
    const s = { ...startGame('A', 'x', 1), debts: [sac()] };
    const n = openYear({ ...s, year: 2, age: s.age + 1 });
    expect(n.currentYear).toContainEqual({ label: 'Parcela: Financiamento imobiliário', amount: -brl(55000) });
    expect(n.debts[0]).toMatchObject({ principal: brl(290000), yearsLeft: 29 });
  });
  it('taxa do empréstimo acompanha a Selic do ano', () => {
    const s = comRenda(0);
    expect(loanRate({ ...s, economy: { ...s.economy, current: { ...s.economy.current, selic: 0.15 } } })).toBeCloseTo(0.25);
  });
});
