import type { Cents } from '../engine/money';

// Valores iniciais, em centavos. As faixas de INSS e IR são da tabela 2025, usadas como valor inicial
// (o salário mínimo em economy.ts já é o de 2026); atualizar junto com os testes de borda.
export const INSS_FAIXAS: { ate: Cents; aliq: number }[] = [
  { ate: 151800, aliq: 0.075 },
  { ate: 279388, aliq: 0.09 },
  { ate: 419083, aliq: 0.12 },
  { ate: 815741, aliq: 0.14 },
];

export const IR_FAIXAS: { ate: Cents; aliq: number; deducao: Cents }[] = [
  { ate: 242880, aliq: 0, deducao: 0 },
  { ate: 282665, aliq: 0.075, deducao: 18216 },
  { ate: 375105, aliq: 0.15, deducao: 39416 },
  { ate: 466468, aliq: 0.225, deducao: 67549 },
  { ate: Infinity, aliq: 0.275, deducao: 90873 },
];

export const IR_ISENCAO_ATE: Cents = 500000;
export const IR_REDUTOR = { ate: 735000 as Cents, constante: 97862 as Cents, fator: 0.133145 };

export const SIMPLES_ALIQUOTA = 0.1;
// Sobre o salário mínimo.
export const INSS_PJ_ALIQUOTA = 0.11;
