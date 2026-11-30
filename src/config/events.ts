import type { Cents } from '../engine/money';

// Todos os valores abaixo são valores iniciais de balanceamento (centavos quando dinheiro; custos passam por price).
export type ImprevistoId =
  | 'doenca' | 'acidente' | 'batida' | 'celular' | 'conserto' | 'enchente'
  | 'demissao' | 'aluguel' | 'filho_doente' | 'morte_familia' | 'multa';

export interface ImprevistoDef {
  id: ImprevistoId; nome: string; chance: number; condicao: string;
  custo?: [Cents, Cents]; saude?: [number, number]; felicidade?: number;
  meses?: [number, number]; aumento?: [number, number]; protecao: string;
}

// A ordem da lista é a ordem de sorteio.
export const IMPREVISTOS: ImprevistoDef[] = [
  { id: 'doenca', nome: 'Doença', chance: 0.08, condicao: 'sempre', custo: [500000, 3000000], saude: [-20, -10], protecao: 'Plano de saúde: metade do custo e da perda de saúde.' },
  { id: 'acidente', nome: 'Acidente', chance: 0.03, condicao: 'sempre', custo: [2000000, 8000000], saude: [-25, -25], protecao: 'Plano de saúde e seguro de vida (invalidez).' },
  { id: 'batida', nome: 'Batida de carro', chance: 0.05, condicao: 'tem carro', custo: [500000, 4000000], felicidade: -3, protecao: 'Seguro auto: só a franquia.' },
  { id: 'celular', nome: 'Celular quebrado', chance: 0.06, condicao: 'sempre', custo: [300000, 600000], felicidade: -2, protecao: 'Nenhuma.' },
  { id: 'conserto', nome: 'Conserto na casa', chance: 0.07, condicao: 'casa própria', custo: [300000, 2000000], protecao: 'Seguro residencial: cobre parte.' },
  { id: 'enchente', nome: 'Enchente', chance: 0.01, condicao: 'casa própria ou aluguel', custo: [3000000, 15000000], protecao: 'Seguro residencial: cobre tudo.' },
  { id: 'demissao', nome: 'Demissão', chance: 0.05, condicao: 'emprego em tempo integral (não influenciador, não aposentado)', meses: [3, 12], felicidade: -10, protecao: 'Seguro-desemprego.' },
  { id: 'aluguel', nome: 'Aumento do aluguel', chance: 0.10, condicao: 'inquilino', aumento: [0.1, 0.2], protecao: 'Nenhuma; mudar de casa zera o aumento.' },
  { id: 'filho_doente', nome: 'Filho doente', chance: 0.06, condicao: 'por filho em casa', custo: [200000, 1500000], felicidade: -3, protecao: 'Plano de saúde: metade do custo.' },
  { id: 'morte_familia', nome: 'Morte na família', chance: 0.02, condicao: 'sempre', custo: [500000, 1500000], felicidade: -15, protecao: 'Seguro de vida: cobre o custo.' },
  { id: 'multa', nome: 'Multa', chance: 0.02, condicao: 'sempre', custo: [200000, 3000000], protecao: 'Nenhuma.' },
];

export const MAX_IMPREVISTOS_ANO = 2;
export const DEMISSAO_CRISE_FATOR = 1.8;
export const FRANQUIA_AUTO = 0.1;
export const RESIDENCIAL_CONSERTO_COBRE = 0.7;
export const PLANO_SAUDE_REDUZ = 0.5;
export const SEGURO_DESEMPREGO = { meses: 5, fracao: 0.8, teto: 242400 };
