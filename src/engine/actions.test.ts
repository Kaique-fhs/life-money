import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { INFLUENCER, QUALIFICACOES } from '../config/careers';
import { brl } from './money';
import { comRenda } from './testFixtures';
import { startGame } from './year';
import type { GameState } from './types';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const withJob = (s: GameState, extra: Partial<GameState['career']> = {}): GameState => ({
  ...s, cash: brl(1000000), career: { ...s.career, current: 'professor', job: 'full', experience: 5, graduated: ['licenciatura'], ...extra },
});
// Bootcamp pede o curso online concluído (ADR-005).
const comCursoOnline = (s: GameState): GameState => ({ ...s, career: { ...s.career, qualificacoesFeitas: ['curso_online'] } });

describe('applyAction', () => {
  it('TAKE_JOB aos 17 vira jovem aprendiz (meio período)', () => {
    const s = startGame('A', 'x', 1);
    expect(s.age).toBe(17);
    expect(ok(s, { type: 'TAKE_JOB', career: 'sem_formacao' }).career.job).toBe('part');
  });
  it('rejeita qualquer ação após gameOver', () => {
    const s = { ...startGame('A', 'x', 1), gameOver: { reason: 'morte', age: 80 } } as GameState;
    expect(applyAction(s, { type: 'END_YEAR' })).toEqual({ ok: false, error: 'O jogo terminou.' });
    expect(applyAction(s, { type: 'BUY_CAR', tier: 'popular' })).toEqual({ ok: false, error: 'O jogo terminou.' });
  });
  it('lazer no cartão via ação', () => {
    const r = applyAction(comRenda(0), { type: 'DO_LEISURE', id: 'restaurantes', pay: 'cartao' });
    expect(r.ok && r.state.bank.cardInvoice).toBe(brl(2400));
  });
  it('rejeita compra sem saldo', () => {
    expect(applyAction(startGame('A', 'x', 1), { type: 'DO_LEISURE', id: 'viagem_internacional' })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('rejeita cursinho e bootcamp sem saldo', () => {
    const s = startGame('A', 'x', 1);
    expect(applyAction(s, { type: 'TAKE_ENEM', cursinho: true })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
    expect(applyAction(comCursoOnline(s), { type: 'ENROLL_PRIVATE', course: 'bootcamp', fies: false, partTime: false })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('bootcamp sem o curso online é recusado', () => {
    expect(applyAction({ ...startGame('A', 'x', 1), cash: brl(100000) }, { type: 'ENROLL_PRIVATE', course: 'bootcamp', fies: false, partTime: false }))
      .toEqual({ ok: false, error: 'Precisa concluir Curso online antes.' });
  });
  it('não aceita emprego de professor sem formação', () => {
    expect(applyAction(startGame('A', 'x', 1), { type: 'TAKE_JOB', career: 'professor' })).toEqual({ ok: false, error: 'Você precisa se formar antes.' });
  });
  it('emprego sem formação gera salário no ano seguinte', () => {
    const r = applyAction(startGame('A', 'x', 1), { type: 'TAKE_JOB', career: 'sem_formacao' }); if (!r.ok) throw 0;
    const next = applyAction({ ...r.state, cash: brl(5000) }, { type: 'END_YEAR' }); if (!next.ok) throw 0;
    expect(next.state.currentYear[0].label).toBe('Salário líquido (Sem formação)');
    expect(next.state.currentYear[0].amount).toBeGreaterThan(0);
  });
  it('matrícula particular começa no ano seguinte', () => {
    const g = startGame('A', 'x', 1);
    const r = applyAction({ ...g, career: { ...g.career, enem: { ...g.career.enem, melhorNota: 450 } } }, { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: true, partTime: false }); if (!r.ok) throw 0;
    expect(r.state.career.pendingStudy).toMatchObject({ courseId: 'licenciatura', mode: 'particular', fies: true, yearsTotal: 4 });
  });

  it('QUIT_JOB zera o emprego e mantém a carreira', () => {
    const s = ok(withJob(startGame('A', 'x', 1)), { type: 'QUIT_JOB' });
    expect(s.career.job).toBe('none');
    expect(s.career.current).toBe('professor');
  });
  it('TAKE_JOB zera a experiência ao trocar de carreira e mantém na mesma', () => {
    const base = withJob({ ...startGame('A', 'x', 1), age: 18 }, { experience: 5, graduated: ['licenciatura'] });
    expect(ok(base, { type: 'TAKE_JOB', career: 'professor' }).career.experience).toBe(5);
    const t = ok(base, { type: 'TAKE_JOB', career: 'sem_formacao' });
    expect(t.career).toMatchObject({ current: 'sem_formacao', experience: 0, job: 'full' });
  });
  it('TAKE_JOB bloqueado em estudo integral', () => {
    const s = ok(startGame('A', 'x', 1), { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: false, partTime: false });
    expect(applyAction(s, { type: 'TAKE_JOB', career: 'sem_formacao' })).toEqual({ ok: false, error: 'Você está estudando em tempo integral.' });
  });
  it('TAKE_JOB durante estudo em meio período grava job part', () => {
    const base = startGame('A', 'x', 1);
    const study = { courseId: 'licenciatura' as const, mode: 'particular' as const, fies: false, partTime: true, yearsDone: 0, yearsTotal: 6 };
    const emCurso = ok({ ...base, career: { ...base.career, study } }, { type: 'TAKE_JOB', career: 'sem_formacao' });
    expect(emCurso.career).toMatchObject({ current: 'sem_formacao', job: 'part' });
    const pendente = ok({ ...base, career: { ...base.career, pendingStudy: study } }, { type: 'TAKE_JOB', career: 'sem_formacao' });
    expect(pendente.career.job).toBe('part');
  });
  it('ENROLL_PRIVATE de medicina em meio período é recusado', () => {
    expect(applyAction(startGame('A', 'x', 1), { type: 'ENROLL_PRIVATE', course: 'medicina', fies: false, partTime: true }))
      .toEqual({ ok: false, error: 'Este curso não permite estudar e trabalhar.' });
  });
  it('programador aceita bootcamp formado', () => {
    const s = withJob(startGame('A', 'x', 1), { graduated: ['bootcamp'] });
    expect(ok(s, { type: 'TAKE_JOB', career: 'programador' }).career.current).toBe('programador');
  });
  it('FIES no bootcamp é recusado e bootcamp cobra o custo na hora', () => {
    const s = comCursoOnline({ ...startGame('A', 'x', 1), cash: brl(100000) });
    expect(applyAction(s, { type: 'ENROLL_PRIVATE', course: 'bootcamp', fies: true, partTime: false })).toEqual({ ok: false, error: 'O FIES não financia este curso.' });
    const r = ok(s, { type: 'ENROLL_PRIVATE', course: 'bootcamp', fies: false, partTime: false });
    expect(r.cash).toBe(s.cash - 1500000);
    expect(r.currentYear.at(-1)).toEqual({ label: 'Bootcamp de programação', amount: -1500000 });
    expect(r.career.pendingStudy).toMatchObject({ courseId: 'bootcamp', yearsTotal: 1 });
  });
  it('recusa matrícula com curso em andamento', () => {
    const s = ok(startGame('A', 'x', 1), { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: false, partTime: false });
    expect(applyAction(s, { type: 'ENROLL_PRIVATE', course: 'computacao', fies: false, partTime: false })).toEqual({ ok: false, error: 'Você já tem um curso em andamento.' });
  });
  it('cursinho do ENEM cobra na hora e grava a inscrição', () => {
    const s = { ...startGame('A', 'x', 1), cash: brl(100000) };
    const r = ok(s, { type: 'TAKE_ENEM', cursinho: true });
    expect(r.cash).toBe(s.cash - 600000);
    expect(r.currentYear.at(-1)).toEqual({ label: 'Cursinho', amount: -600000 });
    expect(r.career.enem.inscrito).toEqual({ cursinho: true });
  });
  it('qualificação exige carreira em tempo integral', () => {
    expect(applyAction({ ...startGame('A', 'x', 1), cash: brl(100000) }, { type: 'BUY_QUALIFICATION', id: 'mba' }))
      .toEqual({ ok: false, error: 'Você precisa estar trabalhando na sua carreira.' });
  });
  it('curso online aplica o bônus na hora e atualiza o rngState', () => {
    const s = withJob(startGame('A', 'x', 1));
    const r = ok(s, { type: 'BUY_QUALIFICATION', id: 'curso_online' });
    const [min, max] = QUALIFICACOES.curso_online.bonus;
    expect(r.career.qualificationBonus).toBeGreaterThanOrEqual(min);
    expect(r.career.qualificationBonus).toBeLessThanOrEqual(max);
    expect(r.career.qualificationsInProgress).toEqual([]);
    expect(r.rngState).not.toBe(s.rngState);
    expect(r.cash).toBe(s.cash - QUALIFICACOES.curso_online.custo);
    expect(r.currentYear.at(-1)).toEqual({ label: 'Curso: Curso online', amount: -QUALIFICACOES.curso_online.custo });
  });
  it('pós entra em andamento com yearsLeft', () => {
    const r = ok(withJob(startGame('A', 'x', 1), { qualificacoesFeitas: ['curso_online'] }), { type: 'BUY_QUALIFICATION', id: 'pos' });
    expect(r.career.qualificationBonus).toBe(0);
    expect(r.career.qualificationsInProgress).toHaveLength(1);
    expect(r.career.qualificationsInProgress[0]).toMatchObject({ id: 'pos', yearsLeft: 2 });
    expect(r.currentYear.at(-1)?.label).toBe('Curso: Pós-graduação');
  });
  it('cada qualificação só pode ser feita uma vez', () => {
    const s = { ...withJob(startGame('A', 'x', 1)), cash: brl(500000) };
    const online = ok(s, { type: 'BUY_QUALIFICATION', id: 'curso_online' });
    expect(online.career.qualificacoesFeitas).toEqual(['curso_online']);
    expect(applyAction(online, { type: 'BUY_QUALIFICATION', id: 'curso_online' }))
      .toEqual({ ok: false, error: 'Você já fez Curso online.' });
    const pos = ok(online, { type: 'BUY_QUALIFICATION', id: 'pos' });
    expect(applyAction(pos, { type: 'BUY_QUALIFICATION', id: 'pos' }))
      .toEqual({ ok: false, error: 'Você já fez Pós-graduação.' });
  });
  it('save antigo: pós em andamento também conta como feita', () => {
    const base = withJob(startGame('A', 'x', 1));
    const s = { ...base, career: { ...base.career, qualificationsInProgress: [{ id: 'pos' as const, yearsLeft: 1, bonus: 0.1 }] } };
    expect(applyAction(s, { type: 'BUY_QUALIFICATION', id: 'pos' })).toEqual({ ok: false, error: 'Você já fez Pós-graduação.' });
  });
  it('qualificação sem saldo é recusada', () => {
    const s = { ...withJob(startGame('A', 'x', 1), { qualificacoesFeitas: ['curso_online', 'pos'] }), cash: 0 };
    expect(applyAction(s, { type: 'BUY_QUALIFICATION', id: 'mba' })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('equipamento de influenciador sobe até o máximo', () => {
    let s = withJob(startGame('A', 'x', 1));
    for (let i = 0; i < INFLUENCER.equipamentoMax; i++) s = ok(s, { type: 'BUY_INFLUENCER_GEAR' });
    expect(s.career.influencer.equipment).toBe(INFLUENCER.equipamentoMax);
    expect(s.currentYear.at(-1)?.label).toBe('Equipamento de influenciador');
    expect(applyAction(s, { type: 'BUY_INFLUENCER_GEAR' })).toEqual({ ok: false, error: 'Equipamento já está no máximo.' });
  });
  it('equipamento sem saldo é recusado', () => {
    expect(applyAction({ ...startGame('A', 'x', 1), cash: 0 }, { type: 'BUY_INFLUENCER_GEAR' })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('não muta o estado de entrada', () => {
    const s = withJob(startGame('A', 'x', 1));
    const snap = JSON.stringify(s);
    ok(s, { type: 'BUY_QUALIFICATION', id: 'curso_online' });
    ok(s, { type: 'QUIT_JOB' });
    ok(s, { type: 'BUY_INFLUENCER_GEAR' });
    expect(JSON.stringify(s)).toBe(snap);
  });
  it('delega moradia, carro, lazer e assinatura', () => {
    let s: GameState = { ...startGame('A', 'x', 1), cash: brl(1000000) };
    s = ok(s, { type: 'SET_HOUSING', housing: { kind: 'aluguel', tier: 'padrao' } });
    s = ok(s, { type: 'BUY_CAR', tier: 'popular' });
    s = ok(s, { type: 'SELL_CAR' });
    s = ok(s, { type: 'DO_LEISURE', id: 'restaurantes' });
    s = ok(s, { type: 'TOGGLE_SUBSCRIPTION', id: 'streaming' });
    s = ok(s, { type: 'TOGGLE_INSURANCE', id: 'vida' });
    expect(s.insurance.vida).toBe(true);
    s = ok(s, { type: 'BUY_HOUSE', tier: 'economica' });
    expect(s.housing.kind).toBe('propria');
  });

  it('PAY_CARD paga rotativo e depois a fatura com o saldo positivo', () => {
    const base = comRenda(brl(3000));
    const s = { ...base, bank: { ...base.bank, revolving: brl(1000), cardInvoice: brl(1500) } };
    const r = ok(s, { type: 'PAY_CARD' });
    expect(r.cash).toBe(brl(500));
    expect(r.bank.revolving).toBe(0);
    expect(r.bank.cardInvoice).toBe(0);
    expect(r.currentYear).toContainEqual({ label: 'Pagamento do cartão', amount: -brl(2500) });
  });
  it('PAY_CARD recusa sem dívida ou sem saldo', () => {
    expect(applyAction(comRenda(brl(100)), { type: 'PAY_CARD' })).toEqual({ ok: false, error: 'Nada a pagar no cartão.' });
    const base = comRenda(0);
    const s = { ...base, bank: { ...base.bank, cardInvoice: brl(100) } };
    expect(applyAction(s, { type: 'PAY_CARD' })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
});

describe('applyAction: empréstimos', () => {
  it('TAKE_LOAN, FINANCE_HOUSE e PAY_OFF_DEBT passam pelas funções de loans', () => {
    const s = ok(comRenda(brl(20000)), { type: 'TAKE_LOAN', amount: brl(10000), years: 2 });
    expect(s.debts).toHaveLength(1);
    expect(ok(s, { type: 'PAY_OFF_DEBT', id: 'd1' }).debts).toEqual([]);
    expect(applyAction(s, { type: 'PAY_OFF_DEBT', id: 'x' })).toEqual({ ok: false, error: 'Dívida não encontrada.' });
    const rico = { ...comRenda(brl(200000)), currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(300000) }] };
    expect(ok(rico, { type: 'FINANCE_HOUSE', tier: 'economica', downPayment: brl(40000), years: 30 }).housing.kind).toBe('propria');
  });
  it('BUY_ASSET e SELL_ASSET passam pelo motor', () => {
    const comprado = ok(comRenda(brl(10000)), { type: 'BUY_ASSET', id: 'cdb', amount: brl(4000) });
    expect(comprado.investments.cdb?.value).toBe(brl(4000));
    const vendido = ok(comprado, { type: 'SELL_ASSET', id: 'cdb', amount: brl(4000) });
    expect(vendido.investments.cdb).toBeUndefined();
    expect(vendido.cash).toBe(brl(10000));
  });
});

describe('applyAction: garantias', () => {
  const comCdb = (cash: number) => ok(comRenda(cash), { type: 'BUY_ASSET', id: 'cdb', amount: brl(1000) });
  it('PLEDGE_ASSET e RELEASE_ASSET passam pelo motor', () => {
    const penhorado = ok(comCdb(brl(2000)), { type: 'PLEDGE_ASSET', id: 'cdb' });
    expect(penhorado.investments.cdb?.pledged).toBe(true);
    const liberado = ok(penhorado, { type: 'RELEASE_ASSET', id: 'cdb' });
    expect(liberado.investments.cdb?.pledged).toBe(false);
  });
  it('recusa garantia sem posição, repetida, liberar sem garantia e liberar com conta negativa', () => {
    expect(applyAction(comRenda(0), { type: 'PLEDGE_ASSET', id: 'cdb' })).toEqual({ ok: false, error: 'Você não tem esse investimento.' });
    const penhorado = ok(comCdb(brl(2000)), { type: 'PLEDGE_ASSET', id: 'cdb' });
    expect(applyAction(penhorado, { type: 'PLEDGE_ASSET', id: 'cdb' })).toEqual({ ok: false, error: 'Já está em garantia.' });
    expect(applyAction(comCdb(brl(2000)), { type: 'RELEASE_ASSET', id: 'cdb' })).toEqual({ ok: false, error: 'Não está em garantia.' });
    expect(applyAction({ ...penhorado, cash: -1 }, { type: 'RELEASE_ASSET', id: 'cdb' }))
      .toEqual({ ok: false, error: 'Só dá para liberar a garantia com a conta positiva.' });
  });
  it('vender ativo em garantia é recusado', () => {
    const penhorado = ok(comCdb(brl(2000)), { type: 'PLEDGE_ASSET', id: 'cdb' });
    expect(applyAction(penhorado, { type: 'SELL_ASSET', id: 'cdb', amount: brl(500) }).ok).toBe(false);
  });
});

describe('applyAction: imóveis', () => {
  it('BUY_RENTAL, SELL_RENTAL e SELL_HOUSE', () => {
    const comprado = ok(comRenda(brl(2000000)), { type: 'BUY_RENTAL', tier: 'economica' });
    expect(comprado.rentals).toHaveLength(1);
    const vendido = ok(comprado, { type: 'SELL_RENTAL', id: comprado.rentals[0].id });
    expect(vendido.rentals).toEqual([]);
    const casa = { ...comRenda(0), housing: { kind: 'propria' as const, tier: 'padrao' as const, value: brl(500000), cost: brl(450000) } };
    const s = ok(casa, { type: 'SELL_HOUSE' });
    expect(s.cash).toBe(brl(467000));
    expect(s.housing).toEqual({ kind: 'pais' });
  });
});
