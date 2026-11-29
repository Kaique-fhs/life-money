import { SALARIO_MINIMO } from '../config/economy';
import {
  INSS_FAIXAS,
  INSS_PJ_ALIQUOTA,
  IR_FAIXAS,
  IR_ISENCAO_ATE,
  IR_REDUTOR,
  SIMPLES_ALIQUOTA,
} from '../config/taxes';
import { applyRate, type Cents } from './money';

// INSS progressivo por faixa, limitado ao teto; sem arredondar (float).
function inssBruto(bruto: Cents): number {
  let total = 0;
  let piso = 0;
  for (const { ate, aliq } of INSS_FAIXAS) {
    if (bruto <= piso) break;
    total += (Math.min(bruto, ate) - piso) * aliq;
    piso = ate;
  }
  return total;
}

function irBruto(bruto: Cents): number {
  if (bruto <= IR_ISENCAO_ATE) return 0;
  const base = bruto - inssBruto(bruto);
  const faixa = IR_FAIXAS.find((f) => base <= f.ate) ?? IR_FAIXAS[IR_FAIXAS.length - 1];
  let ir = Math.max(0, base * faixa.aliq - faixa.deducao);
  if (bruto <= IR_REDUTOR.ate) {
    ir = Math.max(0, ir - Math.max(0, IR_REDUTOR.constante - IR_REDUTOR.fator * bruto));
  }
  return ir;
}

export function inssMensal(bruto: Cents): Cents {
  return Math.round(inssBruto(bruto));
}

export function irMensal(bruto: Cents): Cents {
  return Math.round(irBruto(bruto));
}

export function salarioLiquidoMensal(bruto: Cents): Cents {
  return bruto - inssMensal(bruto) - irMensal(bruto);
}

export function pjLiquidoMensal(receita: Cents): Cents {
  return (
    receita -
    applyRate(receita, SIMPLES_ALIQUOTA) -
    applyRate(SALARIO_MINIMO, INSS_PJ_ALIQUOTA)
  );
}
