import { describe, expect, it } from 'vitest';
import { IMPREVISTOS, type ImprevistoId } from '../config/events';
import { applyAction } from './actions';
import { closingProjection, playerWorkIncome } from './bank';
import { applyImprevisto, drawImprevistos, openYearEvents } from './events';
import { annualCostLines, setHousing } from './lifestyle';
import { brl, formatBRL } from './money';
import { fixedRng, rngFrom, type Rng } from './rng';
import { comRenda } from './testFixtures';
import type { GameState } from './types';
import { previewHappiness } from './wellbeing';
import { annualDebtPayments, endYear, startGame } from './year';

const comSeguro = (s: GameState, ids: Partial<GameState['insurance']>): GameState => ({ ...s, insurance: { ...s.insurance, ...ids } });
// Envolve um rng contando quantos float() ele consome.
const contando = (rng: Rng): { rng: Rng; floats: () => number } => {
  let n = 0;
  const f = (): number => { n += 1; return rng.float(); };
  return {
    floats: () => n,
    rng: { float: f, int: (a, b) => a + Math.floor(f() * (b - a + 1)), uniform: (a, b) => a + f() * (b - a), chance: (p) => f() < p, state: rng.state },
  };
};
const comCarro = (s: GameState): GameState => ({ ...s, car: { tier: 'popular', value: brl(40000) } });
const propria = (s: GameState): GameState => ({ ...s, housing: { kind: 'propria', tier: 'padrao', value: brl(300000), cost: brl(300000) } });
const inquilino = (s: GameState): GameState => ({ ...s, housing: { kind: 'aluguel', tier: 'padrao' } });
const empregado = (s: GameState, extra: Partial<GameState['career']> = {}): GameState => ({
  ...s, career: { ...s.career, current: 'professor', job: 'full', ...extra },
});

describe('sorteio dos imprevistos', () => {
  it('drawImprevistos com fixedRng([0]) sorteia os dois primeiros com condição válida', () => {
    expect(drawImprevistos(comRenda(0), fixedRng([0]))).toEqual(['doenca', 'acidente']);
    // Doença e acidente falham (0.5 > chance): os dois primeiros com condição passam a ser batida e celular.
    expect(drawImprevistos(comCarro(comRenda(0)), fixedRng([0.5, 0.5, 0, 0, 0, 0, 0]))).toEqual(['batida', 'celular']);
  });
  it('consome um sorteio por item com condição, com ou sem acertos', () => {
    const base = comRenda(0);
    const casos: [GameState, number][] = [
      [base, 5], // doenca, acidente, celular, morte_familia, multa
      [comCarro(base), 6], // + batida
      [propria(comCarro(base)), 8], // + conserto, enchente
      [inquilino(base), 7], // + enchente, aluguel
      [empregado(base), 6], // + demissão
    ];
    for (const [s, esperado] of casos) {
      const c = contando(rngFrom(42));
      drawImprevistos(s, c.rng);
      expect(c.floats()).toBe(esperado);
      const c0 = contando(fixedRng([0]));
      drawImprevistos(s, c0.rng);
      expect(c0.floats()).toBe(esperado);
    }
    const comFilhos: GameState = {
      ...base,
      family: {
        ...base.family,
        children: [
          { name: 'A', age: 3, school: 'publica', college: 'publica', withEx: false },
          { name: 'B', age: 5, school: 'publica', college: 'publica', withEx: false },
        ],
      },
    };
    const c = contando(rngFrom(7));
    drawImprevistos(comFilhos, c.rng);
    expect(c.floats()).toBe(7); // 5 + um por filho em casa
  });
  it('demissão só vale com emprego integral, sem influenciador nem aposentado', () => {
    const b = comRenda(0);
    // Sem carro nem casa a ordem é doenca, acidente, celular, demissao, ...
    const soDemissao = (): Rng => fixedRng([1, 1, 1, 0, 1, 1]);
    expect(drawImprevistos(empregado(b), soDemissao())).toEqual(['demissao']);
    expect(drawImprevistos(empregado(b, { current: 'influenciador' }), fixedRng([0]))).not.toContain('demissao');
    expect(drawImprevistos({ ...empregado(b), retired: true }, fixedRng([0]))).not.toContain('demissao');
    expect(drawImprevistos(empregado(b, { job: 'part' }), fixedRng([0]))).not.toContain('demissao');
  });
  it('crise aumenta a chance de demissão', () => {
    const s = empregado(comRenda(0));
    // 0.07 está acima de 0.05 e abaixo de 0.05 × 1.8.
    const rng = (): Rng => fixedRng([1, 1, 1, 0.07, 1, 1]);
    expect(drawImprevistos(s, rng())).not.toContain('demissao');
    const crise: GameState = { ...s, economy: { ...s.economy, current: { ...s.economy.current, phase: 'crise' } } };
    expect(drawImprevistos(crise, rng())).toContain('demissao');
  });
});

// Faixa de custo do imprevisto na config (os testes leem a config para não fixar o valor inicial).
const custo = (id: ImprevistoId): [number, number] => IMPREVISTOS.find((d) => d.id === id)!.custo!;
const felicidade = (id: ImprevistoId): number => IMPREVISTOS.find((d) => d.id === id)!.felicidade!;
const meio = ([min, max]: [number, number]): number => Math.round(min + 0.5 * (max - min));

describe('efeito dos imprevistos', () => {
  it('doença com plano de saúde paga metade do custo e da perda', () => {
    // 0.5: custo no meio da faixa; saúde −20 + 0.5 × 10 = −15.
    const cheio = meio(custo('doenca'));
    const metade = Math.round(cheio * 0.5);
    const sem = applyImprevisto(comRenda(brl(100000)), 'doenca', fixedRng([0.5]));
    expect(sem.lines).toEqual([{ label: 'Doença', amount: -cheio }]);
    expect(sem.state.events.pendingHealth).toEqual([{ label: 'Doença', delta: -15 }]);
    const com = applyImprevisto(comSeguro(comRenda(brl(100000)), { saude: true }), 'doenca', fixedRng([0.5]));
    expect(com.lines).toEqual([{ label: 'Doença', amount: -metade }]);
    expect(com.state.events.pendingHealth).toEqual([{ label: 'Doença', delta: -7 }]);
    expect(com.state.cash).toBe(brl(100000) - metade);
    expect(com.state.currentYear.at(-1)).toEqual({ label: 'Doença', amount: -metade });
    expect(com.card.kind).toBe('imprevisto');
    expect(com.card.text).toContain('O plano de saúde pagou metade.');
    expect(com.card.resolved).toBe(false);
  });
  it('batida com seguro auto paga 10%', () => {
    const s = comCarro(comRenda(brl(100000)));
    const sem = applyImprevisto(s, 'batida', fixedRng([0]));
    expect(sem.lines).toEqual([{ label: 'Batida de carro', amount: -custo('batida')[0] }]);
    expect(sem.state.events.pendingHappiness).toEqual([{ label: 'Batida de carro', delta: -3 }]);
    const com = applyImprevisto(comSeguro(s, { auto: true }), 'batida', fixedRng([0]));
    expect(com.lines).toEqual([{ label: 'Batida de carro', amount: -Math.round(custo('batida')[0] * 0.1) }]);
  });
  it('conserto com residencial paga 30%; enchente com residencial não paga nada', () => {
    const s = propria(comRenda(brl(100000)));
    expect(applyImprevisto(s, 'conserto', fixedRng([0])).lines).toEqual([{ label: 'Conserto na casa', amount: -300000 }]);
    expect(applyImprevisto(comSeguro(s, { residencial: true }), 'conserto', fixedRng([0])).lines)
      .toEqual([{ label: 'Conserto na casa', amount: -90000 }]);
    expect(applyImprevisto(s, 'enchente', fixedRng([0])).lines).toEqual([{ label: 'Enchente', amount: -custo('enchente')[0] }]);
    const coberta = applyImprevisto(comSeguro(s, { residencial: true }), 'enchente', fixedRng([0]));
    expect(coberta.lines).toEqual([]);
    expect(coberta.state.cash).toBe(s.cash);
  });
  it('acidente com seguro de vida: paga metade do que sobrar depois do plano; morte na família custa 0', () => {
    const s = comRenda(brl(100000));
    // Custo mínimo da faixa; plano paga metade; vida paga metade do resto. Saúde −25 → −12 (Math.round de −12,5).
    const minimo = custo('acidente')[0];
    const r = applyImprevisto(comSeguro(s, { saude: true, vida: true }), 'acidente', fixedRng([0]));
    expect(r.lines).toEqual([{ label: 'Acidente', amount: -(minimo / 2 - Math.round(minimo / 4)) }]);
    expect(r.state.events.pendingHealth).toEqual([{ label: 'Acidente', delta: -12 }]);
    expect(applyImprevisto(comSeguro(s, { vida: true }), 'acidente', fixedRng([0])).lines).toEqual([{ label: 'Acidente', amount: -(minimo - Math.round(minimo / 2)) }]);
    expect(applyImprevisto(s, 'morte_familia', fixedRng([0])).lines).toEqual([{ label: 'Morte na família', amount: -custo('morte_familia')[0] }]);
    const coberta = applyImprevisto(comSeguro(s, { vida: true }), 'morte_familia', fixedRng([0]));
    expect(coberta.lines).toEqual([]);
    expect(coberta.state.events.pendingHappiness).toEqual([{ label: 'Morte na família', delta: felicidade('morte_familia') }]);
  });
  it('demissão tira os meses de salário e paga o seguro-desemprego até 5 parcelas', () => {
    // Renda de 30.000/ano: 80% do líquido mensal (≈1.846) fica abaixo do teto.
    const s = comRenda(brl(10000), brl(30000));
    const renda = playerWorkIncome(s);
    const mensal = Math.round((0.8 * renda) / 13);
    const curto = applyImprevisto(s, 'demissao', fixedRng([0])); // int(3, 12) com 0 → 3 meses
    expect(curto.lines[0]).toEqual({ label: 'Demissão: 3 meses sem salário', amount: -Math.round((renda * 3) / 13) });
    expect(curto.lines[1]).toEqual({ label: 'Seguro-desemprego', amount: 3 * mensal });
    const longo = applyImprevisto(s, 'demissao', fixedRng([0.99])); // 12 meses, mas só 5 parcelas
    expect(longo.lines[0]).toEqual({ label: 'Demissão: 12 meses sem salário', amount: -Math.round((renda * 12) / 13) });
    expect(longo.lines[1]).toEqual({ label: 'Seguro-desemprego', amount: 5 * mensal });
    expect(longo.state.events.pendingHappiness).toEqual([{ label: 'Demissão', delta: felicidade('demissao') }]);
    // Salário alto: a parcela fica no teto (price do teto; índice de preços 1 no ano 1).
    const rico = comRenda(0, brl(600000));
    const r = applyImprevisto(rico, 'demissao', fixedRng([0.99]));
    expect(r.lines[1]).toEqual({ label: 'Seguro-desemprego', amount: 5 * 242400 });
    // O seguro-desemprego não conta como renda de trabalho.
    expect(playerWorkIncome(r.state)).toBe(playerWorkIncome(rico));
  });
  it('aumento de aluguel vale a partir da próxima abertura e zera ao mudar de casa', () => {
    const s = inquilino(comRenda(brl(100000)));
    const r = applyImprevisto(s, 'aluguel', fixedRng([0.5]));
    expect(r.lines).toEqual([]);
    expect(r.state.cash).toBe(s.cash);
    expect(r.state.events.rentFactor).toBeCloseTo(1.15);
    const aluguel = (st: GameState): number => -annualCostLines(st, 0).find((l) => l.label === 'Aluguel')!.amount;
    expect(aluguel(r.state)).toBe(Math.round(aluguel(s) * 1.15));
    const volta = setHousing(r.state, { kind: 'aluguel', tier: 'economica' });
    expect(volta.ok && volta.state.events.rentFactor).toBe(1);
  });
  it('aluguel: morar na mesma casa não zera o fator; mudar de casa zera', () => {
    const s = { ...inquilino(comRenda(brl(100000))), events: { ...comRenda(0).events, rentFactor: 1.3 } };
    const igual = setHousing(s, { kind: 'aluguel', tier: 'padrao' });
    expect(igual.ok && igual.state).toBe(s);
    expect(igual.ok && igual.state.events.rentFactor).toBe(1.3);
    const outra = setHousing(s, { kind: 'aluguel', tier: 'economica' });
    expect(outra.ok && outra.state.events.rentFactor).toBe(1);
  });
  it('cartão do imprevisto informa a perda de saúde e de felicidade do fim do ano', () => {
    const r = applyImprevisto(comRenda(brl(100000)), 'acidente', fixedRng([0]));
    expect(r.card.text).toContain('Saúde −25 no fim do ano.');
    const b = applyImprevisto(comCarro(comRenda(brl(100000))), 'batida', fixedRng([0]));
    expect(b.card.text).toContain('Felicidade −3 no fim do ano.');
  });
  it('cada imprevisto entra no diário com texto curto; a crise também', () => {
    const s = comRenda(brl(100000));
    const r = applyImprevisto(s, 'doenca', fixedRng([0]));
    expect(r.state.log).toHaveLength(s.log.length + 1);
    expect(r.state.log.at(-1)).toEqual({ age: s.age, text: `Imprevisto: doença, custou ${formatBRL(-r.lines[0].amount)}.` });
    const eco = (phase: 'normal' | 'crise', year: number) => ({ year, ipca: 0.04, selic: 0.1, phase });
    const base = { ...comRenda(brl(100000)), year: 3, age: 20 };
    const aberto = openYearEvents({ ...base, economy: { ...base.economy, current: eco('crise', 3), history: [eco('normal', 2)] } });
    const imprevistos = aberto.events.cards.filter((c) => c.kind === 'imprevisto').length;
    expect(aberto.log).toHaveLength(base.log.length + imprevistos + 1);
    expect(aberto.log.some((l) => l.text === 'Aviso: crise econômica.')).toBe(true);
  });
  it('imprevisto que deixa a conta negativa aparece na prévia', () => {
    const s = comRenda(brl(1000));
    const antes = closingProjection(s).cashAfter;
    const gasto = meio(custo('acidente'));
    const r = applyImprevisto(s, 'acidente', fixedRng([0.5])); // custo no meio da faixa
    expect(r.state.cash).toBe(brl(1000) - gasto);
    expect(r.state.cash).toBeLessThan(0);
    const proj = closingProjection(r.state);
    expect(proj.cashAfter).toBeLessThan(antes - gasto + brl(1000));
    expect(proj.limit).toBeGreaterThan(0);
  });
  it('saúde e felicidade pendentes entram no extrato do fechamento e somem depois', () => {
    const s = { ...comRenda(brl(100000)), health: 80 };
    const r = applyImprevisto(s, 'doenca', fixedRng([0.5]));
    const fim = endYear(r.state);
    expect(fim.lastReport!.health).toContainEqual({ label: 'Doença', delta: -15 });
    expect(fim.events.pendingHealth).toEqual([]);
    // O que sobra pertence aos imprevistos do ano novo (cada um tem seu cartão); os do ano velho foram zerados.
    const titulos = fim.events.cards.map((c) => c.title);
    expect(fim.events.pendingHappiness.every((l) => titulos.includes(l.label))).toBe(true);
    expect(fim.events.pendingHealth.every((l) => titulos.includes(l.label))).toBe(true);
    expect(fim.events.pendingHealth.filter((l) => l.label === 'Doença' && l.delta === -15)).toEqual([]);
    const b = applyImprevisto(comCarro(comRenda(brl(100000))), 'batida', fixedRng([0]));
    expect(b.state.events.pendingHappiness).toHaveLength(1);
    expect(endYear(b.state).lastReport!.happiness).toContainEqual({ label: 'Batida de carro', delta: -3 });
  });
  it('prévia de felicidade vê a felicidade pendente de um imprevisto', () => {
    const s = comCarro(comRenda(brl(100000)));
    const antes = previewHappiness(s, annualDebtPayments(s), brl(60000));
    const r = applyImprevisto(s, 'batida', fixedRng([0]));
    expect(previewHappiness(r.state, annualDebtPayments(r.state), brl(60000))).toBe(antes - 3);
  });
});

describe('abertura do ano', () => {
  it('ano 1 não sorteia nada', () => {
    const s = startGame('Ana', '👩', 5);
    expect(s.events.cards).toEqual([]);
    expect(openYearEvents(s)).toBe(s);
    expect(s.events.rngState).toBe(startGame('Ana', '👩', 5).events.rngState);
  });
  it('do ano 2 em diante sorteia com o rng dos eventos, zera cartões velhos e avança o estado', () => {
    const base = { ...startGame('Ana', '👩', 5), year: 2, age: 19 };
    const velho = { ...base, events: { ...base.events, cards: [{ id: '1-1', kind: 'aviso' as const, title: 'x', text: 'y', resolved: false }] } };
    const r = openYearEvents(velho);
    expect(r.events.cards.find((c) => c.id === '1-1')).toBeUndefined();
    expect(r.events.rngState).not.toBe(base.events.rngState);
    r.events.cards.forEach((c, i) => expect(c.id).toBe(`2-${i + 1}`));
    expect(r.events.cards.filter((c) => c.kind === 'imprevisto').length).toBeLessThanOrEqual(2);
  });
  it('crise que começa no ano gera cartão de aviso', () => {
    const base = { ...startGame('Ana', '👩', 5), year: 3, age: 20 };
    const eco = (phase: 'normal' | 'crise', year: number) => ({ year, ipca: 0.04, selic: 0.1, phase });
    const nova = openYearEvents({ ...base, economy: { ...base.economy, current: eco('crise', 3), history: [eco('normal', 2)] } });
    expect(nova.events.cards[0]).toMatchObject({ kind: 'aviso', title: 'Crise econômica', id: '3-1' });
    const seguida = openYearEvents({ ...base, economy: { ...base.economy, current: eco('crise', 3), history: [eco('crise', 2)] } });
    expect(seguida.events.cards.some((c) => c.kind === 'aviso')).toBe(false);
  });
  it('rng principal e da economia ficam iguais com ou sem imprevistos', () => {
    const a = { ...startGame('Ana', '👩', 9), year: 4, age: 21 };
    const b = { ...a, events: { ...a.events, rngState: (a.events.rngState + 12345) >>> 0 } };
    const ra = openYearEvents(a);
    const rb = openYearEvents(b);
    expect(ra.rngState).toBe(a.rngState);
    expect(rb.rngState).toBe(a.rngState);
    expect(ra.economy).toEqual(a.economy);
    expect(rb.economy).toEqual(a.economy);
    // Dois estados que só diferem em events.rngState fecham o ano com o mesmo rng principal e a mesma economia.
    const s0 = { ...startGame('Ana', '👩', 9), cash: brl(100000) };
    const s1 = { ...s0, events: { ...s0.events, rngState: 777 } };
    const e0 = endYear(s0);
    const e1 = endYear(s1);
    expect(e1.rngState).toBe(e0.rngState);
    expect(e1.economy).toEqual(e0.economy);
  });
});

describe('DISMISS_CARD', () => {
  it('marca o cartão e recusa id inexistente', () => {
    const base = startGame('Ana', '👩', 5);
    const card = { id: '2-1', kind: 'aviso' as const, title: 'a', text: 'b', resolved: false };
    const s = { ...base, events: { ...base.events, cards: [card] } };
    const r = applyAction(s, { type: 'DISMISS_CARD', id: '2-1' });
    expect(r.ok && r.state.events.cards[0].resolved).toBe(true);
    expect(applyAction(s, { type: 'DISMISS_CARD', id: '9-9' })).toEqual({ ok: false, error: 'Cartão não encontrado.' });
  });
});
