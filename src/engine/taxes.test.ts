import { describe, expect, it } from 'vitest';
import { brl } from './money';
import { inssMensal, irMensal, pjLiquidoMensal, salarioLiquidoMensal } from './taxes';

describe('impostos 2026', () => {
  it('INSS', () => {
    expect(inssMensal(brl(4500))).toBe(43960);
    expect(inssMensal(brl(20000))).toBe(95163); // teto
  });
  it('IR com isenção e redutor de 2026', () => {
    expect(irMensal(brl(4500))).toBe(0);
    expect(irMensal(brl(6000))).toBe(38288);
    expect(irMensal(brl(10000))).toBe(157957);
  });
  it('líquido', () => {
    expect(salarioLiquidoMensal(brl(4500))).toBe(406040);
  });
  it('PJ', () => {
    expect(pjLiquidoMensal(brl(10000))).toBe(1000000 - 100000 - 17831);
  });
});
