import {
  EVENTO_JUROS_CHEQUE, EVENTO_LIMITE_CARTAO, EVENTO_LIMITE_CHEQUE, GARANTIA_FRACAO, ORDEM_VENDA_FORCADA, ROTATIVO_JUROS_MES,
} from '../config/bank';
import { VENDA_FORCADA_DESCONTO_IMOVEL } from '../config/economy';
import { ATIVOS, IR_INVESTIMENTO } from '../config/investments';
import { NOME_IMOVEL } from '../config/lifestyle';
import { compound, formatBRL, formatPct, type Cents } from './money';
import type { Rng } from './rng';
import { saleBreakdown } from './sale';
import { ASSET_IDS, type AssetId, type GameState, type LedgerLine, type PayMethod } from './types';

export type Result = { ok: true; state: GameState } | { ok: false; error: string };
export const insufficientFunds = 'Saldo insuficiente.';
export const cardLimitError = 'Limite do cartão insuficiente.';

// Renda líquida de trabalho (mais o salário do cônjuge em comunhão) lançada na abertura do ano (0 se não houver).
// Não recalcula annualNetIncome: isso consumiria o rng do influenciador de novo.
export function incomeOfYear(s: GameState): Cents {
  return s.currentYear
    .filter((l) => l.amount > 0 && (l.label.startsWith('Salário líquido') || l.label.startsWith('Receita líquida') || l.label.startsWith('Salário do cônjuge')))
    .reduce((sum, l) => sum + l.amount, 0);
}

// Renda líquida de trabalho só do jogador (sem o salário do cônjuge): base da pensão e das despesas de referência.
export function playerWorkIncome(s: GameState): Cents {
  return s.currentYear
    .filter((l) => l.amount > 0 && (l.label.startsWith('Salário líquido') || l.label.startsWith('Receita líquida')))
    .reduce((sum, l) => sum + l.amount, 0);
}

// Soma do valor dos ativos em garantia.
export function pledgedValue(s: GameState): Cents {
  return Object.values(s.investments).reduce((sum, h) => sum + (h?.pledged ? h.value : 0), 0);
}

// Limite do cheque especial: fração da renda líquida mensal do ano (0 sem renda) mais a parte da garantia.
// Usado no fechamento e na UI.
export function creditLimit(s: GameState): Cents {
  return Math.round((s.bank.overdraftFraction * incomeOfYear(s)) / 12) + Math.round(GARANTIA_FRACAO * pledgedValue(s));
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

// Ativos com posição na ordem da venda forçada: garantia primeiro; em cada grupo, pela classe e depois pelo catálogo.
function ordemDeVenda(s: GameState): AssetId[] {
  const classe = (id: AssetId): number => ORDEM_VENDA_FORCADA.indexOf(ATIVOS[id].classe);
  const doGrupo = (pledged: boolean): AssetId[] =>
    ASSET_IDS.filter((id) => s.investments[id] && s.investments[id]!.pledged === pledged).sort((a, b) => classe(a) - classe(b));
  return [...doGrupo(true), ...doGrupo(false)];
}

// Vende, na ordem: ativos (garantia primeiro), imóveis alugados, carro e casa, enquanto o saldo estiver abaixo do limite.
// O limite é sempre o recebido: garantia vendida não o reduz no mesmo fechamento.
export function forcedSale(s: GameState, limit: Cents): { state: GameState; lines: LedgerLine[]; bankrupt: boolean } {
  const lines: LedgerLine[] = [];
  let st: GameState = { ...s };
  const post = (label: string, amount: Cents): void => { lines.push({ label, amount }); st = { ...st, cash: st.cash + amount }; };
  const falta = (): Cents => -limit - st.cash;

  for (const id of ordemDeVenda(s)) {
    if (falta() <= 0) break;
    const h = st.investments[id]!;
    if (h.value <= 0) continue;
    const need = falta();
    const fracaoLucro = Math.max(0, 1 - h.cost / h.value);
    let bruto = Math.min(h.value, Math.ceil(need / (1 - IR_INVESTIMENTO * fracaoLucro)));
    while (saleBreakdown(h.value, h.cost, bruto, 0).net < need && bruto < h.value) bruto += 1;
    const { costPart, ir } = saleBreakdown(h.value, h.cost, bruto, 0);
    const investments = { ...st.investments };
    if (bruto === h.value) delete investments[id];
    else investments[id] = { ...h, value: h.value - bruto, cost: h.cost - costPart };
    st = { ...st, investments };
    const nome = ATIVOS[id].nome;
    post(`Venda forçada: ${nome}`, bruto);
    if (ir > 0) post(`IR sobre lucro: ${nome}`, -ir);
  }
  for (const r of s.rentals) {
    if (falta() <= 0) break;
    const venda = Math.round(r.value * (1 - VENDA_FORCADA_DESCONTO_IMOVEL));
    const { ir } = saleBreakdown(venda, r.cost, venda, 0);
    post(`Venda forçada: imóvel ${NOME_IMOVEL[r.tier]}`, venda);
    if (ir > 0) post('IR sobre lucro: imóvel', -ir);
    st = { ...st, rentals: st.rentals.filter((x) => x.id !== r.id) };
  }
  if (falta() > 0 && st.car) {
    post('Venda forçada: carro', st.car.value);
    st = { ...st, car: null, insurance: { ...st.insurance, auto: false } };
  }
  if (falta() > 0 && st.housing.kind === 'propria') {
    post('Venda forçada: casa', Math.round(st.housing.value * (1 - VENDA_FORCADA_DESCONTO_IMOVEL)));
    const mortgage = st.debts.find((d) => d.kind === 'imobiliario');
    if (mortgage) {
      post('Quitação do financiamento', -mortgage.principal);
      st = { ...st, debts: st.debts.filter((d) => d !== mortgage) };
    }
    // Contrato novo: o aumento de aluguel acumulado não vai junto.
    st = { ...st, housing: { kind: 'aluguel', tier: 'economica' }, events: { ...st.events, rentFactor: 1 } };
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
