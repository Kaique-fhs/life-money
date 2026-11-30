import { CARTAO_LIMITE_FATOR, CHEQUE_ESPECIAL_JUROS_MES, CHEQUE_ESPECIAL_LIMITE_FRACAO } from '../config/bank';
import type { Cents } from './money';
import { rngFrom } from './rng';
import { IPCA_INICIAL, SELIC_INICIAL } from '../config/economy';
import { FILHO_FAIXAS } from '../config/family';
import { IDADE_INICIAL } from '../config/wellbeing';
import type { InsuranceId } from '../config/insurance';
import { ASSET_IDS, SAVE_VERSION, type AssetId, type BankState, type Child, type EconomyState, type EnemState, type EventsState, type FamilyState, type GameState } from './types';

export const defaultBank = (): BankState => ({
  overdraftRate: CHEQUE_ESPECIAL_JUROS_MES, overdraftFraction: CHEQUE_ESPECIAL_LIMITE_FRACAO,
  cardFactor: CARTAO_LIMITE_FATOR, cardInvoice: 0, cardLines: [], revolving: 0, nextDebtId: 1,
});

export const defaultEconomy = (rngState: number): EconomyState => ({
  rngState, current: { year: 1, ipca: IPCA_INICIAL, selic: SELIC_INICIAL, phase: 'normal' }, history: [],
});

export const defaultMarket = (): GameState['market'] => ({
  index: Object.fromEntries(ASSET_IDS.map((id) => [id, [100]])) as Partial<Record<AssetId, number[]>>,
  lastReturn: {},
});

export const defaultFamily = (): FamilyState => ({
  partner: null, offer: null, children: [], tryingChild: false, alimony: false, marriedThisYear: false, bornThisYear: 0, divorcedThisYear: false,
});

export const defaultEnem = (): EnemState => ({ inscrito: null, preparo: 0, ultimaNota: null, melhorNota: null, sisuNoAno: false });

export const defaultInsurance = (): Record<InsuranceId, boolean> => ({ saude: false, auto: false, residencial: false, vida: false });

export const defaultEvents = (rngState: number): EventsState => ({
  rngState, cards: [], pendingHealth: [], pendingHappiness: [], rentFactor: 1, collectibles: [],
});

// Filhos que moram com o jogador (fica aqui para family.ts e wellbeing.ts usarem sem ciclo de import).
export const childrenAtHome = (s: GameState): Child[] => s.family.children.filter((c) => !c.withEx && c.age < FILHO_FAIXAS.saiDeCasaAos);

export function newGame(name: string, avatar: string, seed: number): GameState {
  return {
    version: SAVE_VERSION,
    rngState: rngFrom(seed).state(),
    player: { name, avatar },
    age: IDADE_INICIAL,
    year: 1,
    cash: 0,
    happiness: 100,
    health: 90,
    priceIndex: 1,
    demand: 1,
    burnoutStreak: 0,
    burnoutPenalty: false,
    career: {
      current: null,
      job: 'none',
      experience: 0,
      bootcamp: false,
      residencyYearsLeft: 0,
      graduated: [],
      study: null,
      pendingStudy: null,
      pendingVestibular: null,
      qualificationBonus: 0,
      qualificationsInProgress: [],
      influencer: { equipment: 0, viralMultiplier: 1 },
      enem: defaultEnem(),
    },
    housing: { kind: 'pais' },
    car: null,
    subscriptions: { academia: false, streaming: false, delivery: false, clube: false },
    leisureThisYear: [],
    streaks: {},
    debts: [],
    bank: defaultBank(),
    economy: defaultEconomy((rngFrom(seed).state() ^ 0x9e3779b9) >>> 0),
    investments: {},
    rentals: [],
    market: defaultMarket(),
    retired: false,
    inss: { years: 0, sumRealGross: 0 },
    netWorthHistory: [],
    family: defaultFamily(),
    insurance: defaultInsurance(),
    events: defaultEvents((rngFrom(seed).state() ^ 0x85ebca6b) >>> 0),
    currentYear: [],
    log: [{ age: IDADE_INICIAL, text: `Você tem ${IDADE_INICIAL} anos e está no 3º ano do ensino médio.` }],
    lastReport: null,
    peakNetWorth: 0,
    fiAge: null,
    gameOver: null,
  };
}

export function price(base: Cents, s: GameState): Cents {
  return Math.round(base * s.priceIndex);
}

// Soma dos ativos financeiros e dos imóveis alugados (invest.ts reusa; aqui para não criar ciclo).
export function investedWealth(s: GameState): Cents {
  const ativos = Object.values(s.investments).reduce((sum, h) => sum + (h?.value ?? 0), 0);
  return ativos + s.rentals.reduce((sum, r) => sum + r.value, 0);
}

export function netWorth(s: GameState): Cents {
  const house = s.housing.kind === 'propria' ? s.housing.value : 0;
  const car = s.car ? s.car.value : 0;
  const debts = s.debts.reduce((sum, d) => sum + d.principal, 0);
  // Colecionáveis valem o preço pago até a venda.
  const colecionaveis = s.events.collectibles.reduce((sum, c) => sum + c.price, 0);
  return s.cash + house + car + colecionaveis + investedWealth(s) - debts - s.bank.cardInvoice - s.bank.revolving;
}
