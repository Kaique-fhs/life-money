import { vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addEntry, type RankingEntry } from '../../storage/rankings';
import { Rankings } from './Rankings';

const e = (o: Partial<RankingEntry>): RankingEntry => ({
  id: 'x', name: 'Ana', avatar: '👩', career: 'sem_formacao', yearsLived: 10, finalAge: 28,
  peakNetWorth: 100000, fiAge: null, reason: 'morte', date: '2026-01-01T00:00:00.000Z', ...o,
});

beforeEach(() => localStorage.clear());

it('Rankings vazios mostram mensagem', async () => {
  render(<Rankings onClose={() => {}} />);
  await userEvent.click(screen.getByRole('tab', { name: 'Independência' }));
  expect(screen.getByText('Ninguém atingiu a independência financeira ainda.', { exact: false })).toBeInTheDocument();
});

it('aba inicial é Por profissão e mostra a carreira escolhida', async () => {
  addEntry(e({ id: '1', name: 'Zeca', career: 'medico', yearsLived: 40, finalAge: 58 }));
  addEntry(e({ id: '2', name: 'Lia', career: 'sem_formacao', date: '2026-01-02T00:00:00.000Z' }));
  render(<Rankings onClose={() => {}} />);
  expect(screen.getByRole('tab', { name: 'Por profissão', selected: true })).toBeInTheDocument();
  expect(screen.getAllByText('Lia')).toHaveLength(2);
  expect(screen.getAllByText('Zeca')).toHaveLength(1);
  await userEvent.selectOptions(screen.getByLabelText('Profissão'), 'medico');
  expect(screen.getAllByText('Zeca')).toHaveLength(2);
  expect(screen.getAllByText('Lia')).toHaveLength(1);
  expect(screen.getByText('58')).toBeInTheDocument();
});

it('Maior patrimônio e Independência listam entradas', async () => {
  addEntry(e({ id: '1', name: 'Rica', peakNetWorth: 500000000, fiAge: 45 }));
  render(<Rankings onClose={() => {}} />);
  await userEvent.click(screen.getByRole('tab', { name: 'Maior patrimônio' }));
  expect(screen.getAllByText('Rica').length).toBeGreaterThan(0);
  expect(screen.getByText('R$ 5.000.000,00')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Independência' }));
  expect(screen.getByText('45')).toBeInTheDocument();
  expect(screen.queryByText(/Ninguém atingiu/)).toBeNull();
});

it('mostra Últimas partidas', () => {
  addEntry(e({ id: '1', name: 'Recente' }));
  render(<Rankings onClose={() => {}} />);
  expect(screen.getByRole('heading', { name: 'Últimas partidas' })).toBeInTheDocument();
});

it('lê o armazenamento uma vez só, não a cada render', async () => {
  const spy = vi.spyOn(Storage.prototype, 'getItem');
  render(<Rankings onClose={() => {}} />);
  const antes = spy.mock.calls.length;
  await userEvent.click(screen.getByRole('tab', { name: 'Independência' }));
  await userEvent.click(screen.getByRole('tab', { name: 'Por profissão' }));
  expect(spy.mock.calls.length).toBe(antes);
  spy.mockRestore();
});

it('o painel é rotulado pela aba ativa', () => {
  render(<Rankings onClose={() => {}} />);
  const aba = screen.getByRole('tab', { name: 'Por profissão' });
  const painel = screen.getByRole('tabpanel');
  expect(aba).toHaveAttribute('aria-controls', painel.id);
  expect(painel).toHaveAttribute('aria-labelledby', aba.id);
});
