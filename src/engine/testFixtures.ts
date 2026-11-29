import { brl, type Cents } from './money';
import { startGame } from './year';
import type { GameState } from './types';

// Jogo com saldo e renda líquida do ano conhecidos (renda mensal = rendaAnual / 12).
export function comRenda(cash: Cents, rendaAnual: Cents = brl(60000)): GameState {
  return {
    ...startGame('Ana', '👩', 1),
    cash,
    currentYear: [{ label: 'Salário líquido (CLT)', amount: rendaAnual }],
  };
}
