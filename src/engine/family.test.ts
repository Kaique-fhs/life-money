import { describe, expect, it } from 'vitest';
import { cardLimit, creditLimit, incomeOfYear } from './bank';
import { familyCostLines, familyIncomeLines, partnerAnnualNet } from './family';
import { annualCostLines } from './lifestyle';
import { maxLoan } from './loans';
import { brl } from './money';
import { annualExpenses } from './retirement';
import { defaultFamily, newGame } from './state';
import { comRenda } from './testFixtures';
import type { Child, GameState, Partner } from './types';
import { openYear } from './year';

const parceiro = (over: Partial<Partner> = {}): Partner => ({
  name: 'Carla', job: 'engenheira(o)', monthlyNet: 950000, stage: 'casado', yearsTogether: 3, regime: 'comunhao', netWorthAtMarriage: 0, ...over,
});
const comFamilia = (s: GameState, patch: Partial<GameState['family']>): GameState => ({ ...s, family: { ...defaultFamily(), ...patch } });
const filho = (age: number, over: Partial<Child> = {}): Child => ({ name: 'Bia', age, school: 'publica', college: 'publica', withEx: false, ...over });
const linha = (ls: { label: string; amount: number }[], prefixo: string) => ls.find((l) => l.label.startsWith(prefixo));

describe('família: estado', () => {
  it('novo jogo tem família vazia, versão 4', () => {
    const s = newGame('Ana', '👩', 1);
    expect(s.version).toBe(4);
    expect(s.family).toEqual({
      partner: null, offer: null, children: [], tryingChild: false, alimony: false, marriedThisYear: false, bornThisYear: 0, divorcedThisYear: false,
    });
  });
});

describe('família: renda do cônjuge', () => {
  it('comunhão: salário do cônjuge entra na abertura e nos limites', () => {
    const base = comFamilia(newGame('Ana', '👩', 1), { partner: parceiro() });
    const aberto = openYear(base);
    const l = aberto.currentYear.find((x) => x.label === 'Salário do cônjuge (engenheira(o))');
    expect(l?.amount).toBe(13 * 950000);

    const solo = comRenda(0);
    const casal = comFamilia(solo, { partner: parceiro() });
    const casalAberto: GameState = { ...casal, currentYear: [...casal.currentYear, ...familyIncomeLines(casal)] };
    expect(partnerAnnualNet(casal)).toBe(13 * 950000);
    expect(incomeOfYear(casalAberto)).toBe(brl(60000) + 13 * 950000);
    const proporcao = incomeOfYear(casalAberto) / incomeOfYear(solo);
    expect(creditLimit(casalAberto)).toBeGreaterThan(creditLimit(solo));
    expect(creditLimit(casalAberto) / creditLimit(solo)).toBeCloseTo(proporcao, 3);
    expect(cardLimit(casalAberto) / cardLimit(solo)).toBeCloseTo(proporcao, 3);
    expect(maxLoan(casalAberto, 5)).toBeGreaterThan(maxLoan(solo, 5));
  });
  it('separação: contribuição de metade da moradia e do custo de vida, sem contar nos limites', () => {
    const solo: GameState = { ...comRenda(0), housing: { kind: 'aluguel', tier: 'padrao' } };
    const s = comFamilia(solo, { partner: parceiro({ regime: 'separacao' }) });
    const base = annualCostLines(solo, brl(60000));
    const custoVida = linha(base, 'Custo de vida')!.amount;
    const aluguel = linha(base, 'Aluguel')!.amount;
    expect(custoVida).toBe(-150000 * 12);
    expect(aluguel).toBe(-250000 * 12);
    const c = linha(annualCostLines(s, brl(60000)), 'Contribuição do cônjuge');
    expect(c?.amount).toBe(Math.round(0.5 * -(custoVida + aluguel)));
    expect(c?.amount).toBe(2400000);
    expect(partnerAnnualNet(s)).toBe(0);
    expect(familyIncomeLines(s)).toEqual([]);
    expect(incomeOfYear(s)).toBe(incomeOfYear(solo));
  });
});

describe('família: custos', () => {
  const solo: GameState = { ...comRenda(0), housing: { kind: 'aluguel', tier: 'economica' } };
  it('custos por filho e faixa', () => {
    const s = comFamilia(solo, {
      children: [filho(2), filho(10, { school: 'particular' }), filho(19), filho(22)],
    });
    const ls = familyCostLines(s, [], brl(60000));
    expect(ls.find((l) => l.label === 'Filho: Bia (creche)')?.amount).toBe(-brl(10800));
    expect(ls.find((l) => l.label === 'Filho: Bia (escola particular)')?.amount).toBe(-brl(16800));
    expect(ls.find((l) => l.label === 'Filho: Bia (faculdade pública)')?.amount).toBe(-brl(7200));
    expect(ls).toHaveLength(3);
  });
  it('namoro custa R$ 300 por mês', () => {
    const s = comFamilia(solo, { partner: parceiro({ stage: 'namoro', regime: null }) });
    expect(familyCostLines(s, [], 0)).toEqual([{ label: 'Namoro', amount: -brl(300) * 12 }]);
  });
  it('comunhão: despesas do cônjuge', () => {
    const s = comFamilia(solo, { partner: parceiro() });
    expect(familyCostLines(s, [], 0)).toEqual([{ label: 'Despesas do cônjuge', amount: -brl(1000) * 12 }]);
  });
  it('pensão: 20% da renda se há filho com o ex menor de 22', () => {
    const s = comFamilia(solo, { alimony: true, children: [filho(5, { withEx: true })] });
    expect(familyCostLines(s, [], brl(60000))).toEqual([{ label: 'Pensão alimentícia', amount: -brl(12000) }]);
    expect(familyCostLines(comFamilia(solo, { alimony: true, children: [filho(23, { withEx: true })] }), [], brl(60000))).toEqual([]);
  });
  it('meta de independência inclui os custos dos filhos', () => {
    const com = comFamilia(solo, { children: [filho(2)] });
    expect(annualExpenses(com) - annualExpenses(solo)).toBe(brl(10800));
  });
});
