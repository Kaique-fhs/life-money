import { BOOTCAMP_CUSTO, CARREIRAS, CURSINHO_CUSTO, CURSOS, INFLUENCER, QUALIFICACOES } from '../config/careers';
import { courseName } from './careers';
import { buyCar, buyHouse, doLeisure, insufficientFunds, sellCar, setHousing, toggleSubscription, type Result } from './lifestyle';
import { rngFrom } from './rng';
import { price } from './state';
import type {
  CarTier, CareerId, CourseId, GameState, LeisureId, LedgerLine, QualificationId, SubscriptionId, Tier4,
} from './types';
import { endYear } from './year';

export type Action =
  | { type: 'END_YEAR' }
  | { type: 'TAKE_JOB'; career: CareerId }
  | { type: 'QUIT_JOB' }
  | { type: 'TAKE_VESTIBULAR'; course: Exclude<CourseId, 'bootcamp'>; cursinho: boolean; partTime: boolean }
  | { type: 'ENROLL_PRIVATE'; course: CourseId; fies: boolean; partTime: boolean }
  | { type: 'BUY_QUALIFICATION'; id: QualificationId }
  | { type: 'BUY_INFLUENCER_GEAR' }
  | { type: 'SET_HOUSING'; housing: { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 } }
  | { type: 'BUY_HOUSE'; tier: Tier4 }
  | { type: 'BUY_CAR'; tier: CarTier }
  | { type: 'SELL_CAR' }
  | { type: 'DO_LEISURE'; id: LeisureId }
  | { type: 'TOGGLE_SUBSCRIPTION'; id: SubscriptionId };

const fail = (error: string): Result => ({ ok: false, error });
const NOME_QUALIFICACAO: Record<QualificationId, string> = {
  curso_online: 'Curso online', pos: 'Pós-graduação', mba: 'MBA',
};

// Cobra na hora: a validação de saldo vem antes de qualquer alteração.
function charge(s: GameState, label: string, cost: number, patch: Partial<GameState>): Result {
  if (s.cash < cost) return fail(insufficientFunds);
  const line: LedgerLine = { label, amount: -cost };
  return { ok: true, state: { ...s, ...patch, cash: s.cash - cost, currentYear: [...s.currentYear, line] } };
}

function takeJob(s: GameState, career: CareerId): Result {
  const need = CARREIRAS[career].requires;
  if (need.length > 0 && !need.some((c) => s.career.graduated.includes(c))) return fail('Você precisa se formar antes.');
  const study = s.career.study;
  const pending = s.career.pendingStudy;
  if ((study && !study.partTime) || (pending && !pending.partTime)) return fail('Você está estudando em tempo integral.');
  const experience = s.career.current === career ? s.career.experience : 0;
  // Estudando em meio período, o emprego é de meio período (spec 6.1).
  const job = study?.partTime || pending?.partTime ? 'part' : 'full';
  return { ok: true, state: { ...s, career: { ...s.career, current: career, job, experience } } };
}

function hasStudyOrPending(s: GameState): boolean {
  return s.career.study !== null || s.career.pendingStudy !== null;
}

function takeVestibular(s: GameState, a: Extract<Action, { type: 'TAKE_VESTIBULAR' }>): Result {
  if (hasStudyOrPending(s)) return fail('Você já tem um curso em andamento.');
  if (s.career.pendingVestibular) return fail('Você já vai prestar vestibular este ano.');
  if (a.partTime && CURSOS[a.course].anosMeioPeriodo === null) return fail('Este curso não permite estudar e trabalhar.');
  const pendingVestibular = { courseId: a.course, cursinho: a.cursinho, partTime: a.partTime };
  const career = { ...s.career, pendingVestibular };
  if (!a.cursinho) return { ok: true, state: { ...s, career } };
  return charge(s, 'Cursinho', price(CURSINHO_CUSTO, s), { career });
}

function enrollPrivate(s: GameState, a: Extract<Action, { type: 'ENROLL_PRIVATE' }>): Result {
  if (hasStudyOrPending(s) || s.career.pendingVestibular) return fail('Você já tem um curso em andamento.');
  const course = CURSOS[a.course];
  if (a.partTime && course.anosMeioPeriodo === null) return fail('Este curso não permite estudar e trabalhar.');
  if (a.fies && a.course === 'bootcamp') return fail('O FIES não financia este curso.');
  const yearsTotal = a.partTime && course.anosMeioPeriodo !== null ? course.anosMeioPeriodo : course.anos;
  const pendingStudy = {
    courseId: a.course, mode: 'particular' as const, fies: a.fies, partTime: a.partTime, yearsDone: 0, yearsTotal,
  };
  const career = { ...s.career, pendingStudy };
  if (a.course === 'bootcamp') return charge(s, courseName('bootcamp'), price(BOOTCAMP_CUSTO, s), { career });
  return { ok: true, state: { ...s, career } };
}

function buyQualification(s: GameState, id: QualificationId): Result {
  if (s.career.job !== 'full' || s.career.current === null) return fail('Você precisa estar trabalhando na sua carreira.');
  const q = QUALIFICACOES[id];
  const cost = price(q.custo, s);
  if (s.cash < cost) return fail(insufficientFunds);
  const rng = rngFrom(s.rngState);
  const bonus = rng.uniform(q.bonus[0], q.bonus[1]);
  const career = q.anos === 0
    ? { ...s.career, qualificationBonus: s.career.qualificationBonus + bonus }
    : { ...s.career, qualificationsInProgress: [...s.career.qualificationsInProgress, { id, yearsLeft: q.anos, bonus }] };
  return charge(s, `Curso: ${NOME_QUALIFICACAO[id]}`, cost, { career, rngState: rng.state() });
}

function buyGear(s: GameState): Result {
  if (s.career.influencer.equipment >= INFLUENCER.equipamentoMax) return fail('Equipamento já está no máximo.');
  const influencer = { ...s.career.influencer, equipment: s.career.influencer.equipment + 1 };
  return charge(s, 'Equipamento de influenciador', price(INFLUENCER.equipamentoCusto, s), { career: { ...s.career, influencer } });
}

export function applyAction(s: GameState, a: Action): Result {
  if (s.gameOver) return fail('O jogo terminou.');
  switch (a.type) {
    case 'END_YEAR': return { ok: true, state: endYear(s) };
    case 'TAKE_JOB': return takeJob(s, a.career);
    case 'QUIT_JOB': return { ok: true, state: { ...s, career: { ...s.career, job: 'none' } } };
    case 'TAKE_VESTIBULAR': return takeVestibular(s, a);
    case 'ENROLL_PRIVATE': return enrollPrivate(s, a);
    case 'BUY_QUALIFICATION': return buyQualification(s, a.id);
    case 'BUY_INFLUENCER_GEAR': return buyGear(s);
    case 'SET_HOUSING': return setHousing(s, a.housing);
    case 'BUY_HOUSE': return buyHouse(s, a.tier);
    case 'BUY_CAR': return buyCar(s, a.tier);
    case 'SELL_CAR': return sellCar(s);
    case 'DO_LEISURE': return doLeisure(s, a.id);
    case 'TOGGLE_SUBSCRIPTION': return toggleSubscription(s, a.id);
  }
}
