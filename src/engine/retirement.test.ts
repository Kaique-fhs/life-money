import { describe, expect, it } from 'vitest';
import { INSS_FAIXAS } from '../config/taxes';
import { MESES_RENDA_CLT } from '../config/economy';
import { CUSTO_VIDA_PAIS_APOSENTADO_MENSAL, TRANSPORTE_PUBLICO_MENSAL } from '../config/lifestyle';
import { IDADE_INSS, META_INDEPENDENCIA } from '../config/retirement';
import { applyAction } from './actions';
import { incomeOfYear } from './bank';
import { brl } from './money';
import { annualExpenses, fiTarget, inssBenefitMonthly, reachedFi, recordContribution, safeWithdrawal } from './retirement';
import { price } from './state';
import { comRenda } from './testFixtures';
import type { GameState } from './types';
import { endYear, openYear } from './year';

const comInvestido = (s: GameState, valor: number): GameState => ({
  ...s, investments: { cdb: { value: valor, cost: valor, pledged: false } },
});

describe('meta de independência morando com os pais', () => {
  it('com salário mínimo, a meta é 25 × (custo de vida + transporte) de aposentado, não 10% da renda', () => {
    const s = comRenda(0, brl(18000));
    const esperado = META_INDEPENDENCIA * (price(CUSTO_VIDA_PAIS_APOSENTADO_MENSAL * 12, s) + price(TRANSPORTE_PUBLICO_MENSAL * 12, s));
    expect(CUSTO_VIDA_PAIS_APOSENTADO_MENSAL).toBe(150000);
    expect(annualExpenses(s)).toBe(brl(1500) * 12 + TRANSPORTE_PUBLICO_MENSAL * 12);
    expect(fiTarget(s)).toBe(esperado);
  });
  it('a despesa de quem trabalha com os pais é igual à do aposentado com os pais', () => {
    const s = comRenda(0, brl(60000));
    expect(annualExpenses({ ...s, retired: true })).toBe(annualExpenses(s));
  });
});

describe('independência financeira', () => {
  it('independência quando investido ≥ 25× despesas', () => {
    const base = comRenda(0);
    const desp = annualExpenses(base);
    expect(desp).toBeGreaterThan(0);
    expect(fiTarget(base)).toBe(META_INDEPENDENCIA * desp);
    expect(reachedFi(comInvestido(base, META_INDEPENDENCIA * desp))).toBe(true);
    expect(reachedFi(comInvestido(base, META_INDEPENDENCIA * desp - 1))).toBe(false);
  });
  it('sem patrimônio investido não há independência', () => {
    // Regra nova: quem mora com os pais é medido como aposentado, então as despesas nunca são zero.
    const s = comRenda(0, 0);
    expect(annualExpenses(s)).toBeGreaterThan(0);
    expect(reachedFi(s)).toBe(false);
  });
  it('retirada segura é 4% do investido', () => {
    expect(safeWithdrawal(comInvestido(comRenda(0), brl(100000)))).toBe(brl(4000));
  });
  it('endYear grava fiAge uma vez', () => {
    const s = endYear(comInvestido(comRenda(0), brl(50000000)));
    expect(s.fiAge).toBe(18);
    expect(s.log.filter((l) => l.text.startsWith('Independência financeira aos 18 anos')).length).toBe(1);
    const s2 = endYear(s);
    expect(s2.fiAge).toBe(18);
    expect(s2.log.filter((l) => l.text.startsWith('Independência financeira')).length).toBe(1);
  });
  it('fiAge é gravado também no ano em que o jogo acaba', () => {
    const s = endYear({ ...comInvestido(comRenda(0), brl(50000000)), health: 0 });
    expect(s.gameOver).not.toBeNull();
    expect(s.fiAge).toBe(18);
  });
  it('netWorthHistory ganha um ponto por ano', () => {
    const s1 = endYear(comRenda(brl(1000)));
    expect(s1.netWorthHistory.map((p) => p.age)).toEqual([18]);
    const s2 = endYear(s1);
    expect(s2.netWorthHistory.map((p) => p.age)).toEqual([18, 19]);
  });
  it('netWorthHistory ganha ponto também no ano em que o jogo acaba', () => {
    const s = endYear({ ...comRenda(0), health: 0 });
    expect(s.gameOver).not.toBeNull();
    expect(s.netWorthHistory).toHaveLength(1);
  });
});

describe('aposentar', () => {
  it('retire exige independência e bloqueia emprego', () => {
    const s = comRenda(0);
    const no = applyAction(s, { type: 'RETIRE' });
    expect(no).toEqual({ ok: false, error: 'Você ainda não atingiu a independência financeira.' });
    const fi = { ...s, fiAge: 30, age: 30, career: { ...s.career, current: 'professor' as const, job: 'full' as const } };
    const r = applyAction(fi, { type: 'RETIRE' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.retired).toBe(true);
    expect(r.state.career.job).toBe('none');
    expect(r.state.log.at(-1)?.text).toBe('Aposentou-se aos 30 anos.');
    expect(applyAction(r.state, { type: 'RETIRE' })).toEqual({ ok: false, error: 'Você já está aposentado.' });
    expect(applyAction(r.state, { type: 'TAKE_JOB', career: 'professor' })).toEqual({ ok: false, error: 'Você está aposentado.' });
  });
  it('aposentado sem salário continua pagando as despesas', () => {
    const s = comRenda(0);
    const fi = {
      ...s, fiAge: 30, housing: { kind: 'aluguel' as const, tier: 'economica' as const },
      career: { ...s.career, current: 'professor' as const, job: 'full' as const },
    };
    const r = applyAction(fi, { type: 'RETIRE' });
    if (!r.ok) throw new Error(r.error);
    const next = endYear(r.state);
    expect(next.currentYear.some((l) => l.label.startsWith('Salário'))).toBe(false);
    expect(incomeOfYear(next)).toBe(0);
    expect(next.currentYear.some((l) => l.label === 'Custo de vida' && l.amount < 0)).toBe(true);
    expect(next.currentYear.some((l) => l.label === 'Aluguel' && l.amount < 0)).toBe(true);
  });
});

describe('INSS', () => {
  const comInss = (years: number, sumRealGross: number, priceIndex = 1): GameState => ({
    ...comRenda(0), priceIndex, inss: { years, sumRealGross },
  });
  it('40 anos de contribuição sobre R$ 5.000 reais pagam R$ 5.000 corrigidos; 20 anos pagam metade', () => {
    expect(inssBenefitMonthly(comInss(0, 0))).toBe(0);
    expect(inssBenefitMonthly(comInss(40, 40 * brl(5000)))).toBe(brl(5000));
    expect(inssBenefitMonthly(comInss(40, 40 * brl(5000), 2))).toBe(brl(10000));
    expect(inssBenefitMonthly(comInss(20, 20 * brl(5000)))).toBe(brl(2500));
  });
  it('benefício limitado ao teto', () => {
    const teto = INSS_FAIXAS[INSS_FAIXAS.length - 1].ate;
    expect(inssBenefitMonthly(comInss(40, 40 * teto * 3))).toBe(teto);
    const s = comInss(40, 40 * teto * 3, 1.5);
    expect(inssBenefitMonthly(s)).toBe(price(teto, s));
  });
  it('recordContribution soma anos e base em valores reais', () => {
    const s = { ...comRenda(0), priceIndex: 2 };
    expect(recordContribution(s, 0).inss).toEqual({ years: 0, sumRealGross: 0 });
    expect(recordContribution(s, brl(4000)).inss).toEqual({ years: 1, sumRealGross: brl(2000) });
  });
  it('openYear contribui com a renda de trabalho do ano', () => {
    const s = comRenda(0);
    const w = { ...s, career: { ...s.career, current: 'professor' as const, job: 'full' as const } };
    expect(openYear(w).inss.years).toBe(1);
    expect(openYear(s).inss.years).toBe(0);
  });
  it('openYear aos 65 lança a aposentadoria do INSS', () => {
    const s = { ...comRenda(0), age: IDADE_INSS, year: 48, inss: { years: 40, sumRealGross: 40 * brl(5000) } };
    const o = openYear(s);
    const linha = o.currentYear.find((l) => l.label === 'Aposentadoria do INSS');
    expect(linha?.amount).toBe(MESES_RENDA_CLT * inssBenefitMonthly(o));
    expect(linha?.amount).toBeGreaterThan(0);
    expect(incomeOfYear(o)).toBe(0); // o INSS não conta como renda de trabalho
    const antes = openYear({ ...s, age: IDADE_INSS - 1 });
    expect(antes.currentYear.some((l) => l.label === 'Aposentadoria do INSS')).toBe(false);
  });
});
