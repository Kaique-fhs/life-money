import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Child, GameState } from '../../engine/types';
import { startGame } from '../../engine/year';
import { renderWithGame } from '../testUtils';
import { Carreiras } from '../screens/Carreiras';
import { Painel } from './Painel';
import { BarraTempo } from './Tempo';

const filho = (name: string): Child => ({ name, age: 5, school: 'publica', college: 'publica', withEx: false });
const novo = (): GameState => startGame('Ana', '👩', 1);
const sobrecarregado = (): GameState => {
  const b = novo();
  return {
    ...b, age: 30,
    career: { ...b.career, current: 'professor', job: 'full', study: { courseId: 'licenciatura', mode: 'publica', fies: false, partTime: true, yearsDone: 0, yearsTotal: 6 } },
    subscriptions: { ...b.subscriptions, academia: true },
    family: { ...b.family, children: [filho('A'), filho('B'), filho('C')] },
  };
};

describe('chip de tempo no Painel', () => {
  it('jogo novo mostra o livre e abre o detalhe com o ensino médio', async () => {
    renderWithGame(<Painel />, novo());
    await userEvent.click(screen.getByRole('button', { name: '⏳ Livre 59 h/sem' }));
    const dlg = screen.getByRole('dialog', { name: 'Seu tempo' });
    expect(within(dlg).getByText('Ensino médio')).toBeInTheDocument();
    expect(within(dlg).getAllByText(/25 h/).length).toBeGreaterThan(0);
  });

  it('livre negativo nunca aparece com sinal de menos: mostra 0 h e alerta', async () => {
    renderWithGame(<Painel />, sobrecarregado());
    await userEvent.click(screen.getByRole('button', { name: '⏳ Livre 0 h/sem' }));
    const dlg = screen.getByRole('dialog');
    expect(dlg).toHaveTextContent('Sem tempo livre.');
    expect(dlg).not.toHaveTextContent('−');
    expect(dlg).toHaveTextContent('Sobram 0 h por semana');
  });

  it('livre entre 0 e 9 avisa que é pouco', async () => {
    const b = novo();
    const s: GameState = { ...b, age: 30, career: { ...b.career, current: 'professor', job: 'full' }, family: { ...b.family, children: [filho('A'), filho('B'), filho('C')] }, subscriptions: { ...b.subscriptions, academia: true } };
    renderWithGame(<Painel />, s);
    await userEvent.click(screen.getByRole('button', { name: /^⏳ Livre/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Pouco tempo livre.');
  });
});

describe('BarraTempo', () => {
  it('fatias com rótulo e horas escritos; sem Livre quando negativo', () => {
    renderWithGame(<BarraTempo />, sobrecarregado());
    const barra = screen.getByRole('img', { name: /Distribuição das horas/ });
    expect(barra).toHaveTextContent('Trabalho 44 h');
    expect(barra).toHaveTextContent('Estudo 20 h');
    expect(barra).toHaveTextContent('Família 30 h');
    expect(barra).toHaveTextContent('Lazer 4 h');
    expect(barra).not.toHaveTextContent(/Livre/);
    expect(barra).not.toHaveTextContent('−');
  });

  it('jogo novo mostra Livre 59 h', () => {
    renderWithGame(<BarraTempo />, novo());
    expect(screen.getByRole('img', { name: /Distribuição das horas/ })).toHaveTextContent('Livre 59 h');
  });
});

describe('tempo na carreira', () => {
  it('a barra aparece no topo de Carreira e estudo', () => {
    renderWithGame(<Carreiras />, novo());
    expect(screen.getByRole('img', { name: /Distribuição das horas/ })).toBeInTheDocument();
  });

  it('empregos mostram as horas semanais: 20 h/sem aos 17, 44 h/sem adulto', () => {
    const { unmount } = renderWithGame(<Carreiras />, novo());
    expect(within(screen.getByRole('group', { name: /Sem formação/ })).getByText('20 h/sem')).toBeInTheDocument();
    unmount();
    renderWithGame(<Carreiras />, { ...novo(), age: 25 });
    expect(within(screen.getByRole('group', { name: /Sem formação/ })).getByText('44 h/sem')).toBeInTheDocument();
  });

  it('o cursinho mostra +12 h/sem', async () => {
    renderWithGame(<Carreiras />, novo());
    await userEvent.click(screen.getByRole('tab', { name: /Estudo/ }));
    expect(screen.getByText('+12 h/sem')).toBeInTheDocument();
  });
});
