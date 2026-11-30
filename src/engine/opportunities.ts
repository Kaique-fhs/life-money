import { LAZER } from '../config/lifestyle';
import {
  COLECIONADOR_ANOS, COLECIONADOR_MULT, FREELA_FELICIDADE, FREELA_GANHO, HACKATHON_PREMIOS, OPORTUNIDADES,
  OPORTUNIDADES_ANO, VIAGEM_PROMOCAO_FRACAO,
} from '../config/opportunities';
import { pay, type Result } from './bank';
import { formatBRL } from './money';
import { rngFrom, type Rng } from './rng';
import { price } from './state';
import type { Collectible, EventCard, GameState, LedgerLine, OpportunityId } from './types';

const fail = (error: string): Result => ({ ok: false, error });
const indisponivel = 'Esta oportunidade não está mais disponível.';

function elegivel(s: GameState, id: OpportunityId): boolean {
  switch (id) {
    case 'hackathon': return s.career.current === 'programador' || s.career.study?.courseId === 'computacao';
    case 'freela': return s.career.job !== 'none';
    default: return true;
  }
}

// Sorteia de 1 a 3 oportunidades distintas e acrescenta os cartões depois dos imprevistos.
export function drawOpportunities(s: GameState, rng: Rng): GameState {
  const pool = (Object.keys(OPORTUNIDADES) as OpportunityId[]).filter((id) => elegivel(s, id));
  const n = Math.min(rng.int(OPORTUNIDADES_ANO[0], OPORTUNIDADES_ANO[1]), pool.length);
  const cards: EventCard[] = [...s.events.cards];
  for (let i = 0; i < n; i += 1) {
    const id = pool.splice(rng.int(0, pool.length - 1), 1)[0];
    cards.push({
      id: `${s.year}-${cards.length + 1}`, kind: 'oportunidade', title: OPORTUNIDADES[id].nome,
      text: OPORTUNIDADES[id].texto, opportunity: id, resolved: false,
    });
  }
  return { ...s, events: { ...s.events, cards } };
}

const findCard = (s: GameState, cardId: string): EventCard | undefined =>
  s.events.cards.find((c) => c.id === cardId && c.kind === 'oportunidade' && !c.resolved && c.id.startsWith(`${s.year}-`));

export function acceptOpportunity(s: GameState, cardId: string, rng: Rng = rngFrom(s.events.rngState)): Result {
  const card = findCard(s, cardId);
  if (!card || !card.opportunity) return fail(indisponivel);
  const id = card.opportunity;
  const def = OPORTUNIDADES[id];
  let paid: Result = { ok: true, state: s };
  let texto = '';
  let happiness = s.events.pendingHappiness;
  let collectibles: Collectible[] = s.events.collectibles;
  let gain: LedgerLine | null = null;
  let leisure = s.leisureThisYear;

  switch (id) {
    case 'hackathon': {
      paid = pay(s, `Taxa: ${def.nome}`, price(def.custo ?? 0, s), 'conta');
      const u = rng.float();
      const faixa = HACKATHON_PREMIOS.find((f) => u < f.ate);
      if (faixa) {
        const premio = price(faixa.premio, s);
        gain = { label: `Prêmio: ${def.nome} (${faixa.nome})`, amount: premio };
        texto = `Você ficou em ${faixa.nome} e ganhou ${formatBRL(premio)}.`;
      } else texto = 'Você não ficou entre os premiados.';
      break;
    }
    case 'colecionador': {
      const custo = price(def.custo ?? 0, s);
      paid = pay(s, 'Compra: item de colecionador', custo, 'conta');
      collectibles = [...collectibles, { id: `col-${s.year}-${collectibles.length + 1}`, price: custo, yearsLeft: COLECIONADOR_ANOS }];
      texto = `Você comprou o item por ${formatBRL(custo)}. Ele será vendido sozinho depois de ${COLECIONADOR_ANOS} anos.`;
      break;
    }
    case 'freela': {
      const ganho = price(Math.round(rng.uniform(FREELA_GANHO[0], FREELA_GANHO[1])), s);
      gain = { label: 'Trabalho freelancer', amount: ganho };
      happiness = [...happiness, { label: 'Trabalho freelancer: cansaço', delta: FREELA_FELICIDADE }];
      texto = `Você ganhou ${formatBRL(ganho)} e ficou cansado.`;
      break;
    }
    case 'viagem_promocao': {
      if (s.leisureThisYear.includes('viagem_nacional')) return fail('Você já fez essa viagem este ano.');
      const custo = price(Math.round(LAZER.viagem_nacional.custo * VIAGEM_PROMOCAO_FRACAO), s);
      paid = pay(s, 'Lazer: Viagem nacional (promoção)', custo, 'conta');
      leisure = [...leisure, 'viagem_nacional'];
      texto = `Você viajou pagando ${formatBRL(custo)}.`;
      break;
    }
  }
  if (!paid.ok) return paid;
  let st = paid.state;
  if (gain) st = { ...st, cash: st.cash + gain.amount, currentYear: [...st.currentYear, gain] };
  return {
    ok: true,
    state: {
      ...st,
      leisureThisYear: leisure,
      log: [...st.log, { age: st.age, text: `${def.nome}: ${texto}` }],
      events: {
        ...st.events,
        rngState: rng.state(),
        pendingHappiness: happiness,
        collectibles,
        cards: st.events.cards.map((c) => (c.id === cardId ? { ...c, resolved: true } : c)),
      },
    },
  };
}

export function declineOpportunity(s: GameState, cardId: string): Result {
  if (!findCard(s, cardId)) return fail(indisponivel);
  return {
    ok: true,
    state: { ...s, events: { ...s.events, cards: s.events.cards.map((c) => (c.id === cardId ? { ...c, resolved: true } : c)) } },
  };
}

// Fechamento: cada item perde um ano e, no último, é vendido por um múltiplo do preço pago.
export function collectiblesClose(s: GameState): { state: GameState; lines: LedgerLine[]; notes: string[] } {
  if (s.events.collectibles.length === 0) return { state: s, lines: [], notes: [] };
  const rng = rngFrom(s.events.rngState);
  const lines: LedgerLine[] = [];
  const notes: string[] = [];
  const restantes: Collectible[] = [];
  for (const c of s.events.collectibles) {
    const yearsLeft = c.yearsLeft - 1;
    if (yearsLeft > 0) { restantes.push({ ...c, yearsLeft }); continue; }
    const venda = Math.round(c.price * rng.uniform(COLECIONADOR_MULT[0], COLECIONADOR_MULT[1]));
    lines.push({ label: 'Venda: item de colecionador', amount: venda });
    notes.push(`Você vendeu o item de colecionador por ${formatBRL(venda)}.`);
  }
  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  return {
    state: { ...s, cash: s.cash + total, events: { ...s.events, rngState: rng.state(), collectibles: restantes } },
    lines,
    notes,
  };
}
