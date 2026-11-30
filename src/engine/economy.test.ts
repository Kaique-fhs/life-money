import { describe, expect, it } from 'vitest';
import { JURO_REAL } from '../config/economy';
import { advanceEconomy, drawEconomy } from './economy';
import { fixedRng } from './rng';
import { comRenda } from './testFixtures';

describe('economia', () => {
  it('sorteia fase, IPCA e Selic com a Selic atrasada um ano', () => {
    const prev = { year: 1, ipca: 0.045, selic: 0.12, phase: 'normal' as const };
    const e = drawEconomy(prev, fixedRng([0.5, 0.5, 0.5, 0.5]));
    // Selic = IPCA anterior + juro real no meio da faixa (sorteio 0,5).
    const selic = Math.round((0.045 + (JURO_REAL[0] + JURO_REAL[1]) / 2) * 10000) / 10000;
    expect(e).toEqual({ year: 2, phase: 'normal', ipca: 0.045, selic });
    expect(drawEconomy(prev, fixedRng([0.01, 0.05, 0.5, 0])).phase).toBe('crise');
    expect(drawEconomy(prev, fixedRng([0.1, 0.05, 0.5, 0])).phase).toBe('euforia');
    expect(drawEconomy(prev, fixedRng([0.1, 0.05, 0.5, 0])).ipca).toBe(0.1);
  });
  it('advanceEconomy usa só o fluxo da economia e move os juros do cheque com a Selic', () => {
    const s = comRenda(0);
    const r = advanceEconomy(s);
    expect(r.state.rngState).toBe(s.rngState);
    expect(r.state.economy.rngState).not.toBe(s.economy.rngState);
    expect(r.state.economy.history).toEqual([s.economy.current]);
    const delta = (r.state.economy.current.selic - 0.12) / 12;
    expect(r.state.bank.overdraftRate).toBeCloseTo(Math.min(0.12, Math.max(0.04, 0.08 + delta)), 3);
    expect(r.note).toContain('Economia do próximo ano: IPCA ');
  });
});
