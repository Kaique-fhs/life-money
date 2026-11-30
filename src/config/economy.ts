import type { Cents } from '../engine/money';

// Todos os valores abaixo são valores iniciais de balanceamento (centavos quando dinheiro).
export const SALARIO_MINIMO: Cents = 162100;
// O Plano 3 troca por IPCA variável.
export const IPCA_FIXO = 0.045;
export const VENDA_FORCADA_DESCONTO_IMOVEL = 0.2;
// Inclui o 13º.
export const MESES_RENDA_CLT = 13;
