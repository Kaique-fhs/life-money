import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../engine/money';
import type { GameState } from '../../engine/types';
import { startGame } from '../../engine/year';
import { renderWithGame } from '../testUtils';
import { Carreiras } from './Carreiras';
import { Vida } from './Vida';

const comInfluenciador = (): GameState => {
  const s = startGame('Ana', '👩', 1);
  return { ...s, career: { ...s.career, current: 'influenciador', job: 'full' } };
};

it('mostra moradia atual e valores do aluguel', () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.getByText('Morando com os pais')).toBeInTheDocument();
  expect(screen.getByText(/R\$ 1\.200,00\/mês/)).toBeInTheDocument();
});

it('mostra erro de saldo ao tentar viajar sem dinheiro', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: /Viagem internacional/ }));
  expect(screen.getByText('Saldo insuficiente.')).toBeInTheDocument();
});

it('aceitar emprego sem formação', async () => {
  renderWithGame(<Carreiras />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: 'Aceitar emprego: Sem formação' }));
  expect(screen.getByText(/Trabalhando como Sem formação/)).toBeInTheDocument();
});

it('assinatura liga e desliga', async () => {
  renderWithGame(<Vida />, { ...startGame('Ana', '👩', 1), cash: brl(10000) });
  const chave = screen.getByRole('switch', { name: /Streaming/ });
  expect(chave).not.toBeChecked();
  await userEvent.click(chave);
  expect(screen.getByRole('switch', { name: /Streaming/ })).toBeChecked();
  await userEvent.click(screen.getByRole('switch', { name: /Streaming/ }));
  expect(screen.getByRole('switch', { name: /Streaming/ })).not.toBeChecked();
});

it('seção do influenciador só aparece para influenciador', () => {
  const { unmount } = renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.queryByRole('button', { name: /Comprar equipamento/ })).not.toBeInTheDocument();
  unmount();
  renderWithGame(<Vida />, comInfluenciador());
  expect(screen.getByRole('button', { name: /Comprar equipamento/ })).toBeInTheDocument();
  expect(screen.getByText(/Chance de viralizar: 5%/)).toBeInTheDocument();
});

it('prestar vestibular grava o vestibular pendente', async () => {
  renderWithGame(<Carreiras />, startGame('Ana', '👩', 1));
  expect(screen.queryByText(/Vestibular de Licenciatura neste ano/)).not.toBeInTheDocument();
  await userEvent.click(screen.getAllByRole('button', { name: 'Prestar vestibular' })[0]);
  expect(screen.getByText(/Vestibular de Licenciatura neste ano/)).toBeInTheDocument();
});

it('Vida abre as carreiras num modal', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: 'Ver carreiras' }));
  expect(screen.getByRole('dialog', { name: 'Carreiras' })).toBeInTheDocument();
});
