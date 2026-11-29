import type { Cents } from './money';
import type { GameState, LedgerLine, PayMethod } from './types';

export type Result = { ok: true; state: GameState } | { ok: false; error: string };
export const insufficientFunds = 'Saldo insuficiente.';
export const cardLimitError = 'Limite do cartão insuficiente.';

// Renda líquida de trabalho lançada na abertura do ano (0 se não houver).
// Não recalcula annualNetIncome: isso consumiria o rng do influenciador de novo.
export function incomeOfYear(s: GameState): Cents {
  const line = s.currentYear.find(
    (l) => l.amount > 0 && (l.label.startsWith('Salário líquido') || l.label.startsWith('Receita líquida')),
  );
  return line ? line.amount : 0;
}

// Limite do cheque especial: fração da renda líquida mensal do ano (0 sem renda). Usado no fechamento e na UI.
export function creditLimit(s: GameState): Cents {
  return Math.round((s.bank.overdraftFraction * incomeOfYear(s)) / 12);
}

export function cardLimit(s: GameState): Cents {
  return Math.round((s.bank.cardFactor * incomeOfYear(s)) / 12);
}

export function cardAvailable(s: GameState): Cents {
  return Math.max(0, cardLimit(s) - s.bank.cardInvoice - s.bank.revolving);
}

export function accountAvailable(s: GameState): Cents {
  return s.cash + creditLimit(s);
}

// Única validação de saldo das compras. O patch vale antes dos campos de dinheiro (não sobrescreve cash/bank).
export function pay(s: GameState, label: string, cost: Cents, method: PayMethod, patch: Partial<GameState> = {}): Result {
  const line: LedgerLine = { label, amount: -cost };
  if (method === 'cartao') {
    if (cost > cardAvailable(s)) return { ok: false, error: cardLimitError };
    return {
      ok: true,
      state: {
        ...s,
        ...patch,
        bank: { ...s.bank, cardInvoice: s.bank.cardInvoice + cost, cardLines: [...s.bank.cardLines, line] },
      },
    };
  }
  if (cost > accountAvailable(s)) return { ok: false, error: insufficientFunds };
  return { ok: true, state: { ...s, ...patch, cash: s.cash - cost, currentYear: [...s.currentYear, line] } };
}
