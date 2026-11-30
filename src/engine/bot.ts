import { CARRO_PRECO, ASSINATURAS, LAZER } from '../config/lifestyle';
import { CURSINHO_CUSTO } from '../config/careers';
import { applyAction, type Action } from './actions';
import { insuranceAnnualCost } from './insurance';
import { moveOutMonthlyCost } from './lifestyle';
import type { Cents } from './money';
import { price } from './state';
import type { GameState } from './types';

// Jogador razoável para o balanceamento por simulação: só ações do motor, sem sorteio próprio.
// Folga exigida para sair da casa dos pais: a sobra do ano cobre o custo de morar sozinho mais 20%.
const FOLGA_MUDANCA = 1.2;
// Fração da sobra positiva do ano investida em Tesouro Selic.
const FRACAO_INVESTIDA = 0.2;
// Compra o carro popular à vista quando o saldo passa deste múltiplo do preço.
const MULTIPLO_CARRO = 2;

// Ação que falha (saldo, regra) é ignorada: o bot segue com o estado anterior.
function tryAction(s: GameState, a: Action): GameState {
  const r = applyAction(s, a);
  return r.ok ? r.state : s;
}

// Sobra do ano até agora: soma dos lançamentos do ano corrente (renda menos custos e compras).
const sobra = (s: GameState): Cents => s.currentYear.reduce((sum, l) => sum + l.amount, 0);

function resolveCards(s: GameState): GameState {
  let st = s;
  for (const c of s.events.cards) {
    if (c.resolved) continue;
    st = tryAction(st, c.kind === 'oportunidade' ? { type: 'DECLINE_OPPORTUNITY', id: c.id } : { type: 'DISMISS_CARD', id: c.id });
  }
  return st;
}

function career(s: GameState): GameState {
  let st = s;
  const c = st.career;
  if (c.graduated.includes('licenciatura')) {
    if (c.current !== 'professor' || c.job !== 'full') st = tryAction(st, { type: 'TAKE_JOB', career: 'professor' });
    return st;
  }
  if (c.study || c.pendingStudy) return st;
  if (!c.pendingVestibular && st.cash >= price(CURSINHO_CUSTO, st)) {
    st = tryAction(st, { type: 'TAKE_VESTIBULAR', course: 'licenciatura', cursinho: true, partTime: true });
  }
  if (st.career.job === 'none') st = tryAction(st, { type: 'TAKE_JOB', career: 'sem_formacao' });
  return st;
}

function lifestyle(s: GameState): GameState {
  let st = s;
  if (st.cash >= price(LAZER.restaurantes.custo, st)) st = tryAction(st, { type: 'DO_LEISURE', id: 'restaurantes' });
  if (st.housing.kind === 'pais' && sobra(st) >= FOLGA_MUDANCA * moveOutMonthlyCost(st, 'economica') * 12) {
    st = tryAction(st, { type: 'SET_HOUSING', housing: { kind: 'aluguel', tier: 'economica' } });
  }
  // Sem renda de trabalho, com vestibular para tempo integral marcado ou com o ano no vermelho, corta academia
  // e plano de saúde: os dois são cobrados na abertura do próximo ano, que pode não ter salário.
  if (st.career.job === 'none' || st.career.pendingVestibular !== null || sobra(st) < 0) {
    if (st.subscriptions.academia) st = tryAction(st, { type: 'TOGGLE_SUBSCRIPTION', id: 'academia' });
    if (st.insurance.saude) st = tryAction(st, { type: 'TOGGLE_INSURANCE', id: 'saude' });
    return st;
  }
  const academia = price(ASSINATURAS.academia.custoAnual, st);
  if (!st.subscriptions.academia && sobra(st) >= academia && st.cash >= academia) {
    st = tryAction(st, { type: 'TOGGLE_SUBSCRIPTION', id: 'academia' });
  }
  if (!st.insurance.saude && sobra(st) >= insuranceAnnualCost(st, 'saude')) {
    st = tryAction(st, { type: 'TOGGLE_INSURANCE', id: 'saude' });
  }
  return st;
}

function money(s: GameState): GameState {
  let st = s;
  const investir = Math.min(Math.round(FRACAO_INVESTIDA * sobra(st)), st.cash);
  if (investir > 0) st = tryAction(st, { type: 'BUY_ASSET', id: 'tesouro_selic', amount: investir });
  if (!st.car && st.cash > MULTIPLO_CARRO * price(CARRO_PRECO.popular, st)) st = tryAction(st, { type: 'BUY_CAR', tier: 'popular' });
  if (st.bank.revolving + st.bank.cardInvoice > 0 && st.cash > 0) st = tryAction(st, { type: 'PAY_CARD' });
  return st;
}

// Joga as decisões do ano aberto e fecha o ano.
export function playYear(s: GameState): GameState {
  if (s.gameOver) return s;
  const st = money(lifestyle(career(resolveCards(s))));
  return tryAction(st, { type: 'END_YEAR' });
}
