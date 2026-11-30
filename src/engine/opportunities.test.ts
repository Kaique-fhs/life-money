import { describe, expect, it } from 'vitest';
import { OPORTUNIDADES } from '../config/opportunities';
import { applyAction } from './actions';
import { brl } from './money';
import { acceptOpportunity, declineOpportunity } from './opportunities';
import { openYearEvents } from './events';
import { fixedRng, type Rng } from './rng';
import { netWorth } from './state';
import { comRenda } from './testFixtures';
import type { EventCard, GameState, OpportunityId } from './types';
import { endYear } from './year';

const card = (opportunity: OpportunityId, year = 1, n = 1): EventCard => ({
  id: `${year}-${n}`, kind: 'oportunidade', title: opportunity, text: '', opportunity, resolved: false,
});
const comCartao = (s: GameState, opportunity: OpportunityId): GameState => ({ ...s, events: { ...s.events, cards: [card(opportunity, s.year)] } });
const aceita = (s: GameState, rng: Rng = fixedRng([0.5])): GameState => {
  const r = acceptOpportunity(s, s.events.cards[0].id, rng);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const emprego = (s: GameState): GameState => ({ ...s, career: { ...s.career, current: 'professor', job: 'full' } });
const programador = (s: GameState): GameState => ({ ...s, career: { ...s.career, current: 'programador', job: 'none' } });
const ano2 = (s: GameState, seed: number): GameState => ({ ...s, year: 2, age: 19, events: { ...s.events, rngState: seed } });
const indisponivel = { ok: false, error: 'Esta oportunidade não está mais disponível.' };

describe('sorteio das oportunidades', () => {
  it('sorteia de 1 a 3 oportunidades distintas e respeita a condição', () => {
    const contagens = new Set<number>();
    let viuHackathon = false;
    for (let seed = 1; seed <= 60; seed += 1) {
      const base = ano2(comRenda(0), seed);
      const ops = openYearEvents(base).events.cards.filter((c) => c.kind === 'oportunidade');
      const ids = ops.map((c) => c.opportunity);
      expect(ops.length).toBeGreaterThanOrEqual(1);
      expect(ops.length).toBeLessThanOrEqual(3);
      expect(new Set(ids).size).toBe(ids.length);
      // Sem emprego e sem computação: nem hackathon nem freela.
      expect(ids).not.toContain('hackathon');
      expect(ids).not.toContain('freela');
      contagens.add(ops.length);

      if (openYearEvents(programador(base)).events.cards.some((c) => c.opportunity === 'hackathon')) viuHackathon = true;
      expect(openYearEvents(emprego(base)).events.cards.map((c) => c.opportunity)).not.toContain('hackathon');
    }
    expect(contagens.size).toBeGreaterThan(1);
    expect(viuHackathon).toBe(true);
  });

  it('todo id de cartão é ano-número e continua a numeração', () => {
    const cards = openYearEvents(ano2(comRenda(0), 7)).events.cards;
    cards.forEach((c, i) => expect(c.id).toBe(`2-${i + 1}`));
  });

  it('estudante de computação também é elegível ao hackathon', () => {
    let visto = false;
    for (let seed = 1; seed <= 60; seed += 1) {
      const b = ano2(comRenda(0), seed);
      const s: GameState = { ...b, career: { ...b.career, study: { courseId: 'computacao', mode: 'publica', fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 } } };
      if (openYearEvents(s).events.cards.some((c) => c.opportunity === 'hackathon')) visto = true;
    }
    expect(visto).toBe(true);
  });
});

describe('aceitar oportunidades', () => {
  const taxa = OPORTUNIDADES.hackathon.custo!;
  it('hackathon com fixedRng que acerta o 1º lugar paga R$ 20.000 menos a taxa', () => {
    const r = aceita(comCartao(comRenda(brl(1000)), 'hackathon'), fixedRng([0.01]));
    expect(r.cash).toBe(brl(1000) - taxa + brl(20000));
    expect(r.events.cards[0].resolved).toBe(true);
  });

  it('hackathon: sem prêmio, 2º e 3º lugar nas faixas acumuladas', () => {
    const base = comCartao(comRenda(brl(1000)), 'hackathon');
    expect(aceita(base, fixedRng([0.5])).cash).toBe(brl(1000) - taxa);
    expect(aceita(base, fixedRng([0.07])).cash).toBe(brl(1000) - taxa + brl(10000));
    expect(aceita(base, fixedRng([0.15])).cash).toBe(brl(1000) - taxa + brl(5000));
  });

  it('freela dá o ganho e tira 2 de felicidade no fechamento', () => {
    const r = aceita(comCartao(emprego(comRenda(brl(1000))), 'freela'), fixedRng([0]));
    expect(r.cash).toBe(brl(1000) + brl(2000));
    expect(r.events.pendingHappiness).toEqual([{ label: 'Trabalho freelancer: cansaço', delta: -2 }]);
    const fim = endYear(r);
    expect(fim.lastReport!.happiness).toContainEqual({ label: 'Trabalho freelancer: cansaço', delta: -2 });
    expect(fim.events.pendingHappiness).toEqual([]);
  });

  it('colecionador vira item, aparece no patrimônio e vende sozinho depois de 3 anos', () => {
    const s = comCartao(comRenda(brl(100000)), 'colecionador');
    const antes = netWorth(s);
    const r = aceita(s);
    expect(r.cash).toBe(brl(100000) - brl(3000));
    expect(r.events.collectibles).toEqual([{ id: 'col-1-1', price: brl(3000), yearsLeft: 3 }]);
    expect(netWorth(r)).toBe(antes);

    const a1 = endYear(r);
    expect(a1.events.collectibles[0].yearsLeft).toBe(2);
    const a2 = endYear(a1);
    expect(a2.events.collectibles[0].yearsLeft).toBe(1);
    const a3 = endYear(a2);
    expect(a3.events.collectibles).toEqual([]);
    const venda = a3.lastReport!.money.find((l) => l.label === 'Venda: item de colecionador');
    expect(venda).toBeDefined();
    expect(venda!.amount).toBeGreaterThanOrEqual(Math.round(brl(3000) * 0.5));
    expect(venda!.amount).toBeLessThanOrEqual(brl(3000) * 3);
  });

  it('viagem em promoção conta como lazer e custa metade', () => {
    const s = comCartao(comRenda(brl(10000)), 'viagem_promocao');
    const r = aceita(s);
    expect(r.cash).toBe(brl(10000) - brl(3000));
    expect(r.leisureThisYear).toContain('viagem_nacional');
    // Já fez a viagem normal: recusa antes de cobrar.
    expect(acceptOpportunity({ ...s, leisureThisYear: ['viagem_nacional'] }, s.events.cards[0].id))
      .toEqual({ ok: false, error: 'Você já fez essa viagem este ano.' });
  });

  it('aceitar duas vezes ou depois de expirar é recusado sem cobrar', () => {
    const s = comCartao(comRenda(brl(1000)), 'hackathon');
    const r = aceita(s, fixedRng([0.5]));
    expect(acceptOpportunity(r, r.events.cards[0].id, fixedRng([0.5]))).toEqual(indisponivel);
    expect(acceptOpportunity({ ...s, year: 2 }, s.events.cards[0].id, fixedRng([0.5]))).toEqual(indisponivel);
    expect(acceptOpportunity(s, 'inexistente')).toEqual(indisponivel);
  });

  it('sem dinheiro na conta a taxa é recusada', () => {
    const s = comCartao(comRenda(0, 0), 'hackathon');
    expect(acceptOpportunity(s, s.events.cards[0].id, fixedRng([0.01])).ok).toBe(false);
  });

  it('recusar só marca o cartão como resolvido', () => {
    const s = comCartao(comRenda(brl(1000)), 'hackathon');
    const r = declineOpportunity(s, s.events.cards[0].id);
    expect(r.ok && r.state.cash).toBe(s.cash);
    expect(r.ok && r.state.events.cards[0].resolved).toBe(true);
    expect(declineOpportunity(s, 'x').ok).toBe(false);
  });

  it('as ações ACCEPT_OPPORTUNITY e DECLINE_OPPORTUNITY passam por applyAction', () => {
    const s = comCartao(comRenda(brl(10000)), 'viagem_promocao');
    const a = applyAction(s, { type: 'ACCEPT_OPPORTUNITY', id: s.events.cards[0].id });
    expect(a.ok && a.state.cash).toBe(brl(10000) - brl(3000));
    const d = applyAction(s, { type: 'DECLINE_OPPORTUNITY', id: s.events.cards[0].id });
    expect(d.ok && d.state.events.cards[0].resolved).toBe(true);
  });
});
