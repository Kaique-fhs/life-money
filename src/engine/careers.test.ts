import { describe, expect, it } from 'vitest';
import { fixedRng } from './rng';
import { newGame } from './state';
import type { CareerId, GameState } from './types';
import { salarioLiquidoMensal } from './taxes';
import {
  advanceCareer, advanceStudy, annualNetIncome, monthlyGross, resolveVestibular, tuitionThisYear,
  vestibularChance, viralChance,
} from './careers';

const base = () => newGame('A', 'x', 1);
const working = (career: CareerId, exp = 0, extra: Partial<GameState['career']> = {}) =>
  ({ ...base(), career: { ...base().career, current: career, job: 'full', experience: exp, ...extra } }) as GameState;

describe('careers', () => {
  it('salário bruto por carreira', () => {
    const r = fixedRng([0.5]);
    expect(monthlyGross(working('sem_formacao'), r)).toBe(162100);
    expect(monthlyGross(working('professor', 2), r)).toBe(468000);
    expect(monthlyGross(working('programador', 0, { bootcamp: true }), r)).toBe(360000);
    expect(monthlyGross(working('programador', 8), r)).toBe(1176000);
    expect(monthlyGross(working('programador', 10), r)).toBe(1200000);
    expect(monthlyGross(working('medico'), r)).toBe(1700000);
    expect(monthlyGross(working('medico', 0, { residencyYearsLeft: 2 }), r)).toBe(410000);
  });
  it('demanda e esgotamento', () => {
    expect(monthlyGross({ ...working('professor'), demand: 1.1 }, fixedRng([0.5]))).toBe(495000);
    expect(monthlyGross({ ...working('professor'), burnoutPenalty: true }, fixedRng([0.5]))).toBe(315000);
  });
  it('penalidades acumulam; médico: extra só com inflação', () => {
    const s = { ...working('professor'), burnoutPenalty: true, health: 20 };
    expect(monthlyGross(s, fixedRng([0.5]))).toBe(220500);
    const m = { ...working('medico'), priceIndex: 2, demand: 1.1 };
    expect(monthlyGross(m, fixedRng([0.5]))).toBe(2 * (1540000 + 300000));
  });
  it('meio período = metade do mínimo', () => {
    const s = { ...base(), career: { ...base().career, job: 'part' } } as GameState;
    expect(monthlyGross(s, fixedRng([0.5]))).toBe(81050);
  });
  it('renda anual CLT com 13º', () => {
    const r = annualNetIncome(working('professor'), fixedRng([0.5]));
    expect(r.amount).toBe(13 * 406040);
    expect(r.label).toBe('Salário líquido (Professor)');
  });
  it('renda anual de meio período sem carreira definida', () => {
    const s = { ...base(), career: { ...base().career, current: null, job: 'part' } } as GameState;
    expect(annualNetIncome(s, fixedRng([0.5]))).toEqual({ amount: 12 * salarioLiquidoMensal(81050), label: 'Salário líquido (meio período)', contributionBase: 81050 });
  });
  it('influenciador: volatilidade com rng', () => {
    const s = working('influenciador');
    expect(monthlyGross(s, fixedRng([0.5]))).toBe(50000);
    expect(monthlyGross(s, fixedRng([1]))).toBe(75000);
  });
  it('só o influenciador consome o rng', () => {
    const r = fixedRng([0.1, 0.9]);
    monthlyGross(working('professor'), r);
    expect(r.float()).toBe(0.1);
  });
  it('vestibular', () => {
    expect(vestibularChance('licenciatura', true)).toBeCloseTo(0.6);
    const s = { ...base(), career: { ...base().career, pendingVestibular: { courseId: 'licenciatura', cursinho: true, partTime: false } } } as GameState;
    const ok = resolveVestibular(s, fixedRng([0.55]));
    expect(ok.passed).toBe(true);
    expect(ok.state.career.pendingVestibular).toBeNull();
    expect(ok.state.career.pendingStudy).toEqual({ courseId: 'licenciatura', mode: 'publica', fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 });
    const no = resolveVestibular(s, fixedRng([0.65]));
    expect(no.passed).toBe(false);
    expect(no.state.career.pendingVestibular).toBeNull();
    expect(no.state.career.pendingStudy).toBeNull();
  });
  it('vestibular meio período usa mais anos', () => {
    const s = { ...base(), career: { ...base().career, pendingVestibular: { courseId: 'computacao', cursinho: false, partTime: true } } } as GameState;
    expect(resolveVestibular(s, fixedRng([0])).state.career.pendingStudy?.yearsTotal).toBe(6);
  });
  it('formatura em licenciatura vira professor', () => {
    const study = { courseId: 'licenciatura', mode: 'publica', fies: false, partTime: false, yearsDone: 3, yearsTotal: 4 } as const;
    const s = advanceStudy({ ...base(), career: { ...base().career, study } } as GameState);
    expect(s.career).toMatchObject({ study: null, current: 'professor', job: 'full', experience: 0 });
    expect(s.career.graduated).toContain('licenciatura');
    expect(s.log.at(-1)!.text).toBe('Formou-se em Licenciatura.');
  });
  it('estudo em andamento só avança o ano', () => {
    const study = { courseId: 'licenciatura', mode: 'publica', fies: false, partTime: false, yearsDone: 1, yearsTotal: 4 } as const;
    const s = advanceStudy({ ...base(), career: { ...base().career, study } } as GameState);
    expect(s.career.study?.yearsDone).toBe(2);
  });
  it('bootcamp marca programador de bootcamp', () => {
    const study = { courseId: 'bootcamp', mode: 'particular', fies: false, partTime: false, yearsDone: 0, yearsTotal: 1 } as const;
    const s = advanceStudy({ ...base(), career: { ...base().career, study } } as GameState);
    expect(s.career).toMatchObject({ current: 'programador', bootcamp: true });
  });
  it('medicina leva à residência', () => {
    const study = { courseId: 'medicina', mode: 'publica', fies: false, partTime: false, yearsDone: 5, yearsTotal: 6 } as const;
    const s = advanceStudy({ ...base(), career: { ...base().career, study } } as GameState);
    expect(s.career).toMatchObject({ current: 'medico', residencyYearsLeft: 3 });
  });
  it('matrícula pendente começa com 0 anos feitos', () => {
    const pendingStudy = { courseId: 'computacao', mode: 'particular', fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 } as const;
    const s = advanceStudy({ ...base(), career: { ...base().career, pendingStudy } } as GameState);
    expect(s.career.study).toMatchObject({ courseId: 'computacao', yearsDone: 0 });
    expect(s.career.pendingStudy).toBeNull();
    expect(s.career.job).toBe('none');
  });
  it('chance de viralizar', () => {
    expect(viralChance(0)).toBe(0.05);
    expect(viralChance(5)).toBe(0.15);
    expect(viralChance(9)).toBe(0.15);
  });
  it('advanceCareer: experiência, residência, qualificação e viral', () => {
    const r = fixedRng([0.5]);
    expect(advanceCareer(working('professor', 1), r).career.experience).toBe(2);
    const res = advanceCareer(working('medico', 0, { residencyYearsLeft: 1 }), r);
    expect(res.career).toMatchObject({ residencyYearsLeft: 0, experience: 0 });
    expect(res.log.at(-1)!.text).toBe('Terminou a residência. Agora é médico(a).');
    const q = working('professor', 0, { qualificationsInProgress: [{ id: 'pos', yearsLeft: 1, bonus: 0.1 }] });
    expect(advanceCareer(q, r).career).toMatchObject({ qualificationBonus: 0.1, qualificationsInProgress: [] });
    const v = advanceCareer(working('influenciador', 0, { influencer: { equipment: 0, viralMultiplier: 50 } }), fixedRng([0.01]));
    expect(v.career.influencer.viralMultiplier).toBe(125);
    expect(v.log.at(-1)!.text).toBe('Viralizou!');
    expect(advanceCareer(working('influenciador'), fixedRng([0.9])).career.influencer.viralMultiplier).toBe(1);
  });
  it('mensalidade só no particular', () => {
    const mk = (mode: 'publica' | 'particular') =>
      ({ ...base(), priceIndex: 2, career: { ...base().career, study: { courseId: 'computacao', mode, fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 } } }) as GameState;
    expect(tuitionThisYear(mk('particular'))).toBe(150000 * 12 * 2);
    expect(tuitionThisYear(mk('publica'))).toBe(0);
    expect(tuitionThisYear(base())).toBe(0);
  });
});
