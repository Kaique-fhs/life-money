import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { newGame } from '../../engine/state';
import type { GameState } from '../../engine/types';
import { GameProvider, useGame } from '../GameContext';
import { Painel } from './Painel';

function estado(): GameState {
  return {
    ...newGame('Ana', '🙂', 1),
    age: 26,
    year: 9,
    cash: 1000000,
    currentYear: [
      { label: 'Salário líquido (Professor)', amount: 5278520 },
      { label: 'Aluguel', amount: -1440000 },
    ],
  };
}

function renderPainel() {
  return render(<GameProvider initialState={estado()}><Painel /></GameProvider>);
}

it('mostra ano, patrimônio, conta, renda e sobra', () => {
  renderPainel();
  expect(screen.getByText('Ano 9 · 26 anos')).toBeInTheDocument();
  expect(screen.getByText('Sobra do ano:')).toBeInTheDocument();
  expect(screen.getByText('R$ 38.385,20')).toBeInTheDocument();
  expect(screen.getAllByText('R$ 10.000,00')).toHaveLength(2);
  expect(screen.getByText(/Renda R\$ 4\.398,77\/mês/)).toBeInTheDocument();
});

it('toque na renda abre o detalhe com as linhas positivas e Esc fecha', async () => {
  const user = userEvent.setup();
  renderPainel();
  await user.click(screen.getByText(/Renda R\$/));
  const dlg = screen.getByRole('dialog');
  expect(dlg).toHaveTextContent('Salário líquido (Professor)');
  expect(dlg).not.toHaveTextContent('Aluguel');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('toque nas despesas mostra só as linhas negativas', async () => {
  const user = userEvent.setup();
  renderPainel();
  await user.click(screen.getByText(/Despesas R\$/));
  const dlg = screen.getByRole('dialog');
  expect(dlg).toHaveTextContent('Aluguel');
  expect(dlg).not.toHaveTextContent('Salário');
});

function Disparador() {
  const { dispatch } = useGame();
  return <button onClick={() => dispatch({ type: 'TAKE_JOB', career: 'medico' })}>tentar</button>;
}

describe('aviso de erro do dispatch', () => {
  afterEach(() => vi.useRealTimers());

  it('aparece com role=alert e some após 3 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<GameProvider initialState={estado()}><Disparador /></GameProvider>);
    await user.click(screen.getByText('tentar'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3100); });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

it('patrimônio lista fatura e rotativo', async () => {
  const s = estado();
  const comCartao = { ...s, bank: { ...s.bank, cardInvoice: 120000, revolving: 30000 } };
  render(<GameProvider initialState={comCartao}><Painel /></GameProvider>);
  await userEvent.click(screen.getByRole('button', { name: /Patrimônio/ }));
  expect(screen.getByText('Fatura do cartão')).toBeInTheDocument();
  expect(screen.getByText('Rotativo do cartão')).toBeInTheDocument();
});

it('patrimônio lista investimentos e cada imóvel alugado', async () => {
  const s = estado();
  const comInvest = {
    ...s,
    investments: { cdb: { value: 500000, cost: 400000, pledged: false }, ouro: { value: 100000, cost: 100000, pledged: false } },
    rentals: [{ id: 'r1', tier: 'padrao' as const, value: 20000000, cost: 20000000 }],
  };
  render(<GameProvider initialState={comInvest}><Painel /></GameProvider>);
  await userEvent.click(screen.getByRole('button', { name: /Patrimônio/ }));
  const dlg = screen.getByRole('dialog');
  expect(dlg).toHaveTextContent('Investimentos');
  expect(dlg).toHaveTextContent('R$ 6.000,00');
  expect(dlg).toHaveTextContent('Imóvel padrão alugado');
  expect(dlg).toHaveTextContent('R$ 200.000,00');
});
