import {
  ALUGUEL, CASADO_FELICIDADE, CASAMENTO_FELICIDADE, DIVORCIO_FELICIDADE, ENVELHECIMENTO, NAMORO_FELICIDADE, ESTRESSE_PARCELAS, ESTRESSE_ROTATIVO, ESTRESSE_SALDO_NEGATIVO, FELICIDADE_MAX, FELICIDADE_MIN, GASTO_MEDICO,
  IDADE_CARRO, IDADE_PAIS_PENALIDADE, LAZER_FAMILIA_FATOR, MORTE, NASCIMENTO_FELICIDADE, FILHOS_ECONOMICA, SAUDE_BAIXA, SAUDE_LAZER, SAUDE_MAX, SAUDE_MIN, SEM_CARRO, SEM_LAZER, SEM_MORADIA,
} from '../config/wellbeing';
import { ASSINATURAS, EXTRA_CARRO, EXTRA_CASA_PROPRIA, LAZER } from '../config/lifestyle';
import type { Cents } from './money';
import { childrenAtHome } from './state';
import type { Rng } from './rng';
import type { GameState, LeisureId, ScoreLine, SubscriptionId } from './types';

const LEISURE_IDS = Object.keys(LAZER) as LeisureId[];
const SUBSCRIPTION_IDS = Object.keys(ASSINATURAS) as SubscriptionId[];

const CAR_LABEL = { popular: 'Carro popular', medio: 'Carro médio', luxo: 'Carro de luxo' } as const;
const HOUSE_LABEL = { economica: 'Casa própria econômica', padrao: 'Casa própria padrão', premium: 'Casa própria premium', luxo: 'Casa própria de luxo' } as const;

// Retorno decrescente: cada ano seguido no mesmo extra rende 1 ponto a menos, no mínimo 1.
export function extraBonus(base: number, streak: number): number {
  return base <= 0 ? 0 : Math.max(1, base - streak);
}

export function clampHappiness(n: number): number {
  return Math.min(FELICIDADE_MAX, Math.max(FELICIDADE_MIN, n));
}

export function clampHealth(n: number): number {
  return Math.min(SAUDE_MAX, Math.max(SAUDE_MIN, n));
}

export function happinessLines(s: GameState, annualDebtPayments: Cents, annualNetIncome: Cents): ScoreLine[] {
  const lines: ScoreLine[] = [];
  const streak = (key: string): number => s.streaks[key] ?? 0;

  if (s.age >= IDADE_CARRO && !s.car) lines.push({ label: 'Sem carro', delta: SEM_CARRO });
  if (s.housing.kind === 'aluguel') lines.push({ label: 'Mora de aluguel', delta: ALUGUEL });
  else if (s.housing.kind === 'pais' && s.age >= IDADE_PAIS_PENALIDADE) lines.push({ label: 'Mora com os pais', delta: SEM_MORADIA });

  if (s.leisureThisYear.length === 0) lines.push({ label: 'Sem lazer no ano', delta: SEM_LAZER });
  else {
    const emFamilia = s.family.partner?.stage === 'casado' || childrenAtHome(s).length > 0;
    for (const id of LEISURE_IDS) {
      if (s.leisureThisYear.includes(id)) {
        const delta = extraBonus(LAZER[id].felicidade, streak(`leisure:${id}`));
        lines.push({ label: LAZER[id].nome, delta: emFamilia ? delta * LAZER_FAMILIA_FATOR : delta });
      }
    }
  }

  if (s.car) {
    const base = EXTRA_CARRO[s.car.tier];
    if (base > 0) lines.push({ label: CAR_LABEL[s.car.tier], delta: extraBonus(base, streak(`car:${s.car.tier}`)) });
  }
  if (s.housing.kind === 'propria') {
    const base = EXTRA_CASA_PROPRIA[s.housing.tier];
    if (base > 0) lines.push({ label: HOUSE_LABEL[s.housing.tier], delta: extraBonus(base, streak(`house:${s.housing.tier}`)) });
  }

  for (const id of SUBSCRIPTION_IDS) {
    if (s.subscriptions[id]) lines.push({ label: ASSINATURAS[id].nome, delta: extraBonus(ASSINATURAS[id].felicidade, streak(`sub:${id}`)) });
  }

  const partner = s.family.partner;
  if (partner?.stage === 'namoro') lines.push({ label: 'Namoro', delta: extraBonus(NAMORO_FELICIDADE, streak('family:namoro')) });
  if (partner?.stage === 'casado') lines.push({ label: 'Casamento', delta: extraBonus(CASADO_FELICIDADE, streak('family:casado')) });
  if (s.family.marriedThisYear) lines.push({ label: 'Casou neste ano', delta: CASAMENTO_FELICIDADE });
  if (s.family.divorcedThisYear) lines.push({ label: 'Divórcio', delta: DIVORCIO_FELICIDADE });
  if (s.family.bornThisYear > 0) lines.push({ label: 'Nascimento', delta: NASCIMENTO_FELICIDADE * s.family.bornThisYear });
  const economica = (s.housing.kind === 'aluguel' || s.housing.kind === 'propria') && s.housing.tier === 'economica';
  if (economica && childrenAtHome(s).length >= FILHOS_ECONOMICA.minimo) {
    lines.push({ label: 'Família grande em casa econômica', delta: FILHOS_ECONOMICA.delta });
  }

  const low = SAUDE_BAIXA.find((f) => s.health < f.abaixo);
  if (low) lines.push({ label: 'Saúde baixa', delta: low.delta });
  if (annualDebtPayments > ESTRESSE_PARCELAS.fracao * annualNetIncome) {
    lines.push({ label: 'Parcelas acima de 30% da renda', delta: ESTRESSE_PARCELAS.delta });
  }
  if (s.cash < 0) lines.push({ label: 'Conta no negativo', delta: ESTRESSE_SALDO_NEGATIVO });
  if (s.bank.revolving > 0) lines.push({ label: 'Rotativo do cartão', delta: ESTRESSE_ROTATIVO });
  lines.push(...s.events.pendingHappiness);
  return lines;
}

export function previewHappiness(s: GameState, annualDebtPayments: Cents, annualNetIncome: Cents): number {
  const sum = happinessLines(s, annualDebtPayments, annualNetIncome).reduce((acc, l) => acc + l.delta, 0);
  return clampHappiness(s.happiness + sum);
}

export function healthLines(s: GameState, rng: Rng): { lines: ScoreLine[]; medicalCost: Cents } {
  const aging = ENVELHECIMENTO.find((f) => s.age <= f.ate) ?? ENVELHECIMENTO[ENVELHECIMENTO.length - 1];
  const lines: ScoreLine[] = [{ label: 'Idade', delta: aging.delta }];
  if (s.subscriptions.academia) lines.push({ label: 'Academia', delta: ASSINATURAS.academia.saude });
  if (s.leisureThisYear.length > 0) lines.push({ label: 'Lazer', delta: SAUDE_LAZER });
  lines.push(...s.events.pendingHealth);
  const medicalCost = s.health < GASTO_MEDICO.abaixo ? Math.round(rng.uniform(GASTO_MEDICO.min, GASTO_MEDICO.max) * s.priceIndex) : 0;
  return { lines, medicalCost };
}

export function naturalDeathChance(age: number, health: number): number {
  if (age < MORTE.idadeInicio) return 0;
  const p = MORTE.base * 2 ** ((age - MORTE.idadeInicio) / MORTE.dobraACada) * (1.5 - health / 100);
  return Math.min(1, Math.max(0, p));
}

export function nextStreaks(s: GameState): Record<string, number> {
  const keys: string[] = [];
  if (s.car) keys.push(`car:${s.car.tier}`);
  if (s.housing.kind === 'propria') keys.push(`house:${s.housing.tier}`);
  for (const id of SUBSCRIPTION_IDS) if (s.subscriptions[id]) keys.push(`sub:${id}`);
  for (const id of s.leisureThisYear) keys.push(`leisure:${id}`);
  if (s.family.partner?.stage === 'namoro') keys.push('family:namoro');
  if (s.family.partner?.stage === 'casado') keys.push('family:casado');
  const next: Record<string, number> = {};
  for (const k of keys) next[k] = (s.streaks[k] ?? 0) + 1;
  return next;
}
