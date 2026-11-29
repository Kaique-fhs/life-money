import { fixedRng, rngFrom } from './rng';

describe('rng', () => {
  it('mesma semente, mesma sequência', () => {
    const a = rngFrom(42), b = rngFrom(42);
    for (let i = 0; i < 5; i++) expect(a.float()).toBe(b.float());
  });
  it('state permite continuar a sequência', () => {
    const a = rngFrom(7);
    a.float();
    a.float();
    const b = rngFrom(a.state());
    expect(b.float()).toBe(a.float());
  });
  it('int é inclusivo e chance respeita extremos', () => {
    const r = rngFrom(1);
    for (let i = 0; i < 200; i++) {
      const n = r.int(1, 3);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(3);
    }
    expect(r.chance(0)).toBe(false);
    expect(r.chance(1)).toBe(true);
  });
  it('fixedRng', () => {
    const r = fixedRng([0.5, 0.1]);
    expect(r.float()).toBe(0.5);
    expect(r.float()).toBe(0.1);
    expect(r.float()).toBe(0.5);
  });
});
