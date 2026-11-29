import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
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
