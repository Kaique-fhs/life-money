import { defaultBank, defaultEnem, defaultEconomy, defaultEvents, defaultFamily, defaultInsurance, defaultMarket } from '../engine/state';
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

function v1ToV2(data: Record<string, unknown>): Record<string, unknown> {
  const debts = (data.debts as Record<string, unknown>[]).map(d => ({ ...d, system: 'price' }));
  return { ...data, version: 2, debts, bank: defaultBank() };
}

function v2ToV3(data: Record<string, unknown>): Record<string, unknown> {
  const housing = data.housing as Record<string, unknown>;
  return {
    ...data, version: 3,
    housing: housing.kind === 'propria' ? { ...housing, cost: housing.value } : housing,
    economy: defaultEconomy(((data.rngState as number) ^ 0x9e3779b9) >>> 0),
    market: defaultMarket(),
    investments: {}, rentals: [], retired: false, inss: { years: 0, sumRealGross: 0 }, netWorthHistory: [],
  };
}

function v3ToV4(data: Record<string, unknown>): Record<string, unknown> {
  return { ...data, version: 4, family: defaultFamily() };
}

function v4ToV5(data: Record<string, unknown>): Record<string, unknown> {
  return { ...data, version: 5, insurance: defaultInsurance(), events: defaultEvents(((data.rngState as number) ^ 0x85ebca6b) >>> 0) };
}

function v5ToV6(data: Record<string, unknown>): Record<string, unknown> {
  const { pendingVestibular, ...career } = isObj(data.career) ? data.career : ({} as Record<string, unknown>);
  const enem = isObj(pendingVestibular) ? { ...defaultEnem(), inscrito: { cursinho: pendingVestibular.cursinho === true } } : defaultEnem();
  return { ...data, version: 6, career: { ...career, enem } };
}

export function migrate(data: unknown): GameState | null {
  if (!isObj(data) || !hasBaseShape(data)) return null;
  if (data.version === 6) return isObj(data.economy) && isObj(data.market) && isObj(data.bank) && isObj(data.family) && isObj(data.insurance) && isObj(data.events) && isObj(data.career) && isObj(data.career.enem) ? (data as unknown as GameState) : null;
  if (data.version === 5) return isObj(data.economy) && isObj(data.market) && isObj(data.bank) && isObj(data.family) && isObj(data.insurance) && isObj(data.events) ? (v5ToV6(data) as unknown as GameState) : null;
  if (data.version === 4) return isObj(data.economy) && isObj(data.market) && isObj(data.bank) && isObj(data.family) ? (v5ToV6(v4ToV5(data)) as unknown as GameState) : null;
  if (data.version === 3) return isObj(data.economy) && isObj(data.market) && isObj(data.bank) ? (v5ToV6(v4ToV5(v3ToV4(data))) as unknown as GameState) : null;
  if (data.version === 2) return isObj(data.bank) ? (v5ToV6(v4ToV5(v3ToV4(v2ToV3(data)))) as unknown as GameState) : null;
  if (data.version === 1) return v5ToV6(v4ToV5(v3ToV4(v2ToV3(v1ToV2(data))))) as unknown as GameState;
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
