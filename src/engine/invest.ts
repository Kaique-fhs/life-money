import { ATIVOS } from '../config/investments';
import { pay, type Result } from './bank';
import type { Cents } from './money';
import { saleBreakdown } from './sale';
import { investedWealth } from './state';
import type { AssetId, GameState } from './types';

export { investedWealth };

const fail = (error: string): Result => ({ ok: false, error });
const valido = (n: number): boolean => Number.isInteger(n) && n > 0;

export function buyAsset(s: GameState, id: AssetId, amount: Cents): Result {
  if (!valido(amount)) return fail('Valor inválido.');
  const atual = s.investments[id];
  const holding = {
    value: (atual?.value ?? 0) + amount,
    cost: (atual?.cost ?? 0) + amount,
    pledged: atual?.pledged ?? false,
  };
  return pay(s, `Investimento: ${ATIVOS[id].nome}`, amount, 'conta', { investments: { ...s.investments, [id]: holding } });
}

export function sellAsset(s: GameState, id: AssetId, amount: Cents): Result {
  const h = s.investments[id];
  if (!h) return fail('Você não tem esse investimento.');
  if (h.pledged) return fail('Investimento em garantia: libere antes de vender.');
  if (!valido(amount) || amount > h.value) return fail('Valor inválido.');
  const { costPart, ir } = saleBreakdown(h.value, h.cost, amount, 0);
  const nome = ATIVOS[id].nome;
  const investments = { ...s.investments };
  if (amount === h.value) delete investments[id];
  else investments[id] = { ...h, value: h.value - amount, cost: h.cost - costPart };
  const lines = [{ label: `Venda: ${nome}`, amount }];
  if (ir > 0) lines.push({ label: `IR sobre lucro: ${nome}`, amount: -ir });
  return {
    ok: true,
    state: { ...s, investments, cash: s.cash + amount - ir, currentYear: [...s.currentYear, ...lines] },
  };
}
