import { describe, expect, it } from 'vitest';
import { CURSINHO_CUSTO } from '../config/careers';
import { applyAction, type Action } from './actions';
import { chanceSisu, notaMediaEsperada, sortearNota } from './enem';
import { brl } from './money';
import { rngFrom } from './rng';
import { defaultEnem, price } from './state';
import { endYear, startGame } from './year';
import { migrate } from '../storage/save';
import type { EnemState, GameState } from './types';

const base = (cash = brl(100000)): GameState => ({ ...startGame('A', 'x', 1), cash });
const comEnem = (s: GameState, enem: Partial<EnemState>): GameState => ({ ...s, career: { ...s.career, enem: { ...s.career.enem, ...enem } } });
const run = (s: GameState, a: Action) => applyAction(s, a);
const ok = (s: GameState, a: Action): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const study = { courseId: 'licenciatura' as const, mode: 'publica' as const, fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 };

describe('nota do ENEM', () => {
  it('média esperada cresce 40 por preparo até 3', () => {
    expect(notaMediaEsperada(0)).toBe(500);
    expect(notaMediaEsperada(1)).toBe(540);
    expect(notaMediaEsperada(5)).toBe(620);
  });
  it('sorteio: média perto de 500, inteiros em 0..1000', () => {
    const rng = rngFrom(42);
    const notas = Array.from({ length: 2000 }, () => sortearNota(0, rng));
    const media = notas.reduce((a, b) => a + b, 0) / notas.length;
    expect(media).toBeGreaterThan(490);
    expect(media).toBeLessThan(510);
    expect(notas.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)).toBe(true);
  });
  it('chanceSisu', () => {
    expect(chanceSisu(500, 'licenciatura')).toBe(0.5);
    expect(chanceSisu(700, 'medicina')).toBe(1);
    expect(chanceSisu(600, 'medicina')).toBe(0);
  });
});

describe('TAKE_ENEM', () => {
  it('sem cursinho inscreve e não cobra', () => {
    const s = base();
    const n = ok(s, { type: 'TAKE_ENEM', cursinho: false });
    expect(n.career.enem.inscrito).toEqual({ cursinho: false });
    expect(n.cash).toBe(s.cash);
  });
  it('com cursinho cobra o preço', () => {
    const s = base();
    const n = ok(s, { type: 'TAKE_ENEM', cursinho: true });
    expect(n.career.enem.inscrito).toEqual({ cursinho: true });
    expect(n.cash).toBe(s.cash - price(CURSINHO_CUSTO, s));
  });
  it('segunda inscrição no ano falha', () => {
    const s = ok(base(), { type: 'TAKE_ENEM', cursinho: false });
    expect(run(s, { type: 'TAKE_ENEM', cursinho: false })).toEqual({ ok: false, error: 'Você já está inscrito no ENEM deste ano.' });
  });
  it('com curso em andamento falha', () => {
    const s = base();
    const erro = { ok: false, error: 'Você já tem um curso em andamento.' };
    expect(run({ ...s, career: { ...s.career, study } }, { type: 'TAKE_ENEM', cursinho: false })).toEqual(erro);
    expect(run({ ...s, career: { ...s.career, pendingStudy: study } }, { type: 'TAKE_ENEM', cursinho: false })).toEqual(erro);
  });
  it('cursinho no cartão sem limite falha e não inscreve', () => {
    const s = base(0);
    const r = run({ ...s, bank: { ...s.bank, cardFactor: 0 } }, { type: 'TAKE_ENEM', cursinho: true, pay: 'cartao' });
    expect(r.ok).toBe(false);
    expect(s.career.enem.inscrito).toBeNull();
  });
});

describe('fim do ano com ENEM', () => {
  it('resolve nota, preparo e melhor nota', () => {
    const s = ok(base(), { type: 'TAKE_ENEM', cursinho: true });
    const n = endYear(comEnem(s, { melhorNota: 1, sisuNoAno: true }));
    const e = n.career.enem;
    expect(e.preparo).toBe(1);
    expect(e.ultimaNota).toBeGreaterThanOrEqual(0);
    expect(e.ultimaNota).toBeLessThanOrEqual(1000);
    expect(e.melhorNota).toBe(Math.max(1, e.ultimaNota!));
    expect(e.inscrito).toBeNull();
    expect(e.sisuNoAno).toBe(false);
    expect(n.lastReport?.events).toContain(`Sua nota no ENEM: ${e.ultimaNota}.`);
  });
  it('sem inscrição não muda o ENEM', () => {
    expect(endYear(base()).career.enem).toEqual(defaultEnem());
  });
});

describe('APPLY_SISU', () => {
  const comNota = (nota: number, extra: Partial<GameState['career']> = {}): GameState => {
    const s = comEnem(base(), { ultimaNota: nota, melhorNota: nota });
    return { ...s, career: { ...s.career, ...extra } };
  };
  const sisu = (primeira: 'licenciatura' | 'computacao' | 'medicina', segunda: 'licenciatura' | 'computacao' | 'medicina' | null, partTime = false): Action =>
    ({ type: 'APPLY_SISU', primeira, segunda, partTime });

  it('sem nota falha', () => {
    const s = base();
    expect(run(s, sisu('licenciatura', null))).toEqual({ ok: false, error: 'Faça o ENEM para ter uma nota.' });
  });
  it('opções iguais falham', () => {
    expect(run(comNota(800), sisu('medicina', 'medicina'))).toEqual({ ok: false, error: 'Escolha cursos diferentes.' });
  });
  it('segunda vez no ano falha', () => {
    const r = ok(comNota(0), sisu('medicina', null));
    expect(run(r, sisu('medicina', null))).toEqual({ ok: false, error: 'Você já se inscreveu no SiSU este ano.' });
  });
  it('com curso em andamento falha', () => {
    const s = comNota(900);
    const erro = { ok: false, error: 'Você já tem um curso em andamento.' };
    expect(run({ ...s, career: { ...s.career, study } }, sisu('medicina', null))).toEqual(erro);
    expect(run({ ...s, career: { ...s.career, pendingStudy: study } }, sisu('medicina', null))).toEqual(erro);
  });
  it('falhas deixam o rngState intacto (a ação devolve só o erro)', () => {
    const s = comEnem(comNota(800), { sisuNoAno: true });
    expect(run(s, sisu('computacao', null))).toEqual({ ok: false, error: 'Você já se inscreveu no SiSU este ano.' });
  });
  it('aprovado em Licenciatura meio período vira emprego part', () => {
    const s = comNota(1000, { job: 'full', current: 'professor' });
    const n = ok(s, sisu('licenciatura', null, true));
    expect(n.career.study).toEqual({ courseId: 'licenciatura', mode: 'publica', fies: false, partTime: true, yearsDone: 0, yearsTotal: 6 });
    expect(n.career.job).toBe('part');
    expect(n.career.enem.sisuNoAno).toBe(true);
    expect(n.log[n.log.length - 1].text).toMatch(/^SiSU: aprovado em Licenciatura \(nota 1000, corte \d+\)\.$/);
    expect(n.rngState).not.toBe(s.rngState);
  });
  it('Medicina ignora meio período e zera o emprego', () => {
    const s = comNota(1000, { job: 'full', current: 'professor' });
    const n = ok(s, sisu('medicina', null, true));
    expect(n.career.study?.partTime).toBe(false);
    expect(n.career.study?.yearsTotal).toBe(6);
    expect(n.career.job).toBe('none');
  });
  it('nota 0 não passa', () => {
    const n = ok(comNota(0), sisu('licenciatura', 'computacao'));
    expect(n.career.study).toBeNull();
    expect(n.career.enem.sisuNoAno).toBe(true);
    expect(n.log[n.log.length - 1].text).toMatch(/^SiSU: não passou/);
  });
  it('cai na segunda opção quando falta nota para a primeira', () => {
    const n = ok(comNota(640), sisu('medicina', 'licenciatura'));
    expect(n.career.study?.courseId).toBe('licenciatura');
  });
});

describe('SiSU: salário devolvido ao entrar na faculdade', () => {
  const LABEL = 'Salário devolvido (entrou na faculdade)';
  const comRenda = (job: 'none' | 'part' | 'full', nota = 1000): GameState => {
    const s = comEnem(base(), { ultimaNota: nota, melhorNota: nota });
    return {
      ...s,
      career: { ...s.career, job },
      currentYear: [...s.currentYear, { label: 'Salário líquido (Sem formação)', amount: brl(10000) }],
    };
  };
  const sisu = (primeira: 'licenciatura' | 'computacao' | 'medicina', partTime = false): Action =>
    ({ type: 'APPLY_SISU', primeira, segunda: null, partTime });
  const linha = (s: GameState) => s.currentYear.find((l) => l.label === LABEL);

  it('tempo integral (Medicina) devolve 50% da renda do ano', () => {
    const s = comRenda('full');
    const n = ok(s, sisu('medicina'));
    expect(n.cash).toBe(s.cash - brl(5000));
    expect(linha(n)?.amount).toBe(-brl(5000));
    expect(n.log[n.log.length - 1].text).toMatch(/Você deixa o emprego no meio do ano e devolve R\$\s?5\.000,00 do salário\.$/);
  });
  it('meio período vindo de integral devolve 25%', () => {
    const s = comRenda('full');
    const n = ok(s, sisu('licenciatura', true));
    expect(n.career.job).toBe('part');
    expect(n.cash).toBe(s.cash - brl(2500));
    expect(linha(n)?.amount).toBe(-brl(2500));
  });
  it('já em meio período e continua em meio período: não devolve', () => {
    const s = comRenda('part');
    const n = ok(s, sisu('licenciatura', true));
    expect(n.cash).toBe(s.cash);
    expect(linha(n)).toBeUndefined();
  });
  it('sem emprego: não devolve', () => {
    const s = comRenda('none');
    const n = ok(s, sisu('licenciatura'));
    expect(n.cash).toBe(s.cash);
    expect(linha(n)).toBeUndefined();
  });
  it('reprovado: não devolve', () => {
    const s = comRenda('full', 0);
    const n = ok(s, sisu('licenciatura'));
    expect(n.career.study).toBeNull();
    expect(n.cash).toBe(s.cash);
    expect(linha(n)).toBeUndefined();
  });
});

describe('FIES e nota', () => {
  const fies: Action = { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: true, partTime: false };
  it('exige 450', () => {
    const erro = { ok: false, error: 'O FIES exige nota do ENEM de 450 ou mais.' };
    expect(run(base(), fies)).toEqual(erro);
    expect(run(comEnem(base(), { melhorNota: 449 }), fies)).toEqual(erro);
    expect(run(comEnem(base(), { melhorNota: 450 }), fies).ok).toBe(true);
  });
});

describe('migração', () => {
  it('v5 vira v6 com ENEM padrão', () => {
    const s = base();
    const { enem: _e, ...career } = s.career;
    const m = migrate(JSON.parse(JSON.stringify({ ...s, version: 5, career })));
    expect(m?.version).toBe(6);
    expect(m?.career.enem).toEqual(defaultEnem());
  });
});
