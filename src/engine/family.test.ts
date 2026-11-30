import { describe, expect, it } from 'vitest';
import { DIVORCIO } from '../config/family';
import { ALUGUEL_MENSAL, CUSTO_VIDA_SOZINHO_MENSAL, LAZER } from '../config/lifestyle';
import { cardLimit, creditLimit, incomeOfYear, playerWorkIncome } from './bank';
import { acceptDate, childMonthlyCost, divorce, divorceChance, divorceSettlement, endRelationship, familyCostLines, familyEvents, familyIncomeLines, partnerAnnualNet, propose } from './family';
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
  it('novo jogo tem família vazia, versão 5', () => {
    const s = newGame('Ana', '👩', 1);
    expect(s.version).toBe(5);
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
    expect(custoVida).toBe(-CUSTO_VIDA_SOZINHO_MENSAL * 12);
    expect(aluguel).toBe(-ALUGUEL_MENSAL.padrao * 12);
    const c = linha(annualCostLines(s, brl(60000)), 'Contribuição do cônjuge');
    expect(c?.amount).toBe(Math.round(0.5 * -(custoVida + aluguel)));
    expect(c?.amount).toBe(((CUSTO_VIDA_SOZINHO_MENSAL + ALUGUEL_MENSAL.padrao) * 12) / 2);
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
  it('partilha sem caixa vende CDB em vez de abrir cheque especial', () => {
    const s = { ...casado(0), investments: { cdb: { value: brl(1000000), cost: brl(1000000), pledged: false } } };
    const d = divorce(s, 'escolha');
    expect(d.currentYear.some((l) => l.label === 'Partilha do divórcio' && l.amount === -brl(500000))).toBe(true);
    expect(d.currentYear.some((l) => l.label.startsWith('Venda forçada'))).toBe(true);
    expect(d.cash).toBeGreaterThanOrEqual(0);
    expect(d.investments.cdb!.value).toBeLessThan(brl(1000000));
  });
  it('casou com patrimônio negativo: partilha só sobre o ganho acima de 0', () => {
    const s = casado(brl(300000), { netWorthAtMarriage: -brl(200000) });
    expect(divorceSettlement(s)).toBe(brl(150000));
    expect(divorce(s, 'escolha').cash).toBe(brl(150000));
  });
  it('com patrimônio atual negativo não há partilha', () => {
    const s = casado(-brl(1000), { netWorthAtMarriage: -brl(5000) });
    expect(divorceSettlement(s)).toBe(0);
    const d = divorce(s, 'escolha');
    expect(d.cash).toBe(-brl(1000));
    expect(d.currentYear.some((l) => l.label === 'Partilha do divórcio')).toBe(false);
  });
  it('divórcio sorteado no endYear lança a partilha no extrato do ano', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const a = endYear({ ...casado(brl(300000)), rngState: seed });
      if (a.gameOver || !a.family.divorcedThisYear) continue;
      expect(a.lastReport!.money.some((l) => l.label === 'Partilha do divórcio')).toBe(true);
      return;
    }
    throw new Error('nenhuma semente sorteou divórcio');
  });
  it('pensão usa só a renda do jogador, mesmo casado de novo em comunhão', () => {
    const base = comFamilia(comRenda(brl(100000)), {
      partner: parceiro(), alimony: true, children: [filho(5, { withEx: true })],
    });
    const s = { ...base, currentYear: [...base.currentYear, { label: 'Salário do cônjuge (engenheira(o))', amount: brl(114000) }] };
    expect(incomeOfYear(s)).toBeGreaterThan(playerWorkIncome(s));
    expect(playerWorkIncome(s)).toBe(brl(60000));
    expect(linha(familyCostLines(s, [], playerWorkIncome(s)), 'Pensão')?.amount).toBe(-brl(12000));
    const sem = { ...s, currentYear: s.currentYear.filter((l) => !l.label.startsWith('Salário do cônjuge')) };
    expect(annualExpenses(s)).toBe(annualExpenses(sem));
  });
  it('childMonthlyCost devolve faixa e mensal da linha de custo', () => {
    const s = comRenda(0);
    expect(childMonthlyCost(s, filho(10, { school: 'particular' }))).toEqual({ faixa: 'escola particular', mensal: brl(1400) });
  });
  it('chance de divórcio sobe com estresse e infelicidade', () => {
    const base = { ...casado(brl(1000)), happiness: 100 };
    const { base: chance, estresse, infeliz } = DIVORCIO;
    expect(divorceChance(base)).toBeCloseTo(chance);
    expect(divorceChance({ ...base, cash: -1 })).toBeCloseTo(chance + estresse);
    expect(divorceChance({ ...base, bank: { ...base.bank, revolving: 1 } })).toBeCloseTo(chance + estresse);
    expect(divorceChance({ ...base, happiness: 69 })).toBeCloseTo(chance + infeliz);
    expect(divorceChance({ ...base, happiness: 70 })).toBeCloseTo(chance);
    expect(divorceChance({ ...base, happiness: 50, cash: -1 })).toBeCloseTo(chance + estresse + infeliz);
  });
});

const childrenAtHomeNames = (s: GameState): string[] => s.family.children.filter((c) => !c.withEx && c.age < 22).map((c) => c.name);

describe('família: filhos', () => {
  const casalIdade = (age: number, over: Partial<GameState['family']> = {}): GameState => ({ ...comFamilia(comRenda(brl(1000000)), { partner: parceiro(), ...over }), age });
  it('tentar filho só casado e até 45 anos', () => {
    expect(err(applyAction(comRenda(0), { type: 'TRY_CHILD', on: true }))).toBe('Você precisa estar casado.');
    expect(err(applyAction(namorando(), { type: 'TRY_CHILD', on: true }))).toBe('Você precisa estar casado.');
    expect(err(applyAction(casalIdade(46), { type: 'TRY_CHILD', on: true }))).toBe('Depois dos 45 anos o jogo não sorteia mais filhos.');
    expect(okR(applyAction(casalIdade(45), { type: 'TRY_CHILD', on: true })).family.tryingChild).toBe(true);
    expect(okR(applyAction(casalIdade(45, { tryingChild: true }), { type: 'TRY_CHILD', on: false })).family.tryingChild).toBe(false);
    // desligar é sempre permitido, mesmo depois dos 45
    expect(okR(applyAction(casalIdade(60, { tryingChild: true }), { type: 'TRY_CHILD', on: false })).family.tryingChild).toBe(false);
  });
  it('nascimento com fixedRng: tentando nasce; sem tentar só com a chance de surpresa', () => {
    // 1º valor: chance de nascer; 2º: nome (índice 0 = Ana); 3º: divórcio (0.99 = não)
    const tentando = familyEvents(casalIdade(30, { tryingChild: true }), fixedRng([0.59, 0, 0.99]));
    expect(tentando.state.family.children).toEqual([{ name: 'Ana', age: 0, school: 'publica', college: 'publica', withEx: false }]);
    expect(tentando.state.family.bornThisYear).toBe(1);
    expect(tentando.state.log.some((l) => l.text === 'Nasceu Ana!')).toBe(true);
    expect(familyEvents(casalIdade(30, { tryingChild: true }), fixedRng([0.61, 0, 0.99])).state.family.children).toHaveLength(0);
    expect(familyEvents(casalIdade(30), fixedRng([0.04, 0, 0.99])).state.family.children).toHaveLength(1);
    expect(familyEvents(casalIdade(30), fixedRng([0.06, 0, 0.99])).state.family.children).toHaveLength(0);
    expect(familyEvents(casalIdade(46, { tryingChild: true }), fixedRng([0, 0, 0.99])).state.family.children).toHaveLength(0);
    expect(familyEvents(comRenda(0), fixedRng([0.99])).state.family.children).toHaveLength(0);
  });
  it('filhos envelhecem e saem de casa aos 22, desligando a pensão do último', () => {
    const s = comFamilia(comRenda(0), { children: [filho(21, { withEx: true }), filho(5, { name: 'Leo' }), filho(21, { name: 'Zeca' })], alimony: true });
    const r = familyEvents({ ...s, age: 40 }, fixedRng([0.99]));
    expect(r.state.family.children.map((c) => c.age)).toEqual([22, 6, 22]);
    expect(r.state.family.alimony).toBe(false);
    expect(childrenAtHomeNames(r.state)).toEqual(['Leo']);
    expect(r.state.log.some((l) => l.text === 'Zeca saiu de casa.')).toBe(true);
    expect(r.state.log.some((l) => l.text === 'Bia saiu de casa.')).toBe(false); // já estava com o ex
    expect(r.state.log.some((l) => l.text === 'Leo saiu de casa.')).toBe(false);
    const ainda = familyEvents({ ...comFamilia(comRenda(0), { children: [filho(10, { withEx: true })], alimony: true }), age: 40 }, fixedRng([0.99]));
    expect(ainda.state.family.alimony).toBe(true);
  });
  it('escola particular aumenta o custo do filho', () => {
    const s = comFamilia(comRenda(0), { children: [filho(10)] });
    const pub = linha(familyCostLines(s, [], 0), 'Filho: Bia')!.amount;
    const r = okR(applyAction(s, { type: 'SET_SCHOOL', index: 0, school: 'particular' }));
    expect(r.family.children[0].school).toBe('particular');
    expect(linha(familyCostLines(r, [], 0), 'Filho: Bia')!.amount).toBeLessThan(pub);
    const f = okR(applyAction(s, { type: 'SET_SCHOOL', index: 0, college: 'particular' }));
    expect(f.family.children[0]).toMatchObject({ school: 'publica', college: 'particular' });
  });
  it('SET_SCHOOL com índice inválido recusado', () => {
    const s = comFamilia(comRenda(0), { children: [filho(10)] });
    expect(err(applyAction(s, { type: 'SET_SCHOOL', index: 1, school: 'particular' }))).toBe('Filho não encontrado.');
    expect(err(applyAction(s, { type: 'SET_SCHOOL', index: -1, school: 'particular' }))).toBe('Filho não encontrado.');
  });
});

describe('família: felicidade dos filhos', () => {
  const renda = brl(60000);
  it('nascimento dá +15 no ano seguinte', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const base = { ...comFamilia(comRenda(brl(1000000)), { partner: parceiro({ regime: 'separacao' }), tryingChild: true }), rngState: seed };
      const a = endYear(base);
      if (a.gameOver || a.family.bornThisYear !== 1 || a.family.divorcedThisYear) continue;
      expect(a.lastReport!.happiness.find((l) => l.label === 'Nascimento')).toBeUndefined();
      const b = endYear({ ...a, family: { ...a.family, tryingChild: false }, rngState: 1 });
      expect(b.lastReport!.happiness.find((l) => l.label === 'Nascimento')?.delta).toBe(15);
      expect(b.family.bornThisYear).toBe(0);
      return;
    }
    throw new Error('nenhuma semente sorteou nascimento');
  });
  it('nascimento múltiplo soma e a linha só aparece com bornThisYear > 0', () => {
    const s = comFamilia(comRenda(0), { bornThisYear: 2 });
    expect(happinessLines(s, 0, renda).find((l) => l.label === 'Nascimento')?.delta).toBe(30);
    expect(happinessLines(comRenda(0), 0, renda).find((l) => l.label === 'Nascimento')).toBeUndefined();
  });
  it('2 filhos em casa econômica dão −5', () => {
    const dois = [filho(5), filho(8, { name: 'Leo' })];
    const alug = { ...comFamilia(comRenda(0), { children: dois }), housing: { kind: 'aluguel' as const, tier: 'economica' as const } };
    const nome = 'Família grande em casa econômica';
    expect(happinessLines(alug, 0, renda).find((l) => l.label === nome)?.delta).toBe(-5);
    const propria = { ...alug, housing: { kind: 'propria' as const, tier: 'economica' as const, value: 0, cost: 0 } };
    expect(happinessLines(propria, 0, renda).find((l) => l.label === nome)?.delta).toBe(-5);
    expect(happinessLines({ ...alug, housing: { kind: 'aluguel', tier: 'padrao' } }, 0, renda).find((l) => l.label === nome)).toBeUndefined();
    expect(happinessLines({ ...alug, housing: { kind: 'pais' } }, 0, renda).find((l) => l.label === nome)).toBeUndefined();
    const um = { ...alug, family: { ...alug.family, children: [filho(5)] } };
    expect(happinessLines(um, 0, renda).find((l) => l.label === nome)).toBeUndefined();
    const umFora = { ...alug, family: { ...alug.family, children: [filho(5), filho(30)] } };
    expect(happinessLines(umFora, 0, renda).find((l) => l.label === nome)).toBeUndefined();
  });
  it('lazer em família vale o dobro (o extra decrescente vem antes de multiplicar)', () => {
    const solo = { ...comRenda(0), leisureThisYear: ['viagem_nacional' as const], streaks: { 'leisure:viagem_nacional': 2 } };
    const viagem = LAZER.viagem_nacional.felicidade - 2;
    expect(happinessLines(solo, 0, renda).find((l) => l.label === 'Viagem nacional')?.delta).toBe(viagem);
    const comFilho = { ...solo, family: { ...solo.family, children: [filho(5)] } };
    expect(happinessLines(comFilho, 0, renda).find((l) => l.label === 'Viagem nacional')?.delta).toBe(2 * viagem);
    const casal = { ...solo, family: { ...solo.family, partner: parceiro() } };
    expect(happinessLines(casal, 0, renda).find((l) => l.label === 'Viagem nacional')?.delta).toBe(2 * viagem);
    const namoro = { ...solo, family: { ...solo.family, partner: parceiro({ stage: 'namoro' as const }) } };
    expect(happinessLines(namoro, 0, renda).find((l) => l.label === 'Viagem nacional')?.delta).toBe(viagem);
  });
});

describe('família: velhice', () => {
  const velho = (cash: number, over: Partial<GameState> = {}): GameState => ({
    ...comFamilia(comRenda(cash), { children: [filho(30)] }), age: 65, ...over,
  });
  it('filho ajuda quem está com pouco dinheiro e pede ajuda a quem está rico', () => {
    // 1º valor: chance; 2º: uniform(5.000, 20.000) = 12.500
    const pobre = familyEvents(velho(brl(1000)), fixedRng([0, 0.5]));
    expect(pobre.lines).toEqual([{ label: 'Ajuda de um filho', amount: 1250000 }]);
    expect(pobre.state.cash).toBe(brl(1000) + 1250000);
    expect(pobre.state.log.some((l) => l.text.startsWith('Ajuda de um filho'))).toBe(true);

    const rico = familyEvents(velho(brl(2000000)), fixedRng([0, 0.5]));
    expect(rico.lines).toEqual([{ label: 'Ajuda a um filho', amount: -1250000 }]);
    expect(rico.state.cash).toBe(brl(2000000) - 1250000);

    expect(familyEvents(velho(brl(1000)), fixedRng([0.1, 0.5])).lines).toEqual([]); // chance 0.1: 0.1 não sorteia
    expect(familyEvents(velho(brl(50000)), fixedRng([0, 0.5])).lines).toEqual([]); // entre pobre e rico
    expect(familyEvents(velho(brl(1000), { age: 64 }), fixedRng([0, 0.5])).lines).toEqual([]);
    expect(familyEvents(velho(brl(1000), { family: { ...defaultFamily(), children: [filho(20)] } }), fixedRng([0, 0.5])).lines).toEqual([]);
  });
  it('limiares passam pelo índice de preços', () => {
    const caro = velho(brl(30000), { priceIndex: 2 }); // pobreAbaixo = 40.000
    expect(familyEvents(caro, fixedRng([0, 0.5])).lines[0].label).toBe('Ajuda de um filho');
    expect(familyEvents(caro, fixedRng([0, 0.5])).lines[0].amount).toBe(2500000);
  });
});
