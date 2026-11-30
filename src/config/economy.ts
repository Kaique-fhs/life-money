import type { Cents } from '../engine/money';

// Todos os valores abaixo são valores iniciais de balanceamento (centavos quando dinheiro).
export const SALARIO_MINIMO: Cents = 162100;
export const IPCA_INICIAL = 0.045;
export const SELIC_INICIAL = 0.12;
export const IPCA_NORMAL: [number, number] = [0.03, 0.06];
export const IPCA_CHOQUE = { chance: 0.1, faixa: [0.08, 0.12] as [number, number] };
// Selic = IPCA do ano anterior + juro real sorteado.
export const JURO_REAL: [number, number] = [0.04, 0.07];
export const FASE_CHANCE = { crise: 0.08, euforia: 0.08 };
// Faixa dos juros do cheque especial ao mês.
export const CHEQUE_JUROS_MIN_MAX: [number, number] = [0.04, 0.12];
export const VENDA_FORCADA_DESCONTO_IMOVEL = 0.2;
// Inclui o 13º.
export const MESES_RENDA_CLT = 13;
