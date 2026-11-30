import { EMPRESTIMO, FINANCIAMENTO } from '../config/bank';
import { CASA_PRECO } from '../config/lifestyle';
import { incomeOfYear, pay, type Result } from './bank';
import { annuityPayment, formatBRL, formatPct, type Cents } from './money';
import { price } from './state';
import type { Debt, GameState, Tier4 } from './types';

const fail = (error: string): Result => ({ ok: false, error });

export const loanRate = (s: GameState): number => s.economy.current.selic + EMPRESTIMO.spread;
export const mortgageRate = (s: GameState): number => s.economy.current.selic + FINANCIAMENTO.spread;

// Primeira parcela do SAC: amortização constante mais juros sobre o saldo inteiro.
export function firstSacPayment(principal: Cents, rate: number, years: number): Cents {
  return Math.round(principal / years) + Math.round(principal * rate);
}

// Parcela do ano de uma dívida (0 em carência).
export function paymentDue(d: Debt): Cents {
  if (d.carencia) return 0;
  return d.system === 'sac' ? firstSacPayment(d.principal, d.annualRate, d.yearsLeft) : d.annualPayment;
}

// Soma das parcelas anuais das dívidas fora da carência (usada também pela prévia da UI).
export function annualDebtPayments(s: GameState): Cents {
  return s.debts.reduce((acc, d) => acc + paymentDue(d), 0);
}

export function maxLoan(s: GameState, years: number): Cents {
  const folga = Math.round(EMPRESTIMO.fracaoRendaMax * incomeOfYear(s)) - annualDebtPayments(s);
  if (folga <= 0) return 0;
  const r = loanRate(s);
  return Math.floor((folga * (1 - (1 + r) ** -years)) / r);
}

export function takeLoan(s: GameState, amount: Cents, years: number): Result {
  if (!Number.isInteger(years) || years < EMPRESTIMO.anosMin || years > EMPRESTIMO.anosMax) {
    return fail(`Prazo de ${EMPRESTIMO.anosMin} a ${EMPRESTIMO.anosMax} anos.`);
  }
  if (!Number.isInteger(amount) || amount <= 0) return fail('Valor inválido.');
  const max = maxLoan(s, years);
  if (amount > max) return fail(`Valor acima do disponível: ${formatBRL(max)}.`);
  const debt: Debt = {
    id: `d${s.bank.nextDebtId}`, kind: 'pessoal', label: 'Empréstimo pessoal', principal: amount, annualRate: loanRate(s),
    yearsLeft: years, annualPayment: annuityPayment(amount, loanRate(s), years), carencia: false, system: 'price',
  };
  return {
    ok: true,
    state: {
      ...s,
      cash: s.cash + amount,
      debts: [...s.debts, debt],
      bank: { ...s.bank, nextDebtId: s.bank.nextDebtId + 1 },
      currentYear: [...s.currentYear, { label: 'Empréstimo pessoal recebido', amount }],
    },
  };
}

export function financeHouse(s: GameState, tier: Tier4, downPayment: Cents, years: number): Result {
  if (s.housing.kind === 'propria') return fail('Você já tem casa própria.');
  if (!Number.isInteger(years) || years < 1 || years > FINANCIAMENTO.anosMax) {
    return fail(`Prazo de 1 a ${FINANCIAMENTO.anosMax} anos.`);
  }
  const valor = price(CASA_PRECO[tier], s);
  const minimo = Math.ceil(valor * FINANCIAMENTO.entradaMin);
  if (!Number.isInteger(downPayment) || downPayment < minimo || downPayment > valor) {
    return fail(`Entrada mínima de ${formatPct(FINANCIAMENTO.entradaMin)}: ${formatBRL(minimo)}.`);
  }
  const financiado = valor - downPayment;
  if (
    financiado > 0 &&
    firstSacPayment(financiado, mortgageRate(s), years) > Math.round(FINANCIAMENTO.fracaoRendaMax * incomeOfYear(s))
  ) {
    return fail(`Parcela acima de ${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda.`);
  }
  const debts: Debt[] = financiado > 0
    ? [...s.debts, {
      id: `d${s.bank.nextDebtId}`, kind: 'imobiliario', label: 'Financiamento imobiliário', principal: financiado,
      annualRate: mortgageRate(s), yearsLeft: years, annualPayment: 0, carencia: false, system: 'sac',
    }]
    : s.debts;
  const nextDebtId = financiado > 0 ? s.bank.nextDebtId + 1 : s.bank.nextDebtId;
  return pay(s, `Entrada: casa ${tier}`, downPayment, 'conta', {
    housing: { kind: 'propria', tier, value: valor, cost: valor }, debts, bank: { ...s.bank, nextDebtId },
  });
}

export function payOffDebt(s: GameState, id: string): Result {
  const d = s.debts.find((x) => x.id === id);
  if (!d) return fail('Dívida não encontrada.');
  return pay(s, `Quitação: ${d.label}`, d.principal, 'conta', { debts: s.debts.filter((x) => x !== d) });
}
