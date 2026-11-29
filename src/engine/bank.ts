import { EVENTO_JUROS_CHEQUE, EVENTO_LIMITE_CARTAO, EVENTO_LIMITE_CHEQUE, ROTATIVO_JUROS_MES } from '../config/bank';
import { VENDA_FORCADA_DESCONTO_IMOVEL } from '../config/economy';
import { compound, formatBRL, formatPct, type Cents } from './money';
import type { Rng } from './rng';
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

// Fechamento bancário do ano, sem rng. O estado devolvido já tem o dinheiro movido; as linhas vão para o relatório.
export function bankClose(s: GameState): { state: GameState; lines: LedgerLine[]; notes: string[] } {
  const lines: LedgerLine[] = [];
  const notes: string[] = [];
  let cash = s.cash;
  let revolving = s.bank.revolving;
  const post = (label: string, amount: Cents): void => { lines.push({ label, amount }); cash += amount; };

  // 1. Juros só do rotativo herdado de anos anteriores (a fatura deste ano ainda não entrou).
  const juros = Math.round(revolving * compound(ROTATIVO_JUROS_MES, 12));
  if (juros > 0) {
    revolving += juros;
    notes.push(`Juros do rotativo: ${formatBRL(juros)}.`);
  }

  // 2. Fatura: paga o que a conta cobre; o resto vira rotativo.
  const invoice = s.bank.cardInvoice;
  const pago = Math.min(invoice, Math.max(0, cash));
  if (pago > 0) post('Fatura do cartão', -pago);
  if (invoice > pago) {
    revolving += invoice - pago;
    notes.push(`Fatura não paga virou rotativo: ${formatBRL(invoice - pago)}.`);
  }

  // 3. Juros do cheque especial sobre o saldo negativo.
  if (cash < 0) post('Juros do cheque especial', -Math.round(-cash * compound(s.bank.overdraftRate, 12)));

  // 4. Cartão estourado: regra do plano, o excedente do limite é cobrado na conta.
  const limit = cardLimit(s);
  if (revolving > limit) {
    post('Cartão estourado: excedente cobrado na conta', -(revolving - limit));
    revolving = limit;
  }

  return {
    state: { ...s, cash, bank: { ...s.bank, revolving, cardInvoice: 0, cardLines: [] } },
    lines,
    notes,
  };
}

// Vende carro e depois casa enquanto o saldo estiver abaixo do limite do cheque especial.
export function forcedSale(s: GameState, limit: Cents): { state: GameState; lines: LedgerLine[]; bankrupt: boolean } {
  const lines: LedgerLine[] = [];
  let st: GameState = { ...s };
  const post = (label: string, amount: Cents): void => { lines.push({ label, amount }); st = { ...st, cash: st.cash + amount }; };
  if (st.cash < -limit && st.car) {
    post('Venda forçada: carro', st.car.value);
    st = { ...st, car: null };
  }
  if (st.cash < -limit && st.housing.kind === 'propria') {
    post('Venda forçada: casa', Math.round(st.housing.value * (1 - VENDA_FORCADA_DESCONTO_IMOVEL)));
    const mortgage = st.debts.find((d) => d.kind === 'imobiliario');
    if (mortgage) {
      post('Quitação do financiamento', -mortgage.principal);
      st = { ...st, debts: st.debts.filter((d) => d !== mortgage) };
    }
    st = { ...st, housing: { kind: 'aluguel', tier: 'economica' } };
  }
  return { state: st, lines, bankrupt: st.cash < -limit };
}

// Prévia do fechamento (sem rng nem gastos médicos): a UI mostra o que acontece se o ano acabasse agora.
export function closingProjection(s: GameState): {
  cashAfter: Cents; limit: Cents; forcedSale: boolean; bankrupt: boolean; state: GameState;
} {
  const limit = creditLimit(s);
  const closed = bankClose(s);
  const sold = forcedSale(closed.state, limit);
  return {
    cashAfter: closed.state.cash, limit, forcedSale: closed.state.cash < -limit, bankrupt: sold.bankrupt, state: sold.state,
  };
}

// Sorteios do banco no fim do ano: limite do cheque, limite do cartão e juros do cheque (sempre três sorteios).
export function bankEvents(s: GameState, rng: Rng): { state: GameState; notes: string[] } {
  const notes: string[] = [];
  let bank = s.bank;
  const here = (): GameState => ({ ...s, bank });

  if (rng.chance(EVENTO_LIMITE_CHEQUE.chance) && bank.overdraftFraction < EVENTO_LIMITE_CHEQUE.max) {
    bank = { ...bank, overdraftFraction: Math.min(EVENTO_LIMITE_CHEQUE.max, bank.overdraftFraction + EVENTO_LIMITE_CHEQUE.passo) };
    notes.push(`Seu limite do cheque especial aumentou para ${formatBRL(creditLimit(here()))}.`);
  }
  if (rng.chance(EVENTO_LIMITE_CARTAO.chance) && bank.cardFactor < EVENTO_LIMITE_CARTAO.max) {
    bank = { ...bank, cardFactor: Math.min(EVENTO_LIMITE_CARTAO.max, bank.cardFactor + EVENTO_LIMITE_CARTAO.passo) };
    notes.push(`Seu limite do cartão aumentou para ${formatBRL(cardLimit(here()))}.`);
  }
  if (rng.chance(EVENTO_JUROS_CHEQUE.chance)) {
    const rate = Math.round(rng.uniform(EVENTO_JUROS_CHEQUE.min, EVENTO_JUROS_CHEQUE.max) * 1000) / 1000;
    bank = { ...bank, overdraftRate: rate };
    notes.push(`Seus juros do cheque especial mudaram para ${formatPct(rate)} ao mês.`);
  }
  return { state: here(), notes };
}
