import { CARTAO_LIMITE_FATOR, CHEQUE_ESPECIAL_JUROS_MES, CHEQUE_ESPECIAL_LIMITE_FRACAO } from '../config/bank';
import type { Cents } from './money';
import { rngFrom } from './rng';
import type { GameState } from './types';

export function newGame(name: string, avatar: string, seed: number): GameState {
  return {
    version: 2,
    rngState: rngFrom(seed).state(),
    player: { name, avatar },
    age: 18,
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
    },
    housing: { kind: 'pais' },
    car: null,
    subscriptions: { academia: false, streaming: false, delivery: false, clube: false },
    leisureThisYear: [],
    streaks: {},
    debts: [],
    bank: {
      overdraftRate: CHEQUE_ESPECIAL_JUROS_MES, overdraftFraction: CHEQUE_ESPECIAL_LIMITE_FRACAO,
      cardFactor: CARTAO_LIMITE_FATOR, cardInvoice: 0, cardLines: [], revolving: 0, nextDebtId: 1,
    },
    currentYear: [],
    log: [{ age: 18, text: 'Você fez 18 anos. A vida financeira começa agora.' }],
    lastReport: null,
    peakNetWorth: 0,
    fiAge: null,
    gameOver: null,
  };
}

export function price(base: Cents, s: GameState): Cents {
  return Math.round(base * s.priceIndex);
}

export function netWorth(s: GameState): Cents {
  const house = s.housing.kind === 'propria' ? s.housing.value : 0;
  const car = s.car ? s.car.value : 0;
  const debts = s.debts.reduce((sum, d) => sum + d.principal, 0);
  return s.cash + house + car - debts - s.bank.cardInvoice - s.bank.revolving;
}
