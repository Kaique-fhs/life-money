import {
  BOOTCAMP_FATOR_SALARIO, CARREIRAS, CURSINHO_BONUS, CURSOS, INFLUENCER, MEIO_PERIODO_FRACAO,
  NOMES_CARREIRA, NOMES_CURSO, PENALIDADE_ESGOTAMENTO, PENALIDADE_SAUDE_BAIXA, RESIDENCIA_ANOS,
  RESIDENCIA_BOLSA, SAUDE_BAIXA_LIMITE,
} from '../config/careers';
import { MESES_RENDA_CLT, SALARIO_MINIMO } from '../config/economy';
import type { Cents } from './money';
import type { Rng } from './rng';
import { INSS_FAIXAS } from '../config/taxes';
import { price } from './state';
import { pjLiquidoMensal, salarioLiquidoMensal } from './taxes';
import type { CareerId, CourseId, GameState } from './types';

export const courseName = (c: CourseId): string => NOMES_CURSO[c];
export const careerName = (c: CareerId): string => NOMES_CARREIRA[c];

export function viralChance(equipment: number): number {
  return Math.min(INFLUENCER.chanceBase + INFLUENCER.chancePorNivel * equipment, INFLUENCER.chanceMax);
}

export function vestibularChance(course: CourseId, cursinho: boolean): number {
  return Math.min(CURSOS[course].chance + (cursinho ? CURSINHO_BONUS : 0), 1);
}

// Penalidades multiplicam: esgotamento e saúde < 30 se acumulam.
function penalidades(s: GameState): number {
  let f = 1;
  if (s.burnoutPenalty) f *= PENALIDADE_ESGOTAMENTO;
  if (s.health < SAUDE_BAIXA_LIMITE) f *= PENALIDADE_SAUDE_BAIXA;
  return f;
}

// Fator de experiência linear (spec 6.5).
function fatorExperiencia(career: CareerId, exp: number): number {
  const c = CARREIRAS[career];
  if (c.fastGrowth !== undefined && c.fastYears !== undefined) {
    const fast = Math.min(exp, c.fastYears);
    const slow = Math.max(Math.min(exp, c.growthYears) - c.fastYears, 0);
    return 1 + c.fastGrowth * fast + c.growth * slow;
  }
  return 1 + c.growth * Math.min(exp, c.growthYears);
}

export function monthlyGross(s: GameState, rng: Rng): Cents {
  const { job, current } = s.career;
  if (job === 'none') return 0;
  if (job === 'part') return Math.round(price(SALARIO_MINIMO, s) * MEIO_PERIODO_FRACAO);
  if (current === null) return 0;
  const pen = penalidades(s);
  if (current === 'influenciador') {
    const vol = rng.uniform(INFLUENCER.volatilidadeMin, INFLUENCER.volatilidadeMax);
    return Math.round(CARREIRAS.influenciador.base * s.career.influencer.viralMultiplier * vol * s.priceIndex * pen);
  }
  if (current === 'medico' && s.career.residencyYearsLeft > 0) {
    return Math.round(RESIDENCIA_BOLSA * s.priceIndex);
  }
  const c = CARREIRAS[current];
  const fatorBootcamp = current === 'programador' && s.career.bootcamp ? BOOTCAMP_FATOR_SALARIO : 1;
  const variavel = c.base * fatorBootcamp * fatorExperiencia(current, s.career.experience)
    * s.demand * (1 + s.career.qualificationBonus);
  // O extra fixo (plantão) só sofre inflação.
  return Math.round((variavel + c.extra) * s.priceIndex * pen);
}

export function annualNetIncome(
  s: GameState, rng: Rng,
): { amount: Cents; label: string; contributionBase: Cents } {
  const { job, current } = s.career;
  if (job === 'none') return { amount: 0, label: 'Sem renda de trabalho', contributionBase: 0 };
  const gross = monthlyGross(s, rng);
  const teto = price(INSS_FAIXAS[INSS_FAIXAS.length - 1].ate, s);
  if (job === 'part') {
    return { amount: 12 * salarioLiquidoMensal(gross), label: 'Salário líquido (meio período)', contributionBase: Math.min(gross, teto) };
  }
  if (current === null) return { amount: 0, label: 'Sem renda de trabalho', contributionBase: 0 };
  if (current === 'influenciador') {
    return { amount: 12 * pjLiquidoMensal(gross), label: 'Receita líquida (Influenciador)', contributionBase: price(SALARIO_MINIMO, s) };
  }
  return {
    amount: MESES_RENDA_CLT * salarioLiquidoMensal(gross),
    label: `Salário líquido (${careerName(current)})`,
    contributionBase: Math.min(gross, teto),
  };
}

export function resolveVestibular(s: GameState, rng: Rng): { state: GameState; passed: boolean } {
  const pv = s.career.pendingVestibular;
  if (!pv) return { state: s, passed: false };
  const passed = rng.chance(vestibularChance(pv.courseId, pv.cursinho));
  const course = CURSOS[pv.courseId];
  const yearsTotal = pv.partTime && course.anosMeioPeriodo !== null ? course.anosMeioPeriodo : course.anos;
  const career = {
    ...s.career,
    pendingVestibular: null,
    pendingStudy: passed
      ? { courseId: pv.courseId, mode: 'publica' as const, fies: false, partTime: pv.partTime, yearsDone: 0, yearsTotal }
      : s.career.pendingStudy,
  };
  return { state: { ...s, career }, passed };
}

export function advanceStudy(s: GameState): GameState {
  let career = { ...s.career };
  let log = s.log;
  if (career.study) {
    const study = { ...career.study, yearsDone: career.study.yearsDone + 1 };
    if (study.yearsDone >= study.yearsTotal) {
      const target = CURSOS[study.courseId].carreira;
      career = {
        ...career,
        study: null,
        graduated: career.graduated.includes(study.courseId) ? career.graduated : [...career.graduated, study.courseId],
        experience: career.current === target ? career.experience : 0,
        current: target,
        job: 'full',
        bootcamp: study.courseId === 'bootcamp',
        residencyYearsLeft: study.courseId === 'medicina' ? RESIDENCIA_ANOS : career.residencyYearsLeft,
      };
      log = [...log, { age: s.age, text: `Formou-se em ${courseName(study.courseId)}.` }];
    } else {
      career.study = study;
    }
  }
  // A matrícula pendente só entra depois de avançar o estudo atual.
  if (career.pendingStudy) {
    const p = career.pendingStudy;
    career = { ...career, study: { ...p, yearsDone: 0 }, pendingStudy: null, job: p.partTime ? 'part' : 'none' };
  }
  return { ...s, career, log };
}

export function advanceCareer(s: GameState, rng: Rng): GameState {
  const career = { ...s.career };
  let log = s.log;
  // Na residência a experiência não conta; começa depois.
  if (career.job === 'full' && career.residencyYearsLeft === 0) career.experience += 1;
  if (career.residencyYearsLeft > 0) {
    career.residencyYearsLeft -= 1;
    if (career.residencyYearsLeft === 0) log = [...log, { age: s.age, text: 'Terminou a residência. Agora é médico(a).' }];
  }
  let bonus = career.qualificationBonus;
  const rest: typeof career.qualificationsInProgress = [];
  for (const q of career.qualificationsInProgress) {
    const left = q.yearsLeft - 1;
    if (left <= 0) bonus += q.bonus;
    else rest.push({ ...q, yearsLeft: left });
  }
  career.qualificationBonus = bonus;
  career.qualificationsInProgress = rest;
  if (career.current === 'influenciador' && career.job === 'full' && rng.chance(viralChance(career.influencer.equipment))) {
    career.influencer = {
      ...career.influencer,
      viralMultiplier: Math.min(career.influencer.viralMultiplier * INFLUENCER.multiplicadorViral, INFLUENCER.multiplicadorMax),
    };
    log = [...log, { age: s.age, text: 'Viralizou!' }];
  }
  return { ...s, career, log };
}

export function tuitionThisYear(s: GameState): Cents {
  const st = s.career.study;
  if (!st || st.mode !== 'particular') return 0;
  return Math.round(CURSOS[st.courseId].mensalidade * 12 * s.priceIndex);
}
