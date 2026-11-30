import { describe, expect, it } from 'vitest';
import { cardLimit, creditLimit, incomeOfYear } from './bank';
import { acceptDate, divorce, divorceChance, endRelationship, familyCostLines, familyEvents, familyIncomeLines, partnerAnnualNet, propose } from './family';
import { applyAction } from './actions';
import { fixedRng } from './rng';
import { happinessLines } from './wellbeing';
import { annualCostLines } from './lifestyle';
import { maxLoan } from './loans';
import { brl } from './money';
import { annualExpenses } from './retirement';
import { defaultFamily, netWorth, newGame } from './state';
import { comRenda } from './testFixtures';
import type { Child, GameState, Partner } from './types';
import { endYear, openYear } from './year';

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

const okR = (r: { ok: true; state: GameState } | { ok: false; error: string }): GameState => {
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const err = (r: { ok: boolean; error?: string }): string | undefined => (r.ok ? undefined : r.error);
const namorando = (cash = brl(1000000), yearsTogether = 1): GameState =>
  comFamilia(comRenda(cash), { partner: parceiro({ stage: 'namoro', regime: null, yearsTogether }) });
const casado = (cash: number, over: Partial<Partner> = {}): GameState => comFamilia(comRenda(cash), { partner: parceiro(over) });

describe('família: encontro', () => {
  it('familyEvents com fixedRng([0]) gera oferta com o primeiro nome e a primeira profissão', () => {
    const r = familyEvents(comRenda(0), fixedRng([0]));
    expect(r.state.family.offer).toEqual({ name: 'Ana', job: 'enfermeira(o)', monthlyNet: 450000 });
    expect(r.notes).toEqual(['Você conheceu Ana, enfermeira(o).']);
  });
  it('sem sorte não gera', () => {
    const r = familyEvents(comRenda(0), fixedRng([0.99]));
    expect(r.state.family.offer).toBeNull();
    expect(r.notes).toEqual([]);
  });
  it('fora da idade de conhecer alguém não sorteia', () => {
    expect(familyEvents({ ...comRenda(0), age: 61 }, fixedRng([0])).state.family.offer).toBeNull();
  });
  it('oferta não aceita expira no fechamento seguinte', () => {
    const com = comFamilia(comRenda(0), { offer: { name: 'Bruno', job: 'analista', monthlyNet: 650000 } });
    expect(familyEvents(com, fixedRng([0.99])).state.family.offer).toBeNull();
  });
});

describe('família: namoro e casamento', () => {
  it('aceitar vira namoro; sem oferta é recusado', () => {
    expect(err(acceptDate(comRenda(0)))).toBe('Ninguém novo por enquanto.');
    const com = comFamilia(comRenda(0), { offer: { name: 'Bruno', job: 'analista', monthlyNet: 650000 } });
    const s = okR(acceptDate(com));
    expect(s.family.offer).toBeNull();
    expect(s.family.partner).toMatchObject({ name: 'Bruno', job: 'analista', monthlyNet: 650000, stage: 'namoro', yearsTogether: 0, regime: null });
  });
  it('pedir com menos de 1 ano é recusado', () => {
    expect(err(propose(namorando(brl(1000000), 0), 'nenhuma', 'comunhao'))).toBe('Espere pelo menos 1 ano de namoro.');
  });
  it('com 1 ano casa, cobra a festa e grava o patrimônio da data', () => {
    const base = namorando(brl(100000));
    const s = okR(propose(base, 'simples', 'comunhao'));
    expect(s.family.partner).toMatchObject({ stage: 'casado', regime: 'comunhao', netWorthAtMarriage: brl(100000) });
    expect(s.family.marriedThisYear).toBe(true);
    expect(s.cash).toBe(brl(100000) - 500000);
    expect(s.currentYear[s.currentYear.length - 1]).toEqual({ label: 'Festa de casamento', amount: -500000 });
    expect(s.log[s.log.length - 1].text).toBe('Casou com Carla (comunhão parcial).');
  });
  it('festa nenhuma não lança linha; separação aparece no diário', () => {
    const base = namorando(brl(100000));
    const s = okR(propose(base, 'nenhuma', 'separacao'));
    expect(s.currentYear).toEqual(base.currentYear);
    expect(s.cash).toBe(brl(100000));
    expect(s.log[s.log.length - 1].text).toBe('Casou com Carla (separação de bens).');
  });
  it('festa sem saldo é recusada', () => {
    expect(err(propose(namorando(0), 'grande', 'comunhao'))).toBe('Saldo insuficiente.');
  });
  it('terminar o namoro limpa o parceiro; só em namoro', () => {
    expect(okR(endRelationship(namorando())).family.partner).toBeNull();
    expect(err(endRelationship(casado(0)))).toBe('Você não está namorando.');
    expect(err(endRelationship(comRenda(0)))).toBe('Você não está namorando.');
  });
  it('casal ganha um ano juntos no fechamento', () => {
    expect(familyEvents(namorando(), fixedRng([0.99])).state.family.partner?.yearsTogether).toBe(2);
    expect(familyEvents(casado(brl(1000)), fixedRng([0.99])).state.family.partner?.yearsTogether).toBe(4);
  });
  it('ações inválidas recusadas', () => {
    expect(err(applyAction(comRenda(0), { type: 'PROPOSE', party: 'nenhuma', regime: 'comunhao' }))).toBe('Você não está namorando.');
    expect(err(applyAction(comRenda(0), { type: 'DIVORCE' }))).toBe('Você não está casado.');
    expect(err(applyAction(namorando(), { type: 'DIVORCE' }))).toBe('Você não está casado.');
    expect(err(applyAction(comRenda(0), { type: 'END_RELATIONSHIP' }))).toBe('Você não está namorando.');
    expect(err(applyAction(comRenda(0), { type: 'ACCEPT_DATE' }))).toBe('Ninguém novo por enquanto.');
  });
  it('ações de família passam por applyAction', () => {
    const s = okR(applyAction(namorando(brl(1000000)), { type: 'PROPOSE', party: 'nenhuma', regime: 'separacao' }));
    expect(s.family.partner?.stage).toBe('casado');
    expect(okR(applyAction(s, { type: 'DIVORCE' })).family.partner).toBeNull();
  });
});

describe('família: felicidade', () => {
  const renda = brl(60000);
  it('namoro rende extra com retorno decrescente', () => {
    const s = namorando();
    expect(happinessLines(s, 0, renda).find((l) => l.label === 'Namoro')?.delta).toBe(4);
    expect(happinessLines({ ...s, streaks: { 'family:namoro': 2 } }, 0, renda).find((l) => l.label === 'Namoro')?.delta).toBe(2);
  });
  it("casamento dá 'Casou neste ano' +10 no mesmo ano (com o extra 'Casamento' +3) e só o extra depois", () => {
    const s = okR(propose(namorando(brl(1000000)), 'nenhuma', 'separacao'));
    const l0 = happinessLines(s, 0, renda);
    expect(l0.find((l) => l.label === 'Casou neste ano')?.delta).toBe(10);
    expect(l0.find((l) => l.label === 'Casamento')?.delta).toBe(3);
    const a = endYear(s);
    expect(a.lastReport!.happiness.find((l) => l.label === 'Casou neste ano')?.delta).toBe(10);
    expect(a.family.marriedThisYear).toBe(false);
    expect(a.streaks['family:casado']).toBe(1);
    const b = endYear(a);
    expect(b.lastReport!.happiness.find((l) => l.label === 'Casou neste ano')).toBeUndefined();
    expect(b.lastReport!.happiness.find((l) => l.label === 'Casamento')?.delta).toBe(2);
  });
  it('divórcio sorteado entra na felicidade do fechamento seguinte', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const base = { ...casado(brl(1000000), { regime: 'separacao' }), rngState: seed };
      const a = endYear(base);
      if (a.gameOver || !a.family.divorcedThisYear) continue;
      expect(a.lastReport!.happiness.find((l) => l.label === 'Divórcio')).toBeUndefined();
      const b = endYear(a);
      expect(b.lastReport!.happiness.find((l) => l.label === 'Divórcio')?.delta).toBe(-25);
      expect(b.family.divorcedThisYear).toBe(false);
      return;
    }
    throw new Error('nenhuma semente sorteou divórcio');
  });
});

describe('família: divórcio', () => {
  it('divórcio na comunhão divide metade do ganho no casamento', () => {
    const s = casado(brl(300000), { netWorthAtMarriage: brl(100000) });
    expect(netWorth(s)).toBe(brl(300000));
    const d = divorce(s, 'escolha');
    expect(d.cash).toBe(brl(200000));
    expect(d.currentYear[d.currentYear.length - 1]).toEqual({ label: 'Partilha do divórcio', amount: -brl(100000) });
    expect(d.family.partner).toBeNull();
    expect(d.family.divorcedThisYear).toBe(true);
    expect(d.family.tryingChild).toBe(false);
    expect(d.log[d.log.length - 1].text).toBe('Divórcio de Carla.');
  });
  it('com patrimônio menor que na data não há partilha', () => {
    const d = divorce(casado(brl(50000), { netWorthAtMarriage: brl(100000) }), 'escolha');
    expect(d.cash).toBe(brl(50000));
    expect(d.currentYear.some((l) => l.label === 'Partilha do divórcio')).toBe(false);
  });
  it('separação não divide', () => {
    const d = divorce(casado(brl(300000), { regime: 'separacao', netWorthAtMarriage: 0 }), 'escolha');
    expect(d.cash).toBe(brl(300000));
    expect(d.currentYear.some((l) => l.label === 'Partilha do divórcio')).toBe(false);
  });
  it('divórcio sorteado lança a partilha em lines e já tira da conta', () => {
    const s = casado(brl(300000), { netWorthAtMarriage: brl(100000) });
    const r = familyEvents(s, fixedRng([0]));
    expect(r.state.family.partner).toBeNull();
    expect(r.state.cash).toBe(brl(200000));
    expect(r.lines).toEqual([{ label: 'Partilha do divórcio', amount: -brl(100000) }]);
    expect(r.notes).toContain('Divórcio de Carla.');
  });
  it('divórcio com filho menor de 22 liga a pensão de 20% da renda e tira o filho de casa', () => {
    const s = comFamilia(comRenda(brl(100000)), { partner: parceiro({ regime: 'separacao' }), children: [filho(10), filho(30)] });
    const d = divorce(s, 'escolha');
    expect(d.family.children[0].withEx).toBe(true);
    expect(d.family.children[1].withEx).toBe(false);
    expect(d.family.alimony).toBe(true);
    const pensao = familyCostLines(d, [], brl(60000)).find((l) => l.label === 'Pensão alimentícia');
    expect(pensao?.amount).toBe(-brl(12000));
  });
  it('sem filho menor não há pensão', () => {
    const s = comFamilia(comRenda(0), { partner: parceiro({ regime: 'separacao' }), children: [filho(30)] });
    expect(divorce(s, 'escolha').family.alimony).toBe(false);
  });
  it('chance de divórcio sobe com estresse e infelicidade', () => {
    const base = { ...casado(brl(1000)), happiness: 100 };
    expect(divorceChance(base)).toBeCloseTo(0.02);
    expect(divorceChance({ ...base, cash: -1 })).toBeCloseTo(0.07);
    expect(divorceChance({ ...base, bank: { ...base.bank, revolving: 1 } })).toBeCloseTo(0.07);
    expect(divorceChance({ ...base, happiness: 69 })).toBeCloseTo(0.07);
    expect(divorceChance({ ...base, happiness: 70 })).toBeCloseTo(0.02);
    expect(divorceChance({ ...base, happiness: 50, cash: -1 })).toBeCloseTo(0.12);
  });
});
