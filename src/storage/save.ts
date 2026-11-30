import { CARTAO_LIMITE_FATOR, CHEQUE_ESPECIAL_JUROS_MES, CHEQUE_ESPECIAL_LIMITE_FRACAO } from '../config/bank';
import type { GameState } from '../engine/types';

export const SAVE_KEY = 'lifemoney.save.v1';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function hasBaseShape(v: Record<string, unknown>): boolean {
  return (
    ['age', 'cash', 'happiness', 'health', 'rngState'].every(k => typeof v[k] === 'number') &&
    ['player', 'career', 'housing', 'subscriptions'].every(k => isObj(v[k])) &&
    Array.isArray(v.log) && Array.isArray(v.currentYear) && Array.isArray(v.debts)
  );
}

export function migrate(data: unknown): GameState | null {
  if (!isObj(data) || !hasBaseShape(data)) return null;
  if (data.version === 2) return isObj(data.bank) ? (data as unknown as GameState) : null;
  if (data.version === 1) {
    const debts = (data.debts as Record<string, unknown>[]).map(d => ({ ...d, system: 'price' }));
    return {
      ...data, version: 2, debts,
      bank: {
        overdraftRate: CHEQUE_ESPECIAL_JUROS_MES, overdraftFraction: CHEQUE_ESPECIAL_LIMITE_FRACAO,
        cardFactor: CARTAO_LIMITE_FATOR, cardInvoice: 0, cardLines: [], revolving: 0, nextDebtId: 1,
      },
    } as unknown as GameState;
  }
  return null;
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
    return migrate(data);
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
