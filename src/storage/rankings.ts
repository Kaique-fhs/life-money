import type { Cents } from '../engine/money';
import { netWorth } from '../engine/state';
import type { CareerId, GameOverReason, GameState } from '../engine/types';

export const RANKINGS_KEY = 'lifemoney.rankings.v1';
const MAX_ENTRIES = 200;
const TOP = 10;
const HISTORY = 20;
const START_AGE = 18;

export interface RankingEntry {
  id: string; name: string; avatar: string; career: CareerId;
  yearsLived: number; finalAge: number; peakNetWorth: Cents;
  fiAge: number | null; reason: GameOverReason; date: string;
}

export function entryFromGame(s: GameState, date: Date): RankingEntry {
  const finalAge = s.gameOver?.age ?? s.age;
  return {
    // id estável da partida: a mesma partida nunca entra duas vezes no ranking.
    id: `${s.player.name}|${finalAge}|${s.rngState}`,
    name: s.player.name,
    avatar: s.player.avatar,
    career: s.career.current ?? 'sem_formacao',
    yearsLived: finalAge - START_AGE,
    finalAge,
    peakNetWorth: Math.max(s.peakNetWorth, netWorth(s)),
    fiAge: s.fiAge,
    reason: s.gameOver?.reason ?? 'morte',
    date: date.toISOString(),
  };
}

function isEntry(v: unknown): v is RankingEntry {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    ['id', 'name', 'avatar', 'career', 'reason', 'date'].every(k => typeof o[k] === 'string') &&
    ['yearsLived', 'finalAge', 'peakNetWorth'].every(k => typeof o[k] === 'number') &&
    (o.fiAge === null || typeof o.fiAge === 'number')
  );
}

export function loadEntries(): RankingEntry[] {
  try {
    const raw = localStorage.getItem(RANKINGS_KEY);
    if (raw === null) return [];
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isEntry) : [];
  } catch {
    return [];
  }
}

export function addEntry(e: RankingEntry): void {
  try {
    const atuais = loadEntries();
    if (atuais.some(x => x.id === e.id)) return;
    const all = [...atuais, e].slice(-MAX_ENTRIES);
    localStorage.setItem(RANKINGS_KEY, JSON.stringify(all));
  } catch {
    // quota cheia ou armazenamento indisponível: ignora
  }
}

export function rankByCareer(es: RankingEntry[], career: CareerId): RankingEntry[] {
  return es.filter(x => x.career === career)
    .sort((a, b) => b.yearsLived - a.yearsLived || b.peakNetWorth - a.peakNetWorth)
    .slice(0, TOP);
}

export function rankByPeak(es: RankingEntry[]): RankingEntry[] {
  return [...es].sort((a, b) => b.peakNetWorth - a.peakNetWorth).slice(0, TOP);
}

export function rankByFi(es: RankingEntry[]): RankingEntry[] {
  return es.filter(x => x.fiAge !== null).sort((a, b) => a.fiAge! - b.fiAge!).slice(0, TOP);
}

export function history(es: RankingEntry[]): RankingEntry[] {
  return [...es].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, HISTORY);
}

export function clearRankings(): void {
  try {
    localStorage.removeItem(RANKINGS_KEY);
  } catch {
    // ignora
  }
}
