import {
  ALUGUEL_MENSAL, ASSINATURAS, CARRO_CUSTO_ANUAL_FRACAO, CARRO_DEPRECIACAO, CARRO_PRECO, CASA_CUSTO_ANUAL_FRACAO,
  CASA_PRECO, NOME_CASA, CUSTO_VIDA_PAIS_APOSENTADO_MENSAL, CUSTO_VIDA_PAIS_FRACAO_RENDA, CUSTO_VIDA_SOZINHO_MENSAL, LAZER, TRANSPORTE_PUBLICO_MENSAL,
} from '../config/lifestyle';
import { CORRETAGEM_IMOVEL } from '../config/investments';
import { courseName, tuitionThisYear } from './careers';
import { pay, type Result } from './bank';
import { applyRate, type Cents } from './money';
import { familyCostLines } from './family';
import { insuranceCostLines } from './insurance';
import { saleBreakdown } from './sale';
import { price } from './state';
import type { CarTier, GameState, LeisureId, LedgerLine, PayMethod, SubscriptionId, Tier4 } from './types';

export { insufficientFunds, type Result } from './bank';

const NOME_CARRO: Record<CarTier, string> = { popular: 'popular', medio: 'médio', luxo: 'de luxo' };

const fail = (error: string): Result => ({ ok: false, error });
const post = (s: GameState, lines: LedgerLine[], patch: Partial<GameState>): Result => ({
  ok: true,
  state: {
    ...s,
    ...patch,
    cash: s.cash + lines.reduce((sum, l) => sum + l.amount, 0),
    currentYear: [...s.currentYear, ...lines],
  },
});

export function setHousing(s: GameState, h: { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 }): Result {
  if (s.housing.kind === 'propria') return fail('Você mora na sua casa própria.');
  // Continuar na mesma moradia não muda nada (o aumento de aluguel acumulado fica).
  if (h.kind === 'pais' && s.housing.kind === 'pais') return { ok: true, state: s };
  if (h.kind === 'aluguel' && s.housing.kind === 'aluguel' && h.tier === s.housing.tier) return { ok: true, state: s };
  // Mudar de casa zera o aumento de aluguel acumulado.
  return { ok: true, state: { ...s, housing: h, events: { ...s.events, rentFactor: 1 } } };
}

export function buyHouse(s: GameState, tier: Tier4): Result {
  if (s.housing.kind === 'propria') return fail('Você já tem casa própria.');
  const cost = price(CASA_PRECO[tier], s);
  return pay(s, `Compra: casa ${NOME_CASA[tier]}`, cost, 'conta', { housing: { kind: 'propria', tier, value: cost, cost } });
}

export function sellHouse(s: GameState): Result {
  const h = s.housing;
  if (h.kind !== 'propria') return fail('Você não tem casa própria.');
  const { fee, ir } = saleBreakdown(h.value, h.cost, h.value, CORRETAGEM_IMOVEL);
  const lines: LedgerLine[] = [{ label: 'Venda: casa', amount: h.value }, { label: 'Corretagem', amount: -fee }];
  if (ir > 0) lines.push({ label: 'IR sobre lucro: casa', amount: -ir });
  const mortgage = s.debts.find((d) => d.kind === 'imobiliario');
  if (mortgage) lines.push({ label: 'Quitação do financiamento', amount: -mortgage.principal });
  return post(s, lines, { housing: { kind: 'pais' }, debts: s.debts.filter((d) => d !== mortgage) });
}

export function buyCar(s: GameState, tier: CarTier, method: PayMethod = 'conta'): Result {
  const cost = price(CARRO_PRECO[tier], s);
  const patch: Partial<GameState> = { car: { tier, value: cost } };
  const label = `Compra: carro ${NOME_CARRO[tier]}`;
  if (!s.car) return pay(s, label, cost, method, patch);
  // A venda do carro antigo entra na conta antes; no cartão, só o preço novo vai à fatura.
  const sale: LedgerLine = { label: 'Venda: carro', amount: s.car.value };
  const sold: GameState = { ...s, cash: s.cash + sale.amount, currentYear: [...s.currentYear, sale] };
  return pay(sold, label, cost, method, patch);
}

export function sellCar(s: GameState): Result {
  if (!s.car) return fail('Você não tem carro.');
  return post(s, [{ label: 'Venda: carro', amount: s.car.value }], { car: null, insurance: { ...s.insurance, auto: false } });
}

export function doLeisure(s: GameState, id: LeisureId, method: PayMethod = 'conta'): Result {
  if (s.leisureThisYear.includes(id)) return fail('Você já fez isso este ano.');
  const cost = price(LAZER[id].custo, s);
  return pay(s, `Lazer: ${LAZER[id].nome}`, cost, method, { leisureThisYear: [...s.leisureThisYear, id] });
}

// Ligar e desligar não move dinheiro: o custo fica provisionado e o fechamento do ano
// cobra o ano inteiro das assinaturas ligadas naquele momento (ADR-003).
export function toggleSubscription(s: GameState, id: SubscriptionId): Result {
  return { ok: true, state: { ...s, subscriptions: { ...s.subscriptions, [id]: !s.subscriptions[id] } } };
}

export function subscriptionCostLines(s: GameState): LedgerLine[] {
  return (Object.keys(ASSINATURAS) as SubscriptionId[])
    .filter((id) => s.subscriptions[id])
    .map((id) => ({ label: `Assinatura: ${ASSINATURAS[id].nome}`, amount: -price(ASSINATURAS[id].custoAnual, s) }));
}

export function baseCostLines(s: GameState, netIncome: Cents, retired: boolean = s.retired): LedgerLine[] {
  const lines: LedgerLine[] = [];
  const h = s.housing;
  const withParents = h.kind === 'pais';
  lines.push({
    label: 'Custo de vida',
    amount: -(withParents
      ? (retired ? price(CUSTO_VIDA_PAIS_APOSENTADO_MENSAL * 12, s) : applyRate(Math.max(0, netIncome), CUSTO_VIDA_PAIS_FRACAO_RENDA))
      : price(CUSTO_VIDA_SOZINHO_MENSAL * 12, s)),
  });
  if (h.kind === 'aluguel') lines.push({ label: 'Aluguel', amount: -Math.round(price(ALUGUEL_MENSAL[h.tier] * 12, s) * s.events.rentFactor) });
  // Proporcional ao valor do bem, que já está em reais do momento: não passa por price().
  if (h.kind === 'propria') lines.push({ label: 'Condomínio e IPTU', amount: -applyRate(h.value, CASA_CUSTO_ANUAL_FRACAO) });
  if (s.car) lines.push({ label: 'Custos do carro', amount: -applyRate(s.car.value, CARRO_CUSTO_ANUAL_FRACAO) });
  else if (!withParents || retired) lines.push({ label: 'Transporte público', amount: -price(TRANSPORTE_PUBLICO_MENSAL * 12, s) });
  lines.push(...insuranceCostLines(s));
  const st = s.career.study;
  if (st && st.mode === 'particular' && !st.fies) lines.push({ label: `Mensalidade: ${courseName(st.courseId)}`, amount: -tuitionThisYear(s) });
  return lines.filter((l) => l.amount !== 0);
}

// Com assinaturas: despesa anual de referência (meta de independência). A abertura do ano
// passa { assinaturas: false }, porque elas são cobradas no fechamento (ADR-003).
export function annualCostLines(
  s: GameState, netIncome: Cents, retired: boolean = s.retired, { assinaturas = true }: { assinaturas?: boolean } = {},
): LedgerLine[] {
  const base = baseCostLines(s, netIncome, retired);
  return [...base, ...(assinaturas ? subscriptionCostLines(s) : []), ...familyCostLines(s, base, netIncome)];
}

// Custo mensal total de sair da casa dos pais para um aluguel: aluguel + custo de vida sozinho
// + transporte público (só quem não tem carro).
export function moveOutMonthlyCost(s: GameState, tier: Tier4): Cents {
  const transporte = s.car ? 0 : TRANSPORTE_PUBLICO_MENSAL;
  return price(ALUGUEL_MENSAL[tier] + CUSTO_VIDA_SOZINHO_MENSAL + transporte, s);
}

export function depreciateCar(s: GameState): GameState {
  if (!s.car) return s;
  return { ...s, car: { ...s.car, value: Math.round(s.car.value * (1 - CARRO_DEPRECIACAO)) } };
}
