import {
  PLANO_SAUDE_MENSAL, PLANO_SAUDE_POR_FILHO_MENSAL, SEGURO_AUTO_FRACAO, SEGURO_RESIDENCIAL_FRACAO, SEGURO_RESIDENCIAL_MIN_ANUAL,
  SEGURO_VIDA_MENSAL, SEGUROS, type InsuranceId,
} from '../config/insurance';
import type { Result } from './bank';
import type { Cents } from './money';
import { childrenAtHome, price } from './state';
import type { GameState, LedgerLine, PayMethod } from './types';

export const INSURANCE_IDS: InsuranceId[] = ['saude', 'auto', 'residencial', 'vida'];

export function insuranceAnnualCost(s: GameState, id: InsuranceId): Cents {
  switch (id) {
    case 'saude': return price((PLANO_SAUDE_MENSAL + PLANO_SAUDE_POR_FILHO_MENSAL * childrenAtHome(s).length) * 12, s);
    case 'auto': return s.car ? Math.round(s.car.value * SEGURO_AUTO_FRACAO) : 0;
    case 'residencial': {
      const casa = s.housing.kind === 'propria' ? s.housing.value : 0;
      return Math.max(price(SEGURO_RESIDENCIAL_MIN_ANUAL, s), Math.round(casa * SEGURO_RESIDENCIAL_FRACAO));
    }
    case 'vida': return price(SEGURO_VIDA_MENSAL * 12, s);
  }
}

// O seguro ainda se aplica? (auto exige carro; residencial exige casa própria ou aluguel)
const applies = (s: GameState, id: InsuranceId): boolean =>
  id === 'auto' ? s.car !== null : id === 'residencial' ? s.housing.kind !== 'pais' : true;

// Ligar só contrata: o seguro é cobrado e passa a proteger na próxima abertura do ano (linha `Seguro: <nome>`).
// Desligar vale para a renovação seguinte, sem reembolso. O parâmetro de pagamento sobrou da regra antiga e é ignorado.
export function toggleInsurance(s: GameState, id: InsuranceId, _method: PayMethod = 'conta'): Result {
  if (s.insurance[id]) return { ok: true, state: { ...s, insurance: { ...s.insurance, [id]: false } } };
  if (id === 'auto' && !s.car) return { ok: false, error: 'Você não tem carro.' };
  if (id === 'residencial' && s.housing.kind === 'pais') return { ok: false, error: 'Seguro residencial é para quem tem casa ou aluga.' };
  return { ok: true, state: { ...s, insurance: { ...s.insurance, [id]: true } } };
}

export function insuranceCostLines(s: GameState): LedgerLine[] {
  return INSURANCE_IDS
    .filter((id) => s.insurance[id] && applies(s, id))
    .map((id) => ({ label: `Seguro: ${SEGUROS[id].nome}`, amount: -insuranceAnnualCost(s, id) }))
    .filter((l) => l.amount !== 0);
}
