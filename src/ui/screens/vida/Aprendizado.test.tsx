import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../../engine/money';
import type { GameState } from '../../../engine/types';
import { startGame } from '../../../engine/year';
import { renderWithGame } from '../../testUtils';
import { Aprendizado } from './Aprendizado';

const professor = (experience: number, extra: Partial<GameState['career']> = {}): GameState => {
  const s = startGame('Ana', '👩', 1);
  return { ...s, cash: brl(100000), career: { ...s.career, current: 'professor', job: 'full', experience, graduated: ['licenciatura'], ...extra } };
};
const no = (nome: string) => screen.getByRole('group', { name: nome });

describe('Aprendizado (árvore de capacitação)', () => {
  it('sem experiência tudo bloqueado, com o motivo', () => {
    renderWithGame(<Aprendizado />, professor(0));
    expect(within(no('Curso online')).getByText('🔒 Bloqueado')).toBeInTheDocument();
    expect(within(no('Curso online')).getByText('Precisa de 1 ano de experiência na carreira (você tem 0).')).toBeInTheDocument();
    expect(within(no('Pós-graduação')).getByText('Precisa concluir Curso online antes.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fazer/ })).not.toBeInTheDocument();
  });
  it('fazer o curso online marca feito e libera a pós', async () => {
    renderWithGame(<Aprendizado />, professor(3));
    await userEvent.click(screen.getByRole('button', { name: 'Fazer Curso online' }));
    expect(within(no('Curso online')).getByText('✓ Feito')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fazer Curso online' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fazer Pós-graduação' }));
    expect(within(no('Pós-graduação')).getByText('⏳ Em andamento')).toBeInTheDocument();
    expect(within(no('MBA')).getByText('Precisa concluir Pós-graduação antes.')).toBeInTheDocument();
  });
});
