import { describe, expect, it } from 'vitest';
import { brl } from './money';
import { saleBreakdown } from './sale';

describe('saleBreakdown', () => {
  it('posição com valor 0 não gera NaN nem custo proporcional', () => {
    const r = saleBreakdown(0, 0, 0, 0.06);
    expect(r).toEqual({ fee: 0, costPart: 0, ir: 0, net: 0 });
    const r2 = saleBreakdown(0, brl(100), brl(10), 0);
    expect(Number.isNaN(r2.costPart)).toBe(false);
    expect(r2.costPart).toBe(0);
  });
});
