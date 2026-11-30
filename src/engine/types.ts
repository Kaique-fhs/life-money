import type { InsuranceId } from '../config/insurance';
import type { Cents } from './money';

export type CareerId = 'sem_formacao' | 'professor' | 'medico' | 'programador' | 'influenciador';
export type CourseId = 'licenciatura' | 'computacao' | 'medicina' | 'bootcamp';
export type CursoSisu = Exclude<CourseId, 'bootcamp'>;
export interface EnemState {
  inscrito: { cursinho: boolean } | null; preparo: number; ultimaNota: number | null; melhorNota: number | null; sisuNoAno: boolean;
}
export type QualificationId = 'curso_online' | 'pos' | 'mba';
export type Tier4 = 'economica' | 'padrao' | 'premium' | 'luxo';
export type CarTier = 'popular' | 'medio' | 'luxo';
export type LeisureId = 'restaurantes' | 'viagem_nacional' | 'viagem_internacional';
export type SubscriptionId = 'academia' | 'streaming' | 'delivery' | 'clube';
export type Housing = { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 } | { kind: 'propria'; tier: Tier4; value: Cents; cost: Cents };
export interface Study { courseId: CourseId; mode: 'publica' | 'particular'; fies: boolean; partTime: boolean; yearsDone: number; yearsTotal: number }
export type PayMethod = 'conta' | 'cartao';
export interface Debt {
  id: string; kind: 'fies' | 'pessoal' | 'imobiliario'; label: string; principal: Cents; annualRate: number;
  yearsLeft: number; annualPayment: Cents; carencia: boolean; system: 'price' | 'sac';  // annualPayment só vale em price; em sac é 0
}
export interface LedgerLine { label: string; amount: Cents }      // + entrada, − saída
export interface BankState {
  overdraftRate: number; overdraftFraction: number; cardFactor: number;
  cardInvoice: Cents; cardLines: LedgerLine[]; revolving: Cents; nextDebtId: number;
}
export type Phase = 'normal' | 'crise' | 'euforia';
export interface EconomyYear { year: number; ipca: number; selic: number; phase: Phase }
export interface EconomyState { rngState: number; current: EconomyYear; history: EconomyYear[] }
export const ASSET_IDS = [
  'tesouro_selic', 'tesouro_ipca', 'cdb', 'vitalis', 'nuvra', 'aurora', 'voltara', 'ipe', 'terrafertil',
  'fii_logos', 'fii_praca', 'fii_torre', 'bitnova', 'lumacoin', 'ouro',
] as const;
export type AssetId = typeof ASSET_IDS[number];
export interface Holding { value: Cents; cost: Cents; pledged: boolean }
export interface Rental { id: string; tier: Tier4; value: Cents; cost: Cents }
export type Regime = 'comunhao' | 'separacao';
export interface Partner {
  name: string; job: string; monthlyNet: Cents; stage: 'namoro' | 'casado'; yearsTogether: number; regime: Regime | null; netWorthAtMarriage: Cents;
}
export interface Child { name: string; age: number; school: 'publica' | 'particular'; college: 'publica' | 'particular'; withEx: boolean }
export interface FamilyState {
  partner: Partner | null; offer: { name: string; job: string; monthlyNet: Cents } | null; children: Child[];
  tryingChild: boolean; alimony: boolean; marriedThisYear: boolean; bornThisYear: number; divorcedThisYear: boolean;
}
export interface ScoreLine { label: string; delta: number }
// Foto de um momento do jogo para o antes/depois da virada do ano.
export interface Retrato { cash: Cents; netWorth: Cents; happiness: number; health: number }
// Resultado de um ativo no fechamento: valor antes e depois do retorno do ano (depois 0 = virou pó).
export interface ResultadoAtivo { id: AssetId; nome: string; antes: Cents; depois: Cents; retorno: number }
export type TomMarco = 'bom' | 'ruim' | 'neutro';
export type GrupoMarco = 'carreira' | 'familia' | 'vida';
export interface Marco { icone: string; texto: string; tom: TomMarco; grupo: GrupoMarco }
// Campos opcionais: relatórios de saves antigos não os têm (a tela cai no modo simples).
export interface YearReport {
  age: number; money: LedgerLine[]; happiness: ScoreLine[]; health: ScoreLine[]; events: string[];
  inicio?: Retrato; fim?: Retrato; investimentos?: ResultadoAtivo[]; marcos?: Marco[];
}
export type OpportunityId = 'hackathon' | 'colecionador' | 'freela' | 'viagem_promocao';
export interface EventCard { id: string; kind: 'imprevisto' | 'oportunidade' | 'aviso'; title: string; text: string; opportunity?: OpportunityId; resolved: boolean }
export interface Collectible { id: string; price: Cents; yearsLeft: number }
export interface EventsState {
  rngState: number; cards: EventCard[]; pendingHealth: ScoreLine[]; pendingHappiness: ScoreLine[]; rentFactor: number; collectibles: Collectible[];
}
export interface LogEntry { age: number; text: string }
export type GameOverReason = 'morte' | 'esgotamento' | 'falencia';
// Versão do formato do save; state.ts, types.ts e a tela de configurações usam esta mesma constante.
export const SAVE_VERSION = 6 as const;
export interface GameState {
  version: typeof SAVE_VERSION;
  rngState: number;
  player: { name: string; avatar: string };
  age: number;
  year: number;                // 1 no primeiro ano
  cash: Cents;
  happiness: number;           // 0..200
  health: number;              // 0..100
  priceIndex: number;          // 1 no início
  demand: number;              // fator de demanda do ano (0,9..1,1)
  burnoutStreak: number;
  burnoutPenalty: boolean;     // salário −30% neste ano
  career: {
    current: CareerId | null;  // carreira em que trabalha
    job: 'none' | 'full' | 'part';
    experience: number;        // anos na carreira atual
    bootcamp: boolean;         // programador formado por bootcamp
    residencyYearsLeft: number;
    graduated: CourseId[];
    study: Study | null;
    pendingStudy: Study | null;              // matrícula aprovada que começa no próximo ano
    qualificationBonus: number;              // soma dos bônus (0,05 = +5%)
    qualificationsInProgress: { id: QualificationId; yearsLeft: number; bonus: number }[];
    qualificacoesFeitas?: QualificationId[];  // compradas (cada uma só uma vez); opcional para save antigo
    influencer: { equipment: number; viralMultiplier: number };
    enem: EnemState;
  };
  housing: Housing;
  car: { tier: CarTier; value: Cents } | null;
  subscriptions: Record<SubscriptionId, boolean>;
  leisureThisYear: LeisureId[];
  streaks: Record<string, number>;   // anos seguidos de cada extra (chave: 'car:medio', 'house:premium', 'sub:academia', 'leisure:viagem_nacional')
  debts: Debt[];
  bank: BankState;
  economy: EconomyState;
  investments: Partial<Record<AssetId, Holding>>;
  rentals: Rental[];
  market: { index: Partial<Record<AssetId, number[]>>; lastReturn: Partial<Record<AssetId, number>> };
  retired: boolean;
  inss: { years: number; sumRealGross: Cents };
  netWorthHistory: { age: number; value: Cents }[];
  family: FamilyState;
  insurance: Record<InsuranceId, boolean>;
  events: EventsState;
  currentYear: LedgerLine[];         // lançamentos de dinheiro do ano corrente
  log: LogEntry[];
  lastReport: YearReport | null;
  // Carreira e família como estavam na abertura do ano (os marcos do relatório comparam contra isto; save antigo não tem).
  aberturaAno?: { career: GameState['career']; family: FamilyState };
  peakNetWorth: Cents;
  fiAge: number | null;              // sempre null no Plano 1 (Plano 3 preenche)
  gameOver: { reason: GameOverReason; age: number } | null;
}
