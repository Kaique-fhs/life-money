import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SAVE_VERSION } from '../engine/types';
import { startGame } from '../engine/year';
import { PREFS_KEY, loadPrefs, savePrefs } from '../storage/prefs';
import { RANKINGS_KEY } from '../storage/rankings';
import { saveGame } from '../storage/save';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  savePrefs({ tutorialVisto: true });
});

it('App sem save mostra criação de personagem', () => {
  render(<App />);
  expect(screen.getByText('Life Money')).toBeInTheDocument();
  expect(screen.getByText(/Você começa com 18 anos/)).toBeInTheDocument();
});

it('criar personagem leva ao Resumo', async () => {
  render(<App />);
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  expect(screen.getByText('Ano 1 · 18 anos')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' })).toBeInTheDocument();
});

it('Menu: Novo jogo pede confirmação e abandona o jogo', async () => {
  render(<App />);
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
  await userEvent.click(screen.getByRole('button', { name: 'Novo jogo' }));
  expect(screen.getByText('Tem certeza? O jogo atual será perdido.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByText('Tem certeza? O jogo atual será perdido.')).toBeNull();
  expect(screen.getByText('Ano 1 · 18 anos')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Novo jogo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(screen.getByText(/Você começa com 18 anos/)).toBeInTheDocument();
});

it('Menu abre Rankings e Fechar volta', async () => {
  render(<App />);
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
  await userEvent.click(screen.getByRole('button', { name: 'Rankings' }));
  expect(screen.getByRole('tab', { name: 'Por profissão' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('tab', { name: 'Por profissão' })).toBeNull();
});

it('NovoJogo tem link Ver rankings', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Ver rankings' }));
  expect(screen.getByRole('tab', { name: 'Maior patrimônio' })).toBeInTheDocument();
});

async function criarPersonagem() {
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
}

it('mostra o tutorial na primeira partida e não de novo', async () => {
  localStorage.removeItem(PREFS_KEY);
  render(<App />);
  await criarPersonagem();
  expect(screen.getByRole('dialog', { name: 'Como jogar' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('dialog', { name: 'Como jogar' })).toBeNull();
  expect(loadPrefs().tutorialVisto).toBe(true);
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
  await userEvent.click(screen.getByRole('button', { name: 'Novo jogo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  await criarPersonagem();
  expect(screen.queryByRole('dialog', { name: 'Como jogar' })).toBeNull();
});

it('não abre ao carregar um save', () => {
  localStorage.removeItem(PREFS_KEY);
  saveGame(startGame('Ana', '👩', 1));
  render(<App />);
  expect(screen.getByText('Ano 1 · 18 anos')).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: 'Como jogar' })).toBeNull();
});

it('menu abre o tutorial', async () => {
  render(<App />);
  await criarPersonagem();
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
  await userEvent.click(screen.getByRole('button', { name: 'Como jogar' }));
  expect(screen.getByRole('dialog', { name: 'Como jogar' })).toBeInTheDocument();
});

it('apagar rankings pede confirmação', async () => {
  localStorage.setItem(RANKINGS_KEY, '[]');
  render(<App />);
  await criarPersonagem();
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
  await userEvent.click(screen.getByRole('button', { name: 'Configurações' }));
  expect(screen.getByText(`Versão do save: ${SAVE_VERSION}`)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Apagar rankings' }));
  expect(screen.getByText(/Todos os rankings serão apagados/)).toBeInTheDocument();
  expect(localStorage.getItem(RANKINGS_KEY)).not.toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(localStorage.getItem(RANKINGS_KEY)).not.toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Apagar rankings' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(localStorage.getItem(RANKINGS_KEY)).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Rever tutorial' }));
  expect(screen.getByRole('dialog', { name: 'Como jogar' })).toBeInTheDocument();
});
