import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SAVE_KEY } from '../../storage/save';
import { renderWithGame } from '../testUtils';
import { NovoJogo } from './NovoJogo';

beforeEach(() => localStorage.clear());

it('Começar fica desabilitado sem nome', async () => {
  renderWithGame(<NovoJogo />, null);
  const botao = screen.getByRole('button', { name: 'Começar' });
  expect(botao).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Nome'), '   ');
  expect(botao).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Nome'), 'Bia');
  expect(botao).toBeEnabled();
});

it('limita o nome a 20 caracteres', async () => {
  renderWithGame(<NovoJogo />, null);
  await userEvent.type(screen.getByLabelText('Nome'), 'a'.repeat(30));
  expect(screen.getByLabelText('Nome')).toHaveValue('a'.repeat(20));
});

it('oferece 8 avatares e grava o escolhido', async () => {
  renderWithGame(<NovoJogo />, null);
  expect(screen.getAllByRole('radio')).toHaveLength(8);
  await userEvent.click(screen.getByRole('radio', { name: '👨🏿' }));
  await userEvent.type(screen.getByLabelText('Nome'), 'Beto');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  expect(JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}').player.avatar).toBe('👨🏿');
});
