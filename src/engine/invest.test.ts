import { describe, expect, it } from 'vitest';
import { buyAsset, sellAsset } from './invest';
import { brl } from './money';
import { saleBreakdown } from './sale';
import { netWorth } from './state';
import { comRenda } from './testFixtures';

describe('investimentos', () => {
  it('compra soma valor e custo', () => {
    const r = buyAsset(comRenda(brl(10000)), 'cdb', brl(4000));
    if (!r.ok) throw new Error();
    expect(r.state.investments.cdb).toEqual({ value: brl(4000), cost: brl(4000), pledged: false });
    expect(r.state.cash).toBe(brl(6000));
  });
  it('compra com valor inválido ou sem saldo é recusada', () => {
    expect(buyAsset(comRenda(brl(10000)), 'cdb', 0)).toEqual({ ok: false, error: 'Valor inválido.' });
    expect(buyAsset(comRenda(brl(10000)), 'cdb', 10.5)).toEqual({ ok: false, error: 'Valor inválido.' });
    expect(buyAsset(comRenda(0, 0), 'cdb', brl(1)).ok).toBe(false);
  });
  it('venda com lucro paga 15% de IR sobre o lucro proporcional', () => {
    const s = { ...comRenda(0), investments: { nuvra: { value: brl(2000), cost: brl(1000), pledged: false } } };
    const r = sellAsset(s, 'nuvra', brl(1000));
    if (!r.ok) throw new Error();
    expect(r.state.cash).toBe(brl(1000) - brl(75));
    expect(r.state.investments.nuvra).toEqual({ value: brl(1000), cost: brl(500), pledged: false });
  });
  it('venda com prejuízo não paga IR; vender tudo remove a posição', () => {
    const s = { ...comRenda(0), investments: { ouro: { value: brl(800), cost: brl(1000), pledged: false } } };
    const r = sellAsset(s, 'ouro', brl(800));
    expect(r.ok && r.state.cash).toBe(brl(800));
    expect(r.ok && r.state.investments.ouro).toBeUndefined();
  });
  it('venda inválida é recusada', () => {
    const s = { ...comRenda(0), investments: { cdb: { value: brl(100), cost: brl(100), pledged: true } } };
    expect(sellAsset(s, 'cdb', brl(10))).toEqual({ ok: false, error: 'Investimento em garantia: libere antes de vender.' });
    expect(sellAsset(comRenda(0), 'cdb', brl(10))).toEqual({ ok: false, error: 'Você não tem esse investimento.' });
    expect(sellAsset({ ...s, investments: { cdb: { value: brl(100), cost: brl(100), pledged: false } } }, 'cdb', brl(101))).toEqual({ ok: false, error: 'Valor inválido.' });
  });
  it('patrimônio inclui investimentos e imóveis alugados', () => {
    const base = { ...comRenda(0), investments: { cdb: { value: brl(500), cost: brl(500), pledged: false } } };
    expect(netWorth(base)).toBe(brl(500));
    expect(netWorth({ ...base, rentals: [{ id: 'r1', tier: 'economica', value: brl(300), cost: brl(300) }] })).toBe(brl(800));
  });
  it('saleBreakdown com corretagem', () => {
    expect(saleBreakdown(brl(500000), brl(450000), brl(500000), 0.06)).toEqual({ fee: brl(30000), costPart: brl(450000), ir: brl(3000), net: brl(467000) });
  });
});
