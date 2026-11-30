import { newGame } from '../engine/state';
import { yearSummary } from './summary';

function comLinhas(amounts: number[]) {
  return { ...newGame('A', '🙂', 1), currentYear: amounts.map((amount, i) => ({ label: `L${i}`, amount })) };
}

it('soma entradas e despesas e calcula a sobra', () => {
  const r = yearSummary(comLinhas([5278520, -1440000, 100000, -50000]));
  expect(r.incomeYear).toBe(5378520);
  expect(r.expensesYear).toBe(1490000);
  expect(r.surplusYear).toBe(3888520);
});

it('mensais são anuais ÷ 12 arredondado', () => {
  const r = yearSummary(comLinhas([5278520, -1440000]));
  expect(r.monthlyNet).toBe(439877);
  expect(r.monthlyExpenses).toBe(120000);
});

it('sem lançamentos tudo é zero', () => {
  expect(yearSummary(comLinhas([]))).toEqual({
    incomeYear: 0, expensesYear: 0, surplusYear: 0, monthlyNet: 0, monthlyExpenses: 0,
  });
});

it('a sobra desconta as assinaturas provisionadas (ADR-003)', () => {
  const s = { ...comLinhas([5000000]), subscriptions: { academia: true, streaming: false, delivery: false, clube: false } };
  const r = yearSummary(s);
  expect(r.expensesYear).toBe(120000);
  expect(r.surplusYear).toBe(5000000 - 120000);
});
