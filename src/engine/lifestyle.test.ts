import { describe, expect, it } from 'vitest';
import { ALUGUEL_MENSAL, CARRO_PRECO, CUSTO_VIDA_SOZINHO_MENSAL } from '../config/lifestyle';
import { brl } from './money';
import { courseName } from './careers';
import { newGame } from './state';
import { comRenda } from './testFixtures';
import type { GameState } from './types';
import { annualCostLines, buyCar, buyHouse, depreciateCar, doLeisure, sellCar, sellHouse, setHousing, subscriptionCostLines, toggleSubscription } from './lifestyle';

const rich = () => ({ ...newGame('A', 'x', 1), cash: brl(1000000) });

describe('estilo de vida', () => {
  it('recusa compra sem saldo e não altera a conta', () => {
    const r = buyCar(newGame('A', 'x', 1), 'popular');
    expect(r).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('compra carro e registra no ano', () => {
    const r = buyCar(rich(), 'popular'); if (!r.ok) throw 0;
    const preco = CARRO_PRECO.popular;
    expect(r.state.cash).toBe(brl(1000000) - preco);
    expect(r.state.car).toEqual({ tier: 'popular', value: preco });
    expect(r.state.currentYear.at(-1)).toEqual({ label: 'Compra: carro popular', amount: -preco });
  });
  it('troca de carro abate o atual', () => {
    const s = { ...rich(), cash: 10000000, car: { tier: 'popular', value: 5000000 } } as GameState;
    const r = buyCar(s, 'medio'); if (!r.ok) throw 0;
    expect(r.state.cash).toBe(10000000 + 5000000 - 15000000);
    expect(r.state.currentYear).toEqual([{ label: 'Venda: carro', amount: 5000000 }, { label: 'Compra: carro médio', amount: -15000000 }]);
    const sem = { ...s, cash: 9999999 - 5000000 } as GameState;
    expect(buyCar(sem, 'medio')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('vende carro', () => {
    const s = { ...rich(), car: { tier: 'popular', value: 5000000 } } as GameState;
    const r = sellCar(s); if (!r.ok) throw 0;
    expect(r.state.car).toBeNull();
    expect(r.state.cash).toBe(brl(1000000) + 5000000);
    expect(r.state.currentYear.at(-1)).toEqual({ label: 'Venda: carro', amount: 5000000 });
    expect(sellCar(rich()).ok).toBe(false);
  });
  it('lazer só uma vez por tipo no ano', () => {
    const r1 = doLeisure(rich(), 'restaurantes'); if (!r1.ok) throw 0;
    expect(r1.state.leisureThisYear).toEqual(['restaurantes']);
    expect(r1.state.currentYear.at(-1)).toEqual({ label: 'Lazer: Restaurantes e saídas', amount: -240000 });
    expect(doLeisure(r1.state, 'restaurantes')).toEqual({ ok: false, error: 'Você já fez isso este ano.' });
    expect(doLeisure(newGame('A', 'x', 1), 'restaurantes')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('assinatura: ligar e desligar não move dinheiro, só provisiona (ADR-003)', () => {
    let s: GameState = rich();
    for (let i = 0; i < 10; i++) {
      const r = toggleSubscription(s, 'academia'); if (!r.ok) throw 0;
      s = r.state;
    }
    expect(s.subscriptions.academia).toBe(false);
    expect(s.cash).toBe(brl(1000000));
    expect(s.currentYear).toEqual([]);
    const on = toggleSubscription(newGame('A', 'x', 1), 'clube'); if (!on.ok) throw 0;
    expect(on.state.subscriptions.clube).toBe(true);
    expect(on.state.cash).toBe(0);
    expect(subscriptionCostLines(on.state)).toEqual([{ label: 'Assinatura: Clube', amount: -600000 }]);
  });
  it('a abertura do ano não cobra assinatura; a meta de independência ainda conta', () => {
    const s = { ...rich(), subscriptions: { academia: true, streaming: false, delivery: false, clube: false } } as GameState;
    expect(annualCostLines(s, brl(50000), false, { assinaturas: false }).map((l) => l.label)).not.toContain('Assinatura: Academia');
    expect(annualCostLines(s, brl(50000)).map((l) => l.label)).toContain('Assinatura: Academia');
  });
  it('compra casa e muda moradia', () => {
    const s = rich();
    const r = buyHouse(s, 'padrao'); if (!r.ok) throw 0;
    expect(r.state.housing).toEqual({ kind: 'propria', tier: 'padrao', value: 45000000, cost: 45000000 });
    expect(r.state.currentYear.at(-1)).toEqual({ label: 'Compra: casa padrão', amount: -45000000 });
    expect(buyHouse(newGame('A', 'x', 1), 'padrao')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
    const a = setHousing(rich(), { kind: 'aluguel', tier: 'padrao' }); if (!a.ok) throw 0;
    expect(a.state.housing).toEqual({ kind: 'aluguel', tier: 'padrao' });
  });
  it('morando com os pais: sem renda não custa nada; com renda, contribui 10%', () => {
    expect(annualCostLines(newGame('A', 'x', 1), 0)).toEqual([]);
    expect(annualCostLines(newGame('A', 'x', 1), brl(20000))).toEqual([{ label: 'Custo de vida', amount: -200000 }]);
  });
  it('aposentado morando com os pais paga custo de vida fixo e transporte; quem trabalha segue com 10%', () => {
    const base = newGame('A', 'x', 1);
    const ret = { ...base, retired: true };
    expect(annualCostLines(ret, 0)).toEqual([
      { label: 'Custo de vida', amount: -150000 * 12 },
      { label: 'Transporte público', amount: -25000 * 12 },
    ]);
    expect(annualCostLines(ret, brl(20000))).toEqual(annualCostLines(ret, 0));
    expect(annualCostLines(base, brl(20000))).toEqual([{ label: 'Custo de vida', amount: -200000 }]);
    const comCarro = { ...ret, car: { tier: 'popular' as const, value: 7500000 } };
    expect(annualCostLines(comCarro, 0).map((l) => l.label)).toEqual(['Custo de vida', 'Custos do carro']);
  });
  it('renda negativa morando com os pais não gera custo de vida positivo', () => {
    expect(annualCostLines(newGame('A', 'x', 1), -brl(1000))).toEqual([]);
  });
  it('custos de quem aluga, tem carro e academia', () => {
    const s = { ...rich(), housing: { kind: 'aluguel', tier: 'economica' }, car: { tier: 'popular', value: 7500000 }, subscriptions: { academia: true, streaming: false, delivery: false, clube: false } } as GameState;
    expect(annualCostLines(s, brl(50000))).toEqual([
      { label: 'Custo de vida', amount: -CUSTO_VIDA_SOZINHO_MENSAL * 12 },
      { label: 'Aluguel', amount: -ALUGUEL_MENSAL.economica * 12 },
      { label: 'Custos do carro', amount: -750000 },
      { label: 'Assinatura: Academia', amount: -120000 },
    ]);
  });
  it('inflação encarece aluguel mas não infla o custo do carro duas vezes', () => {
    const s = { ...rich(), priceIndex: 1.045, housing: { kind: 'aluguel', tier: 'economica' }, car: { tier: 'popular', value: 7500000 } } as GameState;
    const lines = annualCostLines(s, brl(50000));
    expect(lines).toContainEqual({ label: 'Aluguel', amount: -Math.round(ALUGUEL_MENSAL.economica * 12 * 1.045) });
    expect(lines).toContainEqual({ label: 'Custos do carro', amount: -750000 });
  });
  it('casa própria: condomínio, transporte público; sem carro', () => {
    const s = { ...rich(), housing: { kind: 'propria', tier: 'economica', value: 20000000, cost: 20000000 } } as GameState;
    expect(annualCostLines(s, 0)).toEqual([
      { label: 'Custo de vida', amount: -CUSTO_VIDA_SOZINHO_MENSAL * 12 },
      { label: 'Condomínio e IPTU', amount: -160000 },
      { label: 'Transporte público', amount: -300000 },
    ]);
  });
  it('mensalidade só para particular sem FIES', () => {
    const study = { courseId: 'computacao', mode: 'particular', fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 } as const;
    const s = { ...newGame('A', 'x', 1), career: { ...newGame('A', 'x', 1).career, study } } as GameState;
    const l = annualCostLines(s, 0);
    expect(l.at(-1)!.label).toBe(`Mensalidade: ${courseName('computacao')}`);
    expect(l.at(-1)!.amount).toBeLessThan(0);
    const f = { ...s, career: { ...s.career, study: { ...study, fies: true } } } as GameState;
    expect(annualCostLines(f, 0)).toEqual([]);
  });
  it('casa própria: não troca moradia nem compra outra', () => {
    const s = { ...rich(), housing: { kind: 'propria', tier: 'economica', value: 20000000, cost: 20000000 } } as GameState;
    expect(setHousing(s, { kind: 'pais' })).toEqual({ ok: false, error: 'Você mora na sua casa própria.' });
    expect(buyHouse(s, 'padrao')).toEqual({ ok: false, error: 'Você já tem casa própria.' });
  });
  it('carro deprecia 10%', () => { expect(depreciateCar({ ...rich(), car: { tier: 'popular', value: 7500000 } }).car!.value).toBe(6750000); });
  it('trocar de carro no cartão: venda na conta, só o preço novo na fatura', () => {
    const s = { ...comRenda(brl(1000), brl(3000000)), car: { tier: 'popular', value: 5000000 } } as GameState;
    const r = buyCar(s, 'medio', 'cartao'); if (!r.ok) throw new Error(r.error);
    expect(r.state.cash).toBe(brl(1000) + 5000000);
    expect(r.state.bank.cardInvoice).toBe(r.state.car!.value);
  });
  it('compra na conta usa o cheque especial quando há renda', () => {
    const r = doLeisure(comRenda(0), 'restaurantes'); if (!r.ok) throw 0;
    expect(r.state.cash).toBe(-brl(2400));
  });
});

describe('venda da casa', () => {
  const casa = { kind: 'propria' as const, tier: 'padrao' as const, value: brl(500000), cost: brl(450000) };
  it('recebe valor menos corretagem e IR sobre o lucro; volta para os pais', () => {
    const r = sellHouse({ ...comRenda(0), housing: casa });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.cash).toBe(brl(467000));
    expect(r.state.housing).toEqual({ kind: 'pais' });
  });
  it('quita o financiamento imobiliário com a venda', () => {
    const divida = { id: 'd1', kind: 'imobiliario' as const, label: 'Financiamento', principal: brl(100000), annualRate: 0.15, yearsLeft: 20, annualPayment: 0, carencia: false, system: 'sac' as const };
    const r = sellHouse({ ...comRenda(0), housing: casa, debts: [divida] });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.cash).toBe(brl(367000));
    expect(r.state.debts).toEqual([]);
    expect(r.state.currentYear).toContainEqual({ label: 'Quitação do financiamento', amount: -brl(100000) });
  });
  it('sem casa própria é recusada', () => {
    expect(sellHouse(comRenda(0))).toEqual({ ok: false, error: 'Você não tem casa própria.' });
  });
});
