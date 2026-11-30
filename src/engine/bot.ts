import { CURSINHO_CUSTO, ENEM_PREPARO_MAX } from '../config/careers';
import { CARRO_PRECO, ASSINATURAS, LAZER } from '../config/lifestyle';
import { applyAction, type Action } from './actions';
import { insuranceAnnualCost } from './insurance';
import { moveOutMonthlyCost, subscriptionCostLines } from './lifestyle';
import type { Cents } from './money';
import { price } from './state';
import type { GameState } from './types';

// Jogador razoável para o balanceamento por simulação: só ações do motor, sem sorteio próprio.
// Folga exigida para sair da casa dos pais: a sobra do ano cobre o custo de morar sozinho mais 20%.
const FOLGA_MUDANCA = 1.2;
// Fração da sobra positiva do ano investida em Tesouro Selic.
const FRACAO_INVESTIDA = 0.2;
// Reserva que o bot mantém na conta ao dar entrada na casa ou comprar o carro (valor de hoje).
const RESERVA: Cents = 1500000;
// Prazo do financiamento da casa econômica.
const PRAZO_CASA = 30;

// Estratégia de estudo: meio período (padrão da UI) ou tempo integral (variante do balanceamento).
export interface Estrategia { meioPeriodo: boolean }
const PADRAO: Estrategia = { meioPeriodo: true };

// Ação que falha (saldo, regra) é ignorada: o bot segue com o estado anterior.
function tryAction(s: GameState, a: Action): GameState {
  const r = applyAction(s, a);
  return r.ok ? r.state : s;
}

// Sobra do ano até agora: lançamentos do ano corrente (renda menos custos e compras)
// menos as assinaturas provisionadas, cobradas no fechamento (ADR-003).
const sobra = (s: GameState): Cents =>
  [...s.currentYear, ...subscriptionCostLines(s)].reduce((sum, l) => sum + l.amount, 0);

function resolveCards(s: GameState): GameState {
  let st = s;
  for (const c of s.events.cards) {
    if (c.resolved) continue;
    st = tryAction(st, c.kind === 'oportunidade' ? { type: 'DECLINE_OPPORTUNITY', id: c.id } : { type: 'DISMISS_CARD', id: c.id });
  }
  return st;
}

function career(s: GameState, e: Estrategia): GameState {
  let st = s;
  const c = st.career;
  if (c.graduated.includes('licenciatura')) {
    if (c.current !== 'professor' || c.job !== 'full') st = tryAction(st, { type: 'TAKE_JOB', career: 'professor' });
    return st;
  }
  if (c.study || c.pendingStudy) return st;
  // Primeiro o SiSU com a nota que já tem; depois o ENEM do ano, com cursinho enquanto o preparo for menor que 3 e houver dinheiro.
  if (c.enem.ultimaNota !== null && !c.enem.sisuNoAno) {
    st = tryAction(st, { type: 'APPLY_SISU', primeira: 'licenciatura', segunda: null, partTime: e.meioPeriodo });
  }
  if (!st.career.study && !st.career.pendingStudy && !st.career.enem.inscrito) {
    const cursinho = st.career.enem.preparo < ENEM_PREPARO_MAX && st.cash >= price(CURSINHO_CUSTO, st);
    st = tryAction(st, { type: 'TAKE_ENEM', cursinho });
  }
  if (st.career.job === 'none') st = tryAction(st, { type: 'TAKE_JOB', career: 'sem_formacao' });
  return st;
}

// Alterna o lazer: um extra que fica um ano de fora volta sem o retorno decrescente.
function leisure(s: GameState): GameState {
  const fezRestaurante = (s.streaks['leisure:restaurantes'] ?? 0) > 0;
  if (fezRestaurante && s.career.job === 'full' && s.cash >= price(LAZER.viagem_nacional.custo + RESERVA, s)) {
    return tryAction(s, { type: 'DO_LEISURE', id: 'viagem_nacional' });
  }
  if (s.cash >= price(LAZER.restaurantes.custo, s)) return tryAction(s, { type: 'DO_LEISURE', id: 'restaurantes' });
  return s;
}

// Com emprego em tempo integral, financia a casa econômica com o saldo acima da reserva como entrada.
function house(s: GameState): GameState {
  if (s.housing.kind === 'propria' || s.career.job !== 'full') return s;
  const entrada = s.cash - price(RESERVA, s);
  if (entrada <= 0) return s;
  return tryAction(s, { type: 'FINANCE_HOUSE', tier: 'economica', downPayment: entrada, years: PRAZO_CASA });
}

function lifestyle(s: GameState): GameState {
  let st = house(leisure(s));
  if (st.housing.kind === 'pais' && sobra(st) >= FOLGA_MUDANCA * moveOutMonthlyCost(st, 'economica') * 12) {
    st = tryAction(st, { type: 'SET_HOUSING', housing: { kind: 'aluguel', tier: 'economica' } });
  }
  // Sem renda de trabalho ou com o ano no vermelho, corta as assinaturas e o plano
  // de saúde: as assinaturas saem no fechamento e o plano na abertura do próximo ano, que pode não ter salário.
  if (st.career.job === 'none' || sobra(st) < 0) {
    if (st.subscriptions.academia) st = tryAction(st, { type: 'TOGGLE_SUBSCRIPTION', id: 'academia' });
    if (st.subscriptions.streaming) st = tryAction(st, { type: 'TOGGLE_SUBSCRIPTION', id: 'streaming' });
    if (st.insurance.saude) st = tryAction(st, { type: 'TOGGLE_INSURANCE', id: 'saude' });
    return st;
  }
  for (const id of ['academia', 'streaming'] as const) {
    const custo = price(ASSINATURAS[id].custoAnual, st);
    if (!st.subscriptions[id] && sobra(st) >= custo && st.cash >= custo) st = tryAction(st, { type: 'TOGGLE_SUBSCRIPTION', id });
  }
  if (!st.insurance.saude && sobra(st) >= insuranceAnnualCost(st, 'saude')) {
    st = tryAction(st, { type: 'TOGGLE_INSURANCE', id: 'saude' });
  }
  return st;
}

function money(s: GameState): GameState {
  let st = s;
  if (!st.car && st.housing.kind === 'propria' && st.cash >= price(CARRO_PRECO.popular + RESERVA, st)) st = tryAction(st, { type: 'BUY_CAR', tier: 'popular' });
  const investir = Math.min(Math.round(FRACAO_INVESTIDA * sobra(st)), st.cash);
  if (investir > 0 && st.housing.kind === 'propria') st = tryAction(st, { type: 'BUY_ASSET', id: 'tesouro_selic', amount: investir });
  if (st.bank.revolving + st.bank.cardInvoice > 0 && st.cash > 0) st = tryAction(st, { type: 'PAY_CARD' });
  return st;
}

// Joga as decisões do ano aberto e fecha o ano.
export function playYear(s: GameState, e: Estrategia = PADRAO): GameState {
  if (s.gameOver) return s;
  const st = money(lifestyle(career(resolveCards(s), e)));
  return tryAction(st, { type: 'END_YEAR' });
}
