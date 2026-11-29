import { annuityPayment, applyRate, brl, compound, formatBRL, formatPct } from './money';

describe('money', () => {
  it('formatBRL', () => {
    expect(formatBRL(123456)).toBe('R$ 1.234,56');
    expect(formatBRL(-123456)).toBe('-R$ 1.234,56');
    expect(formatBRL(brl(2500000))).toBe('R$ 2.500.000,00');
    expect(formatBRL(0)).toBe('R$ 0,00');
  });
  it('applyRate arredonda', () => {
    expect(applyRate(10000, 0.075)).toBe(750);
    expect(applyRate(333, 0.5)).toBe(167);
  });
  it('compound', () => {
    expect(compound(0.08, 12)).toBeCloseTo(1.5182, 3);
  });
  it('annuityPayment', () => {
    expect(annuityPayment(brl(10000), 0.1, 1)).toBe(brl(11000));
    expect(annuityPayment(1000000, 0, 4)).toBe(250000);
    const p = annuityPayment(brl(100000), 0.034, 10);
    expect(p).toBeGreaterThan(1196000);
    expect(p).toBeLessThan(1197000);
  });
  it('formatPct formata em pt-BR com até 1 casa', () => {
    expect(formatPct(0.08)).toBe('8%');
    expect(formatPct(compound(0.08, 12))).toBe('151,8%');
    expect(formatPct(compound(0.12, 12))).toBe('289,6%');
  });
});
