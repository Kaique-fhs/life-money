import { subscriptionCostLines } from '../engine/lifestyle';
import type { Cents } from '../engine/money';
import type { GameState } from '../engine/types';

export interface YearSummary {
  incomeYear: Cents;
  expensesYear: Cents;
  surplusYear: Cents;
  monthlyNet: Cents;
  monthlyExpenses: Cents;
}

// Resumo do ano corrente a partir dos lançamentos de currentYear e das assinaturas provisionadas.
export function yearSummary(s: GameState): YearSummary {
  let incomeYear = 0;
  let expensesYear = 0;
  for (const l of s.currentYear) {
    if (l.amount > 0) incomeYear += l.amount;
    else expensesYear += -l.amount;
  }
  // Assinaturas ligadas ainda não foram cobradas: o fechamento do ano as cobra (ADR-003).
  for (const l of subscriptionCostLines(s)) expensesYear += -l.amount;
  return {
    incomeYear,
    expensesYear,
    surplusYear: incomeYear - expensesYear,
    monthlyNet: Math.round(incomeYear / 12),
    monthlyExpenses: Math.round(expensesYear / 12),
  };
}
