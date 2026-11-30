import { IR_INVESTIMENTO } from '../config/investments';
import type { Cents } from './money';

// Conta única de toda venda: ativo, imóvel alugado, casa e venda forçada.
// IR de 15% só sobre o lucro proporcional à parte vendida (depois da corretagem).
export function saleBreakdown(
  value: Cents, cost: Cents, amount: Cents, feeRate: number,
): { fee: Cents; costPart: Cents; ir: Cents; net: Cents } {
  const costPart = value > 0 ? Math.round((cost * amount) / value) : 0;
  const fee = Math.round(amount * feeRate);
  const ir = Math.round(Math.max(0, amount - fee - costPart) * IR_INVESTIMENTO);
  return { fee, costPart, ir, net: amount - fee - ir };
}
