import type { GameState } from '../engine/types';

export const SAVE_KEY = 'lifemoney.save.v1';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function isGameState(v: unknown): v is GameState {
  if (!isObj(v) || v.version !== 1) return false;
  return (
    ['age', 'cash', 'happiness', 'health', 'rngState'].every(k => typeof v[k] === 'number') &&
    ['player', 'career', 'housing', 'subscriptions'].every(k => isObj(v[k])) &&
    Array.isArray(v.log) && Array.isArray(v.currentYear)
  );
}

export function saveGame(s: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // quota cheia ou armazenamento indisponível: ignora
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null) return null;
    const data: unknown = JSON.parse(raw);
    return isGameState(data) ? data : null;
  } catch {
    return null;
  }
}

export function clearGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignora
  }
}
