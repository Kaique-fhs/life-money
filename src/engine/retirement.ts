import { ANOS_INSS_CHEIO, META_INDEPENDENCIA, RETIRADA_SEGURA } from '../config/retirement';
import { INSS_FAIXAS } from '../config/taxes';
import { playerWorkIncome, type Result } from './bank';
import { annualCostLines } from './lifestyle';
import { annualDebtPayments } from './loans';
import type { Cents } from './money';
import { investedWealth, price } from './state';
import type { GameState } from './types';

// Despesas do ano: custos de vida (linhas negativas) mais parcelas das dívidas.
export function annualExpenses(s: GameState): Cents {
  // Quem mora com os pais é medido como aposentado: meta e despesa pós-aposentadoria são a mesma grandeza.
  const custos = annualCostLines(s, playerWorkIncome(s), s.retired || s.housing.kind === 'pais').reduce((acc, l) => acc + l.amount, 0);
  return -custos + annualDebtPayments(s);
}

export const fiTarget = (s: GameState): Cents => META_INDEPENDENCIA * annualExpenses(s);

export function reachedFi(s: GameState): boolean {
  return annualExpenses(s) > 0 && investedWealth(s) >= fiTarget(s);
}

export const safeWithdrawal = (s: GameState): Cents => Math.round(investedWealth(s) * RETIRADA_SEGURA);

export function recordContribution(s: GameState, base: Cents): GameState {
  if (base <= 0) return s;
  return { ...s, inss: { years: s.inss.years + 1, sumRealGross: s.inss.sumRealGross + Math.round(base / s.priceIndex) } };
}

export function inssBenefitMonthly(s: GameState): Cents {
  const { years, sumRealGross } = s.inss;
  if (years === 0) return 0;
  const teto = price(INSS_FAIXAS[INSS_FAIXAS.length - 1].ate, s);
  const media = (sumRealGross / years) * s.priceIndex * Math.min(years / ANOS_INSS_CHEIO, 1);
  return Math.min(Math.round(media), teto);
}

export function retire(s: GameState): Result {
  if (s.retired) return { ok: false, error: 'Você já está aposentado.' };
  if (s.fiAge === null) return { ok: false, error: 'Você ainda não atingiu a independência financeira.' };
  return {
    ok: true,
    state: {
      ...s,
      retired: true,
      career: { ...s.career, job: 'none' },
      log: [...s.log, { age: s.age, text: `Aposentou-se aos ${s.age} anos.` }],
    },
  };
}
