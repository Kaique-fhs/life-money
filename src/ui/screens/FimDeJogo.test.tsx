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

it('fim de jogo mostra a idade da independência e o gráfico', () => {
  const s = {
    ...base('morte', 70),
    fiAge: 52,
    netWorthHistory: [{ age: 18, value: 0 }, { age: 40, value: 100000 }, { age: 69, value: 900000 }],
    log: Array.from({ length: 12 }, (_, i) => ({ age: 18 + i, text: `fato ${i}` })),
  };
  renderWithGame(<FimDeJogo />, s);
  expect(screen.getByText('Independência financeira')).toBeInTheDocument();
  expect(screen.getByText('52 anos')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Patrimônio ao longo da vida' })).toBeInTheDocument();
  expect(screen.getByText(/fato 11/)).toBeInTheDocument();
  expect(screen.getByText(/fato 2$/)).toBeInTheDocument();
  expect(screen.queryByText(/fato 1$/)).toBeNull();
});

it('fim de jogo sem independência diz Não atingida', () => {
  renderWithGame(<FimDeJogo />, base('morte', 70));
  expect(screen.getByText('Não atingida')).toBeInTheDocument();
});

it('tela final mostra a família', () => {
  const s = base('morte', 70);
  const filho = { name: 'Leo', age: 10, school: 'publica' as const, college: 'publica' as const, withEx: false };
  renderWithGame(<FimDeJogo />, {
    ...s,
    family: {
      ...s.family,
      partner: { name: 'Ana', job: 'analista', monthlyNet: 650000, stage: 'casado', yearsTogether: 3, regime: 'comunhao', netWorthAtMarriage: 0 },
      children: [filho, { ...filho, name: 'Bia' }],
    },
  });
  expect(screen.getByText('Casado com Ana')).toBeInTheDocument();
  expect(screen.getByText('2 filho(s)')).toBeInTheDocument();
});
