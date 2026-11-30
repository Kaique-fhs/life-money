import { BOOTCAMP_CUSTO, CARREIRAS, CURSOS, FIES_NOTA_MINIMA, INFLUENCER, QUALIFICACOES } from '../config/careers';
import type { InsuranceId } from '../config/insurance';
import { applySisu, takeEnem } from './enem';
import { courseName, jobModeFor } from './careers';
import { insufficientFunds, pay, type Result } from './bank';
import { acceptDate, divorceAction, endRelationship, propose, setSchool, tryChild } from './family';
import { buyCar, buyHouse, doLeisure, sellCar, sellHouse, setHousing, toggleSubscription } from './lifestyle';
import { buyAsset, buyRental, pledgeAsset, releaseAsset, sellAsset, sellRental } from './invest';
import { toggleInsurance } from './insurance';
import { acceptOpportunity, declineOpportunity } from './opportunities';
import { financeHouse, payOffDebt, takeLoan } from './loans';
import type { Cents } from './money';
import { retire } from './retirement';
import { rngFrom } from './rng';
import { price } from './state';
import { projectedFree } from './tempo';
import { TEMPO } from '../config/tempo';
import type {
  AssetId, CarTier, CareerId, CourseId, CursoSisu, GameState, LeisureId, PayMethod, QualificationId, Regime, SubscriptionId, Tier4,
} from './types';
import { endYear } from './year';

export type Action =
  | { type: 'END_YEAR' }
  | { type: 'TAKE_JOB'; career: CareerId }
  | { type: 'QUIT_JOB' }
  | { type: 'RETIRE' }
  | { type: 'TAKE_ENEM'; cursinho: boolean; pay?: PayMethod }
  | { type: 'APPLY_SISU'; primeira: CursoSisu; segunda: CursoSisu | null; partTime: boolean }
  | { type: 'ENROLL_PRIVATE'; course: CourseId; fies: boolean; partTime: boolean; pay?: PayMethod }
  | { type: 'BUY_QUALIFICATION'; id: QualificationId; pay?: PayMethod }
  | { type: 'BUY_INFLUENCER_GEAR'; pay?: PayMethod }
  | { type: 'SET_HOUSING'; housing: { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 } }
  | { type: 'BUY_HOUSE'; tier: Tier4 }
  | { type: 'BUY_CAR'; tier: CarTier; pay?: PayMethod }
  | { type: 'SELL_CAR' }
  | { type: 'DO_LEISURE'; id: LeisureId; pay?: PayMethod }
  | { type: 'TOGGLE_SUBSCRIPTION'; id: SubscriptionId }
  | { type: 'TOGGLE_INSURANCE'; id: InsuranceId; pay?: PayMethod }
  | { type: 'PAY_CARD' }
  | { type: 'TAKE_LOAN'; amount: Cents; years: number }
  | { type: 'FINANCE_HOUSE'; tier: Tier4; downPayment: Cents; years: number }
  | { type: 'PAY_OFF_DEBT'; id: string }
  | { type: 'BUY_ASSET'; id: AssetId; amount: Cents }
  | { type: 'SELL_ASSET'; id: AssetId; amount: Cents }
  | { type: 'PLEDGE_ASSET'; id: AssetId }
  | { type: 'RELEASE_ASSET'; id: AssetId }
  | { type: 'BUY_RENTAL'; tier: Tier4 }
  | { type: 'SELL_RENTAL'; id: string }
  | { type: 'SELL_HOUSE' }
  | { type: 'ACCEPT_DATE' }
  | { type: 'END_RELATIONSHIP' }
  | { type: 'PROPOSE'; party: 'nenhuma' | 'simples' | 'grande'; regime: Regime }
  | { type: 'DIVORCE' }
  | { type: 'TRY_CHILD'; on: boolean }
  | { type: 'DISMISS_CARD'; id: string }
  | { type: 'ACCEPT_OPPORTUNITY'; id: string }
  | { type: 'DECLINE_OPPORTUNITY'; id: string }
  | { type: 'SET_SCHOOL'; index: number; school?: 'publica' | 'particular'; college?: 'publica' | 'particular' };

const fail = (error: string): Result => ({ ok: false, error });
const NOME_QUALIFICACAO: Record<QualificationId, string> = {
  curso_online: 'Curso online', pos: 'Pós-graduação', mba: 'MBA',
};

// Cobra na hora: a validação de saldo (conta ou cartão) é a de pay(), antes de qualquer alteração.
const charge = (s: GameState, label: string, cost: number, patch: Partial<GameState>, method: PayMethod = 'conta'): Result =>
  pay(s, label, cost, method, patch);

// Paga da conta (só saldo positivo) primeiro o rotativo e depois a fatura.
function payCard(s: GameState): Result {
  if (s.bank.revolving + s.bank.cardInvoice <= 0) return fail('Nada a pagar no cartão.');
  if (s.cash <= 0) return fail(insufficientFunds);
  const rotativo = Math.min(s.bank.revolving, s.cash);
  const fatura = Math.min(s.bank.cardInvoice, s.cash - rotativo);
  const total = rotativo + fatura;
  return {
    ok: true,
    state: {
      ...s,
      cash: s.cash - total,
      currentYear: [...s.currentYear, { label: 'Pagamento do cartão', amount: -total }],
      bank: {
        ...s.bank,
        revolving: s.bank.revolving - rotativo,
        cardInvoice: s.bank.cardInvoice - fatura,
        cardLines: s.bank.cardInvoice - fatura === 0 ? [] : s.bank.cardLines,
      },
    },
  };
}

function takeJob(s: GameState, career: CareerId): Result {
  if (s.retired) return fail('Você está aposentado.');
  const need = CARREIRAS[career].requires;
  if (need.length > 0 && !need.some((c) => s.career.graduated.includes(c))) return fail('Você precisa se formar antes.');
  const study = s.career.study;
  const pending = s.career.pendingStudy;
  if ((study && !study.partTime) || (pending && !pending.partTime)) return fail('Você está estudando em tempo integral.');
  const experience = s.career.current === career ? s.career.experience : 0;
  const job = jobModeFor(s);
  return { ok: true, state: { ...s, career: { ...s.career, current: career, job, experience } } };
}

function hasStudyOrPending(s: GameState): boolean {
  return s.career.study !== null || s.career.pendingStudy !== null;
}

function enrollPrivate(s: GameState, a: Extract<Action, { type: 'ENROLL_PRIVATE' }>): Result {
  if (hasStudyOrPending(s)) return fail('Você já tem um curso em andamento.');
  const course = CURSOS[a.course];
  if (a.partTime && course.anosMeioPeriodo === null) return fail('Este curso não permite estudar e trabalhar.');
  if (a.fies && a.course === 'bootcamp') return fail('O FIES não financia este curso.');
  if (a.fies && (s.career.enem.melhorNota ?? 0) < FIES_NOTA_MINIMA) return fail(`O FIES exige nota do ENEM de ${FIES_NOTA_MINIMA} ou mais.`);
  const yearsTotal = a.partTime && course.anosMeioPeriodo !== null ? course.anosMeioPeriodo : course.anos;
  const pendingStudy = {
    courseId: a.course, mode: 'particular' as const, fies: a.fies, partTime: a.partTime, yearsDone: 0, yearsTotal,
  };
  const career = { ...s.career, pendingStudy };
  if (a.course === 'bootcamp') return charge(s, courseName('bootcamp'), price(BOOTCAMP_CUSTO, s), { career }, a.pay);
  return { ok: true, state: { ...s, career } };
}

// Cada qualificação vale uma vez na vida. Em save antigo, a que está em andamento também conta.
export const qualificacaoFeita = (s: GameState, id: QualificationId): boolean =>
  (s.career.qualificacoesFeitas ?? []).includes(id) || s.career.qualificationsInProgress.some((q) => q.id === id);

function buyQualification(s: GameState, id: QualificationId, method?: PayMethod): Result {
  if (s.career.job !== 'full' || s.career.current === null) return fail('Você precisa estar trabalhando na sua carreira.');
  if (qualificacaoFeita(s, id)) return fail(`Você já fez ${NOME_QUALIFICACAO[id]}.`);
  const q = QUALIFICACOES[id];
  const feitas = [...(s.career.qualificacoesFeitas ?? []), id];
  const cost = price(q.custo, s);
  const rng = rngFrom(s.rngState);
  const bonus = rng.uniform(q.bonus[0], q.bonus[1]);
  const career = q.anos === 0
    ? { ...s.career, qualificacoesFeitas: feitas, qualificationBonus: s.career.qualificationBonus + bonus }
    : { ...s.career, qualificacoesFeitas: feitas, qualificationsInProgress: [...s.career.qualificationsInProgress, { id, yearsLeft: q.anos, bonus }] };
  return charge(s, `Curso: ${NOME_QUALIFICACAO[id]}`, cost, { career, rngState: rng.state() }, method);
}

function buyGear(s: GameState, method?: PayMethod): Result {
  if (s.career.influencer.equipment >= INFLUENCER.equipamentoMax) return fail('Equipamento já está no máximo.');
  const influencer = { ...s.career.influencer, equipment: s.career.influencer.equipment + 1 };
  return charge(s, 'Equipamento de influenciador', price(INFLUENCER.equipamentoCusto, s), { career: { ...s.career, influencer } }, method);
}

function dismissCard(s: GameState, id: string): Result {
  if (!s.events.cards.some((c) => c.id === id)) return fail('Cartão não encontrado.');
  return { ok: true, state: { ...s, events: { ...s.events, cards: s.events.cards.map((c) => (c.id === id ? { ...c, resolved: true } : c)) } } };
}

// ADR-004: ação do jogador que estoura o tempo semanal (e piora o livre) é recusada.
export function applyAction(s: GameState, a: Action): Result {
  if (s.gameOver) return fail('O jogo terminou.');
  const r = dispatch(s, a);
  if (!r.ok || a.type === 'END_YEAR') return r;
  const antes = projectedFree(s);
  if (a.type === 'TRY_CHILD' && a.on && antes < TEMPO.filho) {
    return fail(`Sem tempo para um filho: ele ocupa ${TEMPO.filho} h/sem e você tem ${Math.max(0, antes)} h livres.`);
  }
  const depois = projectedFree(r.state);
  if (depois < 0 && depois < antes) {
    return fail(`Sem tempo: isso ocupa ${antes - depois} h/sem e você tem ${Math.max(0, antes)} h livres. Libere tempo antes (lazer, assinaturas, emprego ou estudo).`);
  }
  return r;
}

function dispatch(s: GameState, a: Action): Result {
  switch (a.type) {
    case 'END_YEAR': return { ok: true, state: endYear(s) };
    case 'TAKE_JOB': return takeJob(s, a.career);
    case 'RETIRE': return retire(s);
    case 'QUIT_JOB': return { ok: true, state: { ...s, career: { ...s.career, job: 'none' } } };
    case 'TAKE_ENEM': return takeEnem(s, a.cursinho, a.pay);
    case 'APPLY_SISU': return applySisu(s, a.primeira, a.segunda, a.partTime);
    case 'ENROLL_PRIVATE': return enrollPrivate(s, a);
    case 'BUY_QUALIFICATION': return buyQualification(s, a.id, a.pay);
    case 'BUY_INFLUENCER_GEAR': return buyGear(s, a.pay);
    case 'SET_HOUSING': return setHousing(s, a.housing);
    case 'BUY_HOUSE': return buyHouse(s, a.tier);
    case 'BUY_CAR': return buyCar(s, a.tier, a.pay);
    case 'SELL_CAR': return sellCar(s);
    case 'DO_LEISURE': return doLeisure(s, a.id, a.pay);
    case 'TOGGLE_SUBSCRIPTION': return toggleSubscription(s, a.id);
    case 'TOGGLE_INSURANCE': return toggleInsurance(s, a.id, a.pay);
    case 'PAY_CARD': return payCard(s);
    case 'TAKE_LOAN': return takeLoan(s, a.amount, a.years);
    case 'FINANCE_HOUSE': return financeHouse(s, a.tier, a.downPayment, a.years);
    case 'PAY_OFF_DEBT': return payOffDebt(s, a.id);
    case 'BUY_ASSET': return buyAsset(s, a.id, a.amount);
    case 'SELL_ASSET': return sellAsset(s, a.id, a.amount);
    case 'PLEDGE_ASSET': return pledgeAsset(s, a.id);
    case 'RELEASE_ASSET': return releaseAsset(s, a.id);
    case 'BUY_RENTAL': return buyRental(s, a.tier);
    case 'SELL_RENTAL': return sellRental(s, a.id);
    case 'SELL_HOUSE': return sellHouse(s);
    case 'ACCEPT_DATE': return acceptDate(s);
    case 'END_RELATIONSHIP': return endRelationship(s);
    case 'PROPOSE': return propose(s, a.party, a.regime);
    case 'DIVORCE': return divorceAction(s);
    case 'TRY_CHILD': return tryChild(s, a.on);
    case 'DISMISS_CARD': return dismissCard(s, a.id);
    case 'ACCEPT_OPPORTUNITY': return acceptOpportunity(s, a.id);
    case 'DECLINE_OPPORTUNITY': return declineOpportunity(s, a.id);
    case 'SET_SCHOOL': return setSchool(s, a.index, a.school, a.college);
  }
}
