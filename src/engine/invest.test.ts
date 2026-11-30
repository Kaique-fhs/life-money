import { describe, expect, it } from 'vitest';
import { assetReturn, buyAsset, buyRental, marketClose, propertyReturn, sellAsset, sellRental } from './invest';
import { fixedRng } from './rng';
import type { EconomyYear } from './types';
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
  it('com a conta negativa, o investimento em garantia pode ser vendido e o saldo melhora', () => {
    const s = { ...comRenda(-brl(3000)), retired: true, investments: { cdb: { value: brl(5000), cost: brl(5000), pledged: true } } };
    const r = sellAsset(s, 'cdb', brl(2000));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.cash).toBe(-brl(1000));
    expect(r.state.investments.cdb).toEqual({ value: brl(3000), cost: brl(3000), pledged: true });
    // Com a conta no zero ou positiva, a garantia continua protegida.
    expect(sellAsset({ ...s, cash: 0 }, 'cdb', brl(10))).toEqual({ ok: false, error: 'Investimento em garantia: libere antes de vender.' });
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

const normal: EconomyYear = { year: 1, ipca: 0.045, selic: 0.12, phase: 'normal' };
const crise: EconomyYear = { ...normal, phase: 'crise' };
const pos = (value: number) => ({ value, cost: value, pledged: false });

describe('retorno e fechamento do mercado', () => {
  it('assetReturn por classe com economia normal', () => {
    const r = fixedRng([0.5]);
    expect(assetReturn('tesouro_selic', normal, r)).toBeCloseTo(0.12, 10);
    expect(assetReturn('cdb', normal, r)).toBeCloseTo(0.126, 10);
    expect(assetReturn('tesouro_ipca', normal, r)).toBeCloseTo(0.1, 10);
    expect(assetReturn('vitalis', normal, r)).toBeCloseTo(0.095, 10);
    expect(assetReturn('bitnova', normal, fixedRng([0.01]))).toBe(9);
    expect(assetReturn('bitnova', normal, fixedRng([0.5, 0.01]))).toBe(-0.95);
  });
  it('propertyReturn soma IPCA, valorização e fase', () => {
    expect(propertyReturn('economica', crise)).toBeCloseTo(-0.115, 10); // 0,045 - 0,01 - 0,15 (o brief dizia -0,125)
    expect(propertyReturn('padrao', normal)).toBeCloseTo(0.045, 10);
    expect(propertyReturn('premium', { ...normal, phase: 'euforia' })).toBeCloseTo(0.045 + 0.015 + 0.05, 10);
  });
  it('marketClose paga dividendos e rendimentos, valoriza e grava o índice', () => {
    const s = { ...comRenda(0), investments: { aurora: pos(brl(10000)), fii_logos: pos(brl(10000)) } };
    const r = marketClose(s, fixedRng([0.5]));
    expect(r.lines).toContainEqual({ label: 'Dividendos de ações', amount: brl(600) });
    expect(r.lines).toContainEqual({ label: 'Rendimentos de FIIs', amount: brl(900) });
    expect(r.state.cash).toBe(brl(1500));
    expect(r.state.investments.aurora!.value).toBe(brl(10750));
    expect(r.state.investments.fii_logos!.value).toBe(brl(10050));
    expect(r.state.market.index.aurora).toEqual([100, 107.5]);
    expect(r.state.market.lastReturn.aurora).toBeCloseTo(0.075, 10);
    expect(r.state.rngState).toBe(s.rngState);
  });
  it('marketClose sorteia todos os ativos todo ano e grava o estado do fluxo da economia', () => {
    const s = comRenda(0);
    const r = marketClose(s);
    expect(r.state.economy.rngState).not.toBe(s.economy.rngState);
    expect(r.state.market.index.cdb).toHaveLength(2);
    expect(r.state.market.index.ouro).toHaveLength(2);
  });
  it('cripto pequena que cai 95% e arredonda para 0 some da carteira, com nota', () => {
    const s = { ...comRenda(0), investments: { bitnova: pos(5), cdb: pos(brl(1000)) } };
    // Sorteios de cripto: 0.5 (não é dez) e 0.01 (zera); os demais ativos usam o mesmo 0.5/0.01 em sequência.
    const rng = fixedRng([0.5, 0.01]);
    const r = marketClose(s, rng);
    expect(r.state.market.lastReturn.bitnova).toBe(-0.95);
    expect(r.state.investments.bitnova).toBeUndefined();
    expect(r.state.investments.cdb).toBeDefined();
    expect(r.notes).toEqual(['Seu investimento em BitNova virou pó.']);
  });
  it('marketClose registra o resultado por ativo com posição, na ordem do catálogo', () => {
    const s = { ...comRenda(0), investments: { fii_logos: pos(brl(10000)), aurora: pos(brl(10000)), bitnova: pos(5) } };
    const r = marketClose(s, fixedRng([0.5, 0.01]));
    expect(r.resultados.map((x) => x.id)).toEqual(['aurora', 'fii_logos', 'bitnova']);
    const aurora = r.resultados[0];
    expect(aurora).toEqual({
      id: 'aurora', nome: 'Banco Aurora', antes: brl(10000), depois: r.state.investments.aurora!.value, retorno: r.state.market.lastReturn.aurora,
    });
    const po = r.resultados[2];
    expect(po.antes).toBe(5);
    expect(po.depois).toBe(0);
    expect(po.retorno).toBe(-0.95);
  });
  it('marketClose sem posição não registra resultados', () => {
    expect(marketClose(comRenda(0)).resultados).toEqual([]);
  });
  it('marketClose é determinístico', () => {
    const s = { ...comRenda(0), investments: { nuvra: pos(brl(1000)), bitnova: pos(brl(1000)) } };
    expect(marketClose(s)).toEqual(marketClose(s));
  });
  it('imóvel econômico alugado de R$ 200.000 rende R$ 14.000 menos 15% de IR', () => {
    const s = { ...comRenda(0), rentals: [{ id: 'r1', tier: 'economica' as const, value: brl(200000), cost: brl(200000) }] };
    const r = marketClose(s, fixedRng([0.5]));
    expect(r.lines).toContainEqual({ label: 'Aluguéis recebidos (líquido de IR)', amount: brl(11900) });
    expect(r.state.rentals[0].value).toBe(Math.round(brl(200000) * (1 + 0.045 - 0.01)));
  });
  it('a casa onde mora valoriza com o IPCA', () => {
    const s = { ...comRenda(0), housing: { kind: 'propria' as const, tier: 'padrao' as const, value: brl(450000), cost: brl(450000) } };
    const r = marketClose(s, fixedRng([0.5]));
    expect(r.state.housing).toEqual({ kind: 'propria', tier: 'padrao', value: brl(470250), cost: brl(450000) });
  });
});

describe('imóveis para alugar', () => {
  it('buyRental cobra o preço e cria r<n> com o contador único', () => {
    const s = comRenda(brl(2000000));
    const n = s.bank.nextDebtId;
    const r = buyRental(s, 'economica');
    if (!r.ok) throw new Error(r.error);
    expect(r.state.rentals).toHaveLength(1);
    expect(r.state.rentals[0].id).toBe(`r${n}`);
    expect(r.state.rentals[0].cost).toBe(r.state.rentals[0].value);
    expect(r.state.bank.nextDebtId).toBe(n + 1);
    expect(r.state.cash).toBe(s.cash - r.state.rentals[0].value);
    expect(r.state.currentYear.at(-1)).toEqual({ label: 'Compra: imóvel para alugar econômico', amount: -r.state.rentals[0].value });
  });
  it('buyRental sem saldo é recusado', () => {
    expect(buyRental(comRenda(0, 0), 'luxo').ok).toBe(false);
  });
  it('sellRental usa corretagem e IR; id inexistente é recusado', () => {
    const s = { ...comRenda(0), rentals: [{ id: 'r1', tier: 'padrao' as const, value: brl(500000), cost: brl(450000) }] };
    const r = sellRental(s, 'r1');
    if (!r.ok) throw new Error(r.error);
    expect(r.state.cash).toBe(brl(467000));
    expect(r.state.rentals).toEqual([]);
    expect(r.state.currentYear).toEqual(expect.arrayContaining([
      { label: 'Venda: imóvel padrão', amount: brl(500000) },
      { label: 'Corretagem', amount: -brl(30000) },
      { label: 'IR sobre lucro: imóvel', amount: -brl(3000) },
    ]));
    expect(sellRental(s, 'zz')).toEqual({ ok: false, error: 'Imóvel não encontrado.' });
  });
});
