import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../engine/money';
import { comRenda } from '../../engine/testFixtures';
import App from '../App';
import { renderWithGame } from '../testUtils';
import { Investir } from './Investir';

const aba = (nome: RegExp) => userEvent.click(screen.getByRole('tab', { name: nome }));
const grupo = (nome: string) => screen.getByRole('group', { name: nome });

it('investe no CDB e a posição aparece na carteira', async () => {
  renderWithGame(<Investir />, comRenda(brl(10000)));
  await aba(/^Investir$/);
  const cdb = grupo('Ativo CDB Banco Aurora (FGC)');
  await userEvent.type(within(cdb).getByLabelText('Valor (R$)'), '1000');
  await userEvent.click(within(cdb).getByRole('button', { name: 'Investir em CDB Banco Aurora (FGC)' }));
  await aba(/^Sua carteira$/);
  const posicao = grupo('Posição CDB Banco Aurora (FGC)');
  expect(posicao).toHaveTextContent('R$ 1.000,00');
  expect(screen.getByText('Total investido: R$ 1.000,00.')).toBeInTheDocument();
});

it('mostra o rendimento do último ano do ativo', async () => {
  const base = comRenda(brl(1000));
  const s = { ...base, market: { ...base.market, lastReturn: { nuvra: 0.25 } } };
  renderWithGame(<Investir />, s);
  await aba(/^Investir$/);
  await aba(/^Ações$/);
  expect(grupo('Ativo Nuvra Tecnologia')).toHaveTextContent('Último ano: 25%');
  expect(grupo('Ativo Vitalis Saúde')).toHaveTextContent('Último ano: —');
});

it('vender tudo remove a posição', async () => {
  const base = comRenda(brl(1000));
  renderWithGame(<Investir />, { ...base, investments: { cdb: { value: brl(500), cost: brl(500), pledged: false } } });
  await userEvent.click(within(grupo('Posição CDB Banco Aurora (FGC)')).getByRole('button', { name: 'Vender tudo' }));
  expect(screen.queryByRole('group', { name: 'Posição CDB Banco Aurora (FGC)' })).not.toBeInTheDocument();
  expect(screen.getByText('Você ainda não tem investimentos.')).toBeInTheDocument();
});

it('dar em garantia mostra o selo e troca o botão', async () => {
  const base = comRenda(brl(1000));
  renderWithGame(<Investir />, { ...base, investments: { cdb: { value: brl(500), cost: brl(500), pledged: false } } });
  const posicao = grupo('Posição CDB Banco Aurora (FGC)');
  expect(within(posicao).queryByText('em garantia')).not.toBeInTheDocument();
  await userEvent.click(within(posicao).getByRole('button', { name: 'Dar em garantia' }));
  expect(within(posicao).getByText('em garantia')).toBeInTheDocument();
  expect(within(posicao).getByRole('button', { name: 'Liberar garantia' })).toBeInTheDocument();
  expect(within(posicao).queryByRole('button', { name: 'Dar em garantia' })).not.toBeInTheDocument();
});

it('botão Aposentar só aparece com independência', async () => {
  const base = comRenda(brl(1000));
  const { unmount } = renderWithGame(<Investir />, base);
  await aba(/^Independência$/);
  expect(screen.queryByRole('button', { name: 'Aposentar' })).not.toBeInTheDocument();
  unmount();
  renderWithGame(<Investir />, { ...base, fiAge: 40 });
  await aba(/^Independência$/);
  expect(screen.getByRole('button', { name: 'Aposentar' })).toBeInTheDocument();
});

it('aba Investir abre pela barra', async () => {
  localStorage.clear();
  render(<App />);
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  await userEvent.click(screen.getByRole('button', { name: '📈 Investir' }));
  expect(screen.getByText('Economia do ano')).toBeInTheDocument();
});

it('limpa o valor depois de investir com sucesso', async () => {
  renderWithGame(<Investir />, comRenda(brl(10000)));
  await aba(/^Investir$/);
  const cdb = grupo('Ativo CDB Banco Aurora (FGC)');
  const campo = within(cdb).getByLabelText('Valor (R$)') as HTMLInputElement;
  await userEvent.type(campo, '1000');
  await userEvent.click(within(cdb).getByRole('button', { name: 'Investir em CDB Banco Aurora (FGC)' }));
  expect(campo.value).toBe('');
});

it('limpa o valor da venda depois de vender parte', async () => {
  const base = comRenda(brl(1000));
  renderWithGame(<Investir />, { ...base, investments: { cdb: { value: brl(500), cost: brl(500), pledged: false } } });
  const posicao = grupo('Posição CDB Banco Aurora (FGC)');
  const campo = within(posicao).getByLabelText('Valor da venda (R$)') as HTMLInputElement;
  await userEvent.type(campo, '100');
  await userEvent.click(within(posicao).getByRole('button', { name: 'Vender' }));
  expect(campo.value).toBe('');
});

it('o texto da carteira segue o ADR-001 (garantia vendável só com a conta negativa)', async () => {
  const base = comRenda(brl(1000));
  renderWithGame(<Investir />, { ...base, investments: { cdb: { value: brl(500), cost: brl(500), pledged: false } } });
  await userEvent.click(screen.getByRole('button', { name: 'Regra: Sua carteira' }));
  const texto = document.body.textContent ?? '';
  expect(texto).not.toContain('só com a conta positiva');
  expect(texto).toContain('conta negativa');
});
