import {
  CHEQUE_JUROS_MIN_MAX, FASE_CHANCE, IPCA_CHOQUE, IPCA_NORMAL, JURO_REAL,
} from '../config/economy';
import { formatPct } from './money';
import { rngFrom, type Rng } from './rng';
import type { EconomyYear, GameState, Phase } from './types';

const arredonda4 = (x: number): number => Math.round(x * 10000) / 10000;
const uniform = (rng: Rng, [min, max]: [number, number]): number => rng.uniform(min, max);

// Ordem dos sorteios: fase, IPCA, Selic.
export function drawEconomy(prev: EconomyYear, rng: Rng): EconomyYear {
  const u = rng.float();
  const phase: Phase = u < FASE_CHANCE.crise ? 'crise' : u < FASE_CHANCE.crise + FASE_CHANCE.euforia ? 'euforia' : 'normal';
  const ipca = rng.chance(IPCA_CHOQUE.chance) ? uniform(rng, IPCA_CHOQUE.faixa) : uniform(rng, IPCA_NORMAL);
  // A Selic acompanha o IPCA com um ano de atraso.
  const selic = prev.ipca + uniform(rng, JURO_REAL);
  return { year: prev.year + 1, phase, ipca: arredonda4(ipca), selic: arredonda4(selic) };
}

const SUFIXO: Record<Phase, string> = { normal: '.', crise: ', crise.', euforia: ', euforia.' };

// Usa só o fluxo de rng da economia; o rng principal não é tocado.
export function advanceEconomy(s: GameState): { state: GameState; note: string } {
  const rng = rngFrom(s.economy.rngState);
  const prev = s.economy.current;
  const next = drawEconomy(prev, rng);
  const [min, max] = CHEQUE_JUROS_MIN_MAX;
  const overdraftRate = Math.round(Math.min(max, Math.max(min, s.bank.overdraftRate + (next.selic - prev.selic) / 12)) * 1000) / 1000;
  return {
    state: {
      ...s,
      economy: { rngState: rng.state(), current: next, history: [...s.economy.history, prev] },
      bank: { ...s.bank, overdraftRate },
    },
    note: `Economia do próximo ano: IPCA ${formatPct(next.ipca)}, Selic ${formatPct(next.selic)}${SUFIXO[next.phase]}`,
  };
}
