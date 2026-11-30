import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../engine/money';
import { maxLoan } from '../../engine/loans';
import { comRenda } from '../../engine/testFixtures';
import App from '../App';
import { renderWithGame } from '../testUtils';
import { Banco } from './Banco';

const aba = (nome: RegExp) => userEvent.click(screen.getByRole('tab', { name: nome }));

it('mostra limite e juros anuais do cheque especial', () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  const secao = screen.getByRole('heading', { name: 'Conta e cheque especial' }).closest('section') as HTMLElement;
  expect(secao.textContent).toContain('R$ 2.500,00');
  expect(secao.textContent).toContain('151,8%');
});

it('pede empréstimo e a dívida aparece', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Empréstimo$/);
  await userEvent.type(screen.getByLabelText('Valor (R$)'), '1000');
  await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Prazo do empréstimo (anos)' })).getByRole('radio', { name: '2 anos' }));
  await userEvent.click(screen.getByRole('button', { name: 'Pedir empréstimo' }));
  await aba(/^Dívidas/);
  expect(screen.getByRole('button', { name: 'Quitar Empréstimo pessoal' })).toBeInTheDocument();
});

it('recusa empréstimo acima do disponível', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Empréstimo$/);
  await userEvent.type(screen.getByLabelText('Valor (R$)'), '9999999');
  await userEvent.click(screen.getByRole('button', { name: 'Pedir empréstimo' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Valor acima do disponível');
  await aba(/^Dívidas/);
  expect(screen.getByText('Nenhuma dívida.')).toBeInTheDocument();
});

it('comparação lista rotativo como o mais caro', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/Comparar juros/);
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

it('dívida em carência não mostra próxima parcela de R$ 0,00', async () => {
  const base = comRenda(brl(1000));
  const divida = { id: 'd1', kind: 'fies' as const, label: 'FIES', principal: brl(5000), annualRate: 0.07, yearsLeft: 4, annualPayment: 0, carencia: true, system: 'price' as const };
  renderWithGame(<Banco />, { ...base, debts: [divida] });
  await aba(/^Dívidas \(1\)/);
  const item = screen.getByRole('list', { name: 'Dívidas' });
  expect(item.textContent).not.toContain('R$ 0,00');
  expect(item.textContent).toContain('em carência');
});

it('atalhos do empréstimo preenchem o valor', async () => {
  const estado = comRenda(brl(1000));
  renderWithGame(<Banco />, estado);
  await aba(/^Empréstimo$/);
  await userEvent.click(screen.getByRole('button', { name: '+500' }));
  await userEvent.click(screen.getByRole('button', { name: '+500' }));
  expect(screen.getByLabelText('Valor (R$)')).toHaveValue(1000);
  await userEvent.click(screen.getByRole('button', { name: 'Máximo' }));
  expect(screen.getByLabelText('Valor (R$)')).toHaveValue(maxLoan(estado, 1) / 100);
});

it('atalho +1.000 soma ao valor digitado', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Empréstimo$/);
  await userEvent.click(screen.getByRole('button', { name: '+1.000' }));
  expect(screen.getByLabelText('Valor (R$)')).toHaveValue(1000);
  await userEvent.click(screen.getByRole('button', { name: '+1.000' }));
  expect(screen.getByLabelText('Valor (R$)')).toHaveValue(2000);
});

it('atalho soma em centavos, sem erro de ponto flutuante', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Empréstimo$/);
  await userEvent.type(screen.getByLabelText('Valor (R$)'), '0.1');
  await userEvent.click(screen.getByRole('button', { name: '+500' }));
  expect(screen.getByLabelText('Valor (R$)')).toHaveValue(500.1);
});

it('financiamento mostra traço em Valor financiado quando a entrada cobre a casa', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Financiamento$/);
  const campo = screen.getByLabelText('Entrada (R$)');
  await userEvent.clear(campo);
  await userEvent.type(campo, '99999999');
  expect(screen.getByText('Valor financiado').parentElement).toHaveTextContent('—');
});

it('cobrir a conta só aparece com saldo negativo', async () => {
  const estado = comRenda(brl(1000));
  const { unmount } = renderWithGame(<Banco />, { ...estado, cash: brl(100) });
  await aba(/^Empréstimo$/);
  expect(screen.queryByRole('button', { name: 'Cobrir a conta' })).toBeNull();
  unmount();
  renderWithGame(<Banco />, { ...estado, cash: brl(-314.16) });
  await aba(/^Empréstimo$/);
  await userEvent.click(screen.getByRole('button', { name: 'Cobrir a conta' }));
  expect(screen.getByLabelText('Valor (R$)')).toHaveValue(314.16);
});

it('simulação vazia do empréstimo mostra traço', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Empréstimo$/);
  expect(screen.getByText('Parcela por ano').parentElement).toHaveTextContent('—');
});

it('financiamento usa seletor de prazo', async () => {
  renderWithGame(<Banco />, comRenda(brl(1000)));
  await aba(/^Financiamento$/);
  const grupo = screen.getByRole('radiogroup', { name: 'Prazo do financiamento (anos)' });
  expect(within(grupo).getByRole('radio', { name: '5 anos' })).toBeInTheDocument();
  expect(within(grupo).getByRole('radio', { name: '30 anos' })).toBeInTheDocument();
  expect(screen.getByText('Primeira parcela')).toBeInTheDocument();
});

it('aviso de conta aparece em Cartão e Dívidas com saldo negativo', async () => {
  renderWithGame(<Banco />, { ...comRenda(brl(1000)), cash: brl(-50) });
  await aba(/^Cartão/);
  expect(screen.getByRole('status')).toHaveTextContent('Conta no vermelho');
  await aba(/^Dívidas/);
  expect(screen.getByRole('status')).toHaveTextContent('Conta no vermelho');
});
