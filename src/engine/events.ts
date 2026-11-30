import {
  DEMISSAO_CRISE_FATOR, FRANQUIA_AUTO, IMPREVISTOS, MAX_IMPREVISTOS_ANO, PLANO_SAUDE_REDUZ, RESIDENCIAL_CONSERTO_COBRE,
  SEGURO_DESEMPREGO, type ImprevistoDef, type ImprevistoId,
} from '../config/events';
import { MESES_RENDA_CLT } from '../config/economy';
import { playerWorkIncome } from './bank';
import { formatBRL, type Cents } from './money';
import { drawOpportunities } from './opportunities';
import { rngFrom, type Rng } from './rng';
import { childrenAtHome, price } from './state';
import type { EventCard, GameState, LedgerLine, ScoreLine } from './types';

const DEF = new Map<ImprevistoId, ImprevistoDef>(IMPREVISTOS.map((d) => [d.id, d]));

const emCrise = (s: GameState): boolean => s.economy.current.phase === 'crise';

// Quantos sorteios o imprevisto faz neste estado (0 = condição não vale).
function tentativas(s: GameState, id: ImprevistoId): number {
  switch (id) {
    case 'batida': return s.car ? 1 : 0;
    case 'conserto': return s.housing.kind === 'propria' ? 1 : 0;
    case 'enchente': return s.housing.kind === 'pais' ? 0 : 1;
    case 'demissao': return s.career.job === 'full' && s.career.current !== null && s.career.current !== 'influenciador' && !s.retired ? 1 : 0;
    case 'aluguel': return s.housing.kind === 'aluguel' ? 1 : 0;
    case 'filho_doente': return childrenAtHome(s).length;
    default: return 1;
  }
}

// Consumo fixo de rng: um sorteio por item com condição válida, mesmo depois de atingir o máximo do ano.
export function drawImprevistos(s: GameState, rng: Rng): ImprevistoId[] {
  const out: ImprevistoId[] = [];
  for (const d of IMPREVISTOS) {
    const chance = d.id === 'demissao' && emCrise(s) ? d.chance * DEMISSAO_CRISE_FATOR : d.chance;
    for (let i = 0; i < tentativas(s, d.id); i += 1) {
      if (rng.chance(chance) && out.length < MAX_IMPREVISTOS_ANO) out.push(d.id);
    }
  }
  return out;
}

const sinal = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;

const usaPlano = (id: ImprevistoId): boolean => id === 'doenca' || id === 'acidente' || id === 'filho_doente';

export function applyImprevisto(s: GameState, id: ImprevistoId, rng: Rng): { state: GameState; card: EventCard; lines: LedgerLine[] } {
  const d = DEF.get(id)!;
  const lines: LedgerLine[] = [];
  const cobriu: string[] = [];
  const pendingHealth: ScoreLine[] = [];
  const pendingHappiness: ScoreLine[] = [];
  let rentFactor = s.events.rentFactor;
  let detalhe = '';

  let custo: Cents = d.custo ? price(Math.round(rng.uniform(d.custo[0], d.custo[1])), s) : 0;
  let saude = d.saude ? Math.round(rng.uniform(d.saude[0], d.saude[1])) : 0;

  if (usaPlano(id) && s.insurance.saude) {
    custo = Math.round(custo * PLANO_SAUDE_REDUZ);
    saude = Math.round(saude * PLANO_SAUDE_REDUZ);
    cobriu.push('O plano de saúde pagou metade.');
  }
  if (id === 'acidente' && s.insurance.vida) {
    custo -= Math.round(custo / 2);
    cobriu.push('O seguro de vida cobriu metade do que sobrou (invalidez).');
  }
  if (id === 'batida' && s.insurance.auto) {
    custo = Math.round(custo * FRANQUIA_AUTO);
    cobriu.push('O seguro auto pagou tudo, menos a franquia.');
  }
  if (id === 'conserto' && s.insurance.residencial) {
    custo = Math.round(custo * (1 - RESIDENCIAL_CONSERTO_COBRE));
    cobriu.push('O seguro residencial cobriu a maior parte.');
  }
  if (id === 'enchente' && s.insurance.residencial) {
    custo = 0;
    cobriu.push('O seguro residencial cobriu tudo.');
  }
  if (id === 'morte_familia' && s.insurance.vida) {
    custo = 0;
    cobriu.push('O seguro de vida cobriu os custos.');
  }

  if (id === 'demissao') {
    const meses = rng.int(d.meses![0], d.meses![1]);
    const renda = playerWorkIncome(s);
    const perdido = Math.round((renda * meses) / MESES_RENDA_CLT);
    if (perdido > 0) lines.push({ label: `Demissão: ${meses} meses sem salário`, amount: -perdido });
    const mensal = Math.min(Math.round((SEGURO_DESEMPREGO.fracao * renda) / MESES_RENDA_CLT), price(SEGURO_DESEMPREGO.teto, s));
    const parcelas = Math.min(SEGURO_DESEMPREGO.meses, meses);
    if (mensal * parcelas > 0) lines.push({ label: 'Seguro-desemprego', amount: mensal * parcelas });
    detalhe = `Você ficou ${meses} meses sem salário.`;
    if (mensal * parcelas > 0) cobriu.push(`O seguro-desemprego pagou ${parcelas} parcelas.`);
  } else if (id === 'aluguel') {
    const aumento = rng.uniform(d.aumento![0], d.aumento![1]);
    rentFactor *= 1 + aumento;
    detalhe = 'O aluguel novo vale a partir do próximo ano.';
  } else if (custo > 0) {
    lines.push({ label: d.nome, amount: -custo });
    detalhe = `Você pagou ${formatBRL(custo)}.`;
  } else {
    detalhe = 'Você não pagou nada.';
  }

  if (saude !== 0) pendingHealth.push({ label: d.nome, delta: saude });
  if (d.felicidade) pendingHappiness.push({ label: d.nome, delta: d.felicidade });

  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  const n = s.events.cards.length + 1;
  const fim = [saude !== 0 ? `saúde ${sinal(saude)}` : '', d.felicidade ? `felicidade ${sinal(d.felicidade)}` : ''].filter(Boolean);
  const textoFim = fim.length > 0 ? `${fim.join(' e ').replace(/^./, (c) => c.toUpperCase())} no fim do ano.` : '';
  const card: EventCard = {
    id: `${s.year}-${n}`, kind: 'imprevisto', title: d.nome, text: [detalhe, ...cobriu, textoFim].filter(Boolean).join(' '), resolved: false,
  };
  const diario = `Imprevisto: ${d.nome.toLowerCase()}${custo > 0 && id !== 'demissao' && id !== 'aluguel' ? `, custou ${formatBRL(custo)}` : ''}.`;
  const state: GameState = {
    ...s,
    cash: s.cash + total,
    currentYear: [...s.currentYear, ...lines],
    log: [...s.log, { age: s.age, text: diario }],
    events: {
      ...s.events,
      rentFactor,
      pendingHealth: [...s.events.pendingHealth, ...pendingHealth],
      pendingHappiness: [...s.events.pendingHappiness, ...pendingHappiness],
      cards: [...s.events.cards, card],
    },
  };
  return { state, card, lines };
}

// Chamado no fim da abertura do ano. O ano 1 não sorteia (o jogador começa aos 17 sem dinheiro nem limite).
export function openYearEvents(s: GameState): GameState {
  if (s.year <= 1) return s;
  const rng = rngFrom(s.events.rngState);
  let st: GameState = { ...s, events: { ...s.events, cards: [] } };

  const hist = s.economy.history;
  const anterior = hist.length > 0 ? hist[hist.length - 1].phase : null;
  if (emCrise(s) && anterior !== 'crise') {
    const card: EventCard = {
      id: `${s.year}-1`, kind: 'aviso', title: 'Crise econômica',
      text: 'A bolsa, os fundos e os imóveis caem e as demissões ficam mais prováveis.', resolved: false,
    };
    st = { ...st, log: [...st.log, { age: st.age, text: 'Aviso: crise econômica.' }], events: { ...st.events, cards: [card] } };
  }

  for (const id of drawImprevistos(st, rng)) st = applyImprevisto(st, id, rng).state;
  st = drawOpportunities(st, rng);
  return { ...st, events: { ...st.events, rngState: rng.state() } };
}
