import { describe, expect, it } from 'vitest';
import { cardLimit, creditLimit, pay } from './bank';
import { brl } from './money';
import { comRenda } from './testFixtures';
import { startGame } from './year';

describe('bank', () => {
  it('limites saem da renda do ano', () => {
    const s = comRenda(0);
    expect(creditLimit(s)).toBe(brl(2500));
    expect(cardLimit(s)).toBe(brl(5000));
    expect(creditLimit(startGame('A', 'x', 1))).toBe(0);
  });
  it('conta pode ir até o limite do cheque especial', () => {
    const r = pay(comRenda(brl(100)), 'Lazer', brl(2600), 'conta');
    expect(r.ok && r.state.cash).toBe(-brl(2500));
    expect(pay(comRenda(brl(100)), 'Lazer', brl(2601), 'conta')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  });
  it('cartão vai para a fatura e não mexe na conta', () => {
    const r = pay(comRenda(brl(100)), 'Lazer: Viagem nacional', brl(3000), 'cartao');
    if (!r.ok) throw new Error();
    expect(r.state.cash).toBe(brl(100));
    expect(r.state.bank.cardInvoice).toBe(brl(3000));
    expect(r.state.bank.cardLines).toEqual([{ label: 'Lazer: Viagem nacional', amount: -brl(3000) }]);
    expect(r.state.currentYear).toHaveLength(1);
  });
  it('cartão recusa acima do disponível e sem renda', () => {
    const cheio = { ...comRenda(0), bank: { ...comRenda(0).bank, cardInvoice: brl(4000), revolving: brl(500) } };
    expect(pay(cheio, 'x', brl(501), 'cartao')).toEqual({ ok: false, error: 'Limite do cartão insuficiente.' });
    expect(pay(startGame('A', 'x', 1), 'x', 1, 'cartao')).toEqual({ ok: false, error: 'Limite do cartão insuficiente.' });
  });
  it('patch não sobrescreve cash nem bank', () => {
    const s = comRenda(brl(100));
    const r = pay(s, 'x', brl(10), 'conta', { cash: 999, age: 40 });
    if (!r.ok) throw new Error();
    expect(r.state.cash).toBe(brl(90));
    expect(r.state.age).toBe(40);
  });
});
