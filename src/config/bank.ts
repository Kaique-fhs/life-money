// Todos os valores abaixo são valor inicial de balanceamento.
// O Plano 3 troca por Selic variável.
export const SELIC_FIXA = 0.12;
export const CHEQUE_ESPECIAL_JUROS_MES = 0.08;
// Fração da renda líquida mensal.
export const CHEQUE_ESPECIAL_LIMITE_FRACAO = 0.5;
// Múltiplo da renda líquida mensal.
export const CARTAO_LIMITE_FATOR = 1;
export const ROTATIVO_JUROS_MES = 0.12;
export const EVENTO_LIMITE_CHEQUE = { chance: 0.15, passo: 0.1, max: 1.5 };
export const EVENTO_LIMITE_CARTAO = { chance: 0.2, passo: 0.25, max: 3 };
export const EVENTO_JUROS_CHEQUE = { chance: 0.15, min: 0.06, max: 0.1 };
export const EMPRESTIMO = { spread: 0.1, anosMin: 1, anosMax: 5, fracaoRendaMax: 0.5 };
export const FINANCIAMENTO = { spread: 0.03, entradaMin: 0.2, anosMax: 30, fracaoRendaMax: 0.3 };
