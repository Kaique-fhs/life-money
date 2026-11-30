import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../engine/money';
import { comRenda } from '../../engine/testFixtures';
import App from '../App';
import { renderWithGame } from '../testUtils';
import { Banco } from './Banco';

it('mostra limite e juros anuais do cheque especial', () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  const secao = screen.getByRole('heading', { name: 'Conta e cheque especial' }).closest('section, div, article') as HTMLElement;
  expect(secao.textContent).toContain('R$ 2.500,00');
  expect(secao.textContent).toContain('151,8%');
});

it('pede empréstimo e a dívida aparece', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await userEvent.type(screen.getByLabelText('Valor (R$)'), '1000');
  await userEvent.selectOptions(screen.getByLabelText('Prazo do empréstimo (anos)'), '2');
  await userEvent.click(screen.getByRole('button', { name: 'Pedir empréstimo' }));
  expect(screen.getByRole('button', { name: 'Quitar Empréstimo pessoal' })).toBeInTheDocument();
});

it('recusa empréstimo acima do disponível', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await userEvent.type(screen.getByLabelText('Valor (R$)'), '9999999');
  await userEvent.click(screen.getByRole('button', { name: 'Pedir empréstimo' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Valor acima do disponível');
  expect(screen.getByText('Nenhuma dívida.')).toBeInTheDocument();
});

it('comparação lista rotativo como o mais caro', () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  const lista = screen.getByRole('list', { name: 'Comparação de juros' });
  expect(within(lista).getAllByRole('listitem')[0]).toHaveTextContent('Rotativo');
});

it('aba Banco abre pela barra', async () => {
  localStorage.clear();
  render(<App />);
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  await userEvent.click(screen.getByRole('button', { name: '🏦 Banco' }));
  expect(screen.getByText('Conta e cheque especial')).toBeInTheDocument();
});
