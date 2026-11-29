import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GameState } from '../../engine/types';
import { startGame } from '../../engine/year';
import { loadEntries } from '../../storage/rankings';
import { renderWithGame } from '../testUtils';
import { FimDeJogo } from './FimDeJogo';

const base = (reason: 'morte' | 'falencia' | 'esgotamento', age: number): GameState =>
  ({ ...startGame('Ana', '👩', 1), age, gameOver: { reason, age } }) as GameState;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

it('FimDeJogo grava ranking uma vez', () => {
  const { rerender } = renderWithGame(<FimDeJogo />, base('morte', 70));
  rerender(<FimDeJogo />);
  expect(loadEntries()).toHaveLength(1);
  expect(screen.getByText('Faleceu aos 70 anos.')).toBeInTheDocument();
});

it('não regrava ao remontar o mesmo jogo', () => {
  renderWithGame(<FimDeJogo />, base('morte', 70)).unmount();
  renderWithGame(<FimDeJogo />, base('morte', 70));
  expect(loadEntries()).toHaveLength(1);
});

it('textos dos outros motivos', () => {
  renderWithGame(<FimDeJogo />, base('falencia', 41));
  expect(screen.getByText('Faliu aos 41 anos.')).toBeInTheDocument();
});

it('esgotamento', () => {
  renderWithGame(<FimDeJogo />, base('esgotamento', 33));
  expect(screen.getByText('Esgotamento aos 33 anos.')).toBeInTheDocument();
});

it('Novo jogo abandona e Ver rankings chama o callback', async () => {
  let chamou = 0;
  renderWithGame(<FimDeJogo onShowRankings={() => { chamou++; }} />, base('morte', 70));
  await userEvent.click(screen.getByRole('button', { name: 'Ver rankings' }));
  expect(chamou).toBe(1);
  expect(screen.getByText(/Anos vividos/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Novo jogo' }));
  expect(screen.queryByRole('button', { name: 'Novo jogo' })).toBeNull();
});

it('Ver extrato do último ano abre o extrato quando há relatório', async () => {
  const report = { age: 69, money: [{ label: 'Salário', amount: 100000 }], happiness: [], health: [], events: [] };
  renderWithGame(<FimDeJogo />, { ...base('morte', 70), lastReport: report });
  await userEvent.click(screen.getByRole('button', { name: 'Ver extrato do último ano' }));
  expect(screen.getByRole('dialog', { name: 'Extrato dos 69 anos' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('sem relatório não oferece o extrato', () => {
  renderWithGame(<FimDeJogo />, base('morte', 70));
  expect(screen.queryByRole('button', { name: 'Ver extrato do último ano' })).toBeNull();
});
