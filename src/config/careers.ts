import type { Cents } from '../engine/money';
import type { CareerId, CourseId, CursoSisu, QualificationId } from '../engine/types';
import { SALARIO_MINIMO } from './economy';

// Todos os valores abaixo são valores iniciais de balanceamento (centavos quando dinheiro).
export interface CareerConfig {
  base: Cents;              // salário-base mensal
  extra: Cents;             // extra fixo mensal (plantão)
  growth: number;           // crescimento linear por ano de experiência
  growthYears: number;      // anos que contam para o crescimento
  fastGrowth?: number;      // programador: taxa dos primeiros anos
  fastYears?: number;
  requires: CourseId[];     // qualquer um destes libera a carreira
  pj: boolean;
}

export const CARREIRAS: Record<CareerId, CareerConfig> = {
  sem_formacao: { base: SALARIO_MINIMO, extra: 0, growth: 0.01, growthYears: 30, requires: [], pj: false },
  professor: { base: 450000, extra: 0, growth: 0.02, growthYears: 30, requires: ['licenciatura'], pj: false },
  medico: { base: 1400000, extra: 300000, growth: 0.02, growthYears: 30, requires: ['medicina'], pj: false },
  programador: {
    base: 600000, extra: 0, growth: 0.02, growthYears: 30, fastGrowth: 0.12, fastYears: 8,
    requires: ['computacao', 'bootcamp'], pj: false,
  },
  influenciador: { base: 50000, extra: 0, growth: 0, growthYears: 0, requires: [], pj: true },
};

export const BOOTCAMP_FATOR_SALARIO = 0.6;
export const RESIDENCIA_ANOS = 3;
export const RESIDENCIA_BOLSA: Cents = 410000;

export interface CourseConfig {
  anos: number;
  anosMeioPeriodo: number | null;   // null = não permite
  mensalidade: Cents;               // particular, por mês
  carreira: CareerId;
}

export const CURSOS: Record<CourseId, CourseConfig> = {
  licenciatura: { anos: 4, anosMeioPeriodo: 6, mensalidade: 100000, carreira: 'professor' },
  computacao: { anos: 4, anosMeioPeriodo: 6, mensalidade: 150000, carreira: 'programador' },
  medicina: { anos: 6, anosMeioPeriodo: null, mensalidade: 1000000, carreira: 'medico' },
  bootcamp: { anos: 1, anosMeioPeriodo: null, mensalidade: 0, carreira: 'programador' },
};

export const BOOTCAMP_CUSTO: Cents = 1500000;   // à vista, sem FIES, sem ENEM
export const CURSINHO_CUSTO: Cents = 600000;
export const ENEM_MEDIA = 500;
export const ENEM_GANHO_PREPARO = 40;
export const ENEM_PREPARO_MAX = 3;
export const ENEM_DESVIO = 100;
export const SISU_CORTE: Record<CursoSisu, number> = { licenciatura: 500, computacao: 570, medicina: 665 };
export const SISU_VARIACAO = 25;
// Fração da renda de trabalho do ano devolvida ao entrar na graduação pelo SiSU (o emprego muda no meio do ano).
export const SISU_DEVOLUCAO_INTEGRAL = 0.5;   // curso em tempo integral
export const SISU_DEVOLUCAO_MEIO = 0.25;       // de emprego integral para meio período
export const FIES_NOTA_MINIMA = 450;
export const FIES_JUROS = 0.034;
export const FIES_ANOS = 10;
export const MEIO_PERIODO_FRACAO = 0.5;   // do salário mínimo
export const DEMANDA_MIN = 0.9;
export const DEMANDA_MAX = 1.1;

// Árvore de capacitação (ADR-005): cada nó uma vez, liberado por experiência na carreira atual,
// pelo nó anterior concluído e, na pós e no MBA, por diploma de graduação (bootcamp não conta).
export interface QualificacaoConfig {
  custo: Cents;
  anos: number;
  bonus: [number, number];
  experiencia: number;            // anos de experiência na carreira atual
  requer: QualificationId | null; // nó anterior, concluído
  diploma: boolean;
}
export const QUALIFICACOES: Record<QualificationId, QualificacaoConfig> = {
  curso_online: { custo: 200000, anos: 0, bonus: [0.03, 0.06], experiencia: 1, requer: null, diploma: false },
  pos: { custo: 2500000, anos: 2, bonus: [0.1, 0.15], experiencia: 3, requer: 'curso_online', diploma: true },
  mba: { custo: 6000000, anos: 1, bonus: [0.15, 0.25], experiencia: 5, requer: 'pos', diploma: true },
};
export const BOOTCAMP_REQUER: QualificationId = 'curso_online';

export const INFLUENCER = {
  equipamentoCusto: 500000,
  equipamentoMax: 5,
  chanceBase: 0.05,
  chancePorNivel: 0.02,
  chanceMax: 0.15,
  multiplicadorViral: 5,
  multiplicadorMax: 125,
  volatilidadeMin: 0.5,
  volatilidadeMax: 1.5,
};

export const PENALIDADE_ESGOTAMENTO = 0.7;
export const PENALIDADE_SAUDE_BAIXA = 0.7;   // saúde < 30
export const SAUDE_BAIXA_LIMITE = 30;

export const NOMES_CURSO: Record<CourseId, string> = {
  licenciatura: 'Licenciatura',
  computacao: 'Computação',
  medicina: 'Medicina',
  bootcamp: 'Bootcamp de programação',
};
export const NOMES_CARREIRA: Record<CareerId, string> = {
  sem_formacao: 'Sem formação',
  professor: 'Professor',
  medico: 'Médico',
  programador: 'Programador',
  influenciador: 'Influenciador',
};
