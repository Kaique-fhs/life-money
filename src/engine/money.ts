// Dinheiro sempre em centavos inteiros. Só formatBRL converte para texto.
export type Cents = number;

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function brl(reais: number): Cents {
  return Math.round(reais * 100);
}

export function formatBRL(c: Cents): string {
  const texto = fmt.format(Math.abs(c) / 100).replace(/[\u00a0\u202f]/g, ' ');
  return c < 0 ? `-${texto}` : texto;
}

const fmtPct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

export function formatPct(rate: number): string {
  return fmtPct.format(rate).replace(/[  ]/g, ' ');
}

export function applyRate(c: Cents, rate: number): Cents {
  return Math.round(c * rate);
}

export function compound(rate: number, periods: number): number {
  return Math.pow(1 + rate, periods) - 1;
}

// Parcela anual pela tabela Price.
export function annuityPayment(principal: Cents, annualRate: number, years: number): Cents {
  if (annualRate === 0) return Math.round(principal / years);
  return Math.round((principal * annualRate) / (1 - Math.pow(1 + annualRate, -years)));
}
