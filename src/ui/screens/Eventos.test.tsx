import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SEGURO_VIDA_COBERTURA } from '../../config/insurance';
import { insuranceAnnualCost } from '../../engine/insurance';
import { brl, formatBRL } from '../../engine/money';
import { price } from '../../engine/state';
import { comRenda } from '../../engine/testFixtures';
import type { EventCard, GameState } from '../../engine/types';
import { renderWithGame } from '../testUtils';
import { Eventos } from './Eventos';
import { FimDeJogo } from './FimDeJogo';
import { ImprevistosPossiveis } from './ImprevistosPossiveis';
import { Resumo } from './Resumo';
import { Vida } from './Vida';

const comCartoes = (cards: EventCard[], base: GameState = comRenda(brl(100000))): GameState =>
  ({ ...base, events: { ...base.events, cards } });

const imprevisto: EventCard = { id: '1-1', kind: 'imprevisto', title: 'Doença', text: 'Você ficou doente.', resolved: false };
const oportunidade: EventCard = { id: '1-2', kind: 'oportunidade', title: 'Item de colecionador', text: 'Um item raro.', opportunity: 'colecionador', resolved: false };

it('mostra cartão de imprevisto e o Entendi o resolve', async () => {
  renderWithGame(<Eventos onCatalogo={() => {}} />, comCartoes([imprevisto]));
  expect(screen.getByText('Você ficou doente.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Entendi' }));
  expect(screen.queryByRole('button', { name: 'Entendi' })).toBeNull();
  expect(screen.getByText('Você ficou doente.')).toBeInTheDocument();
});

it('aceita oportunidade e o cartão some da lista de pendentes', async () => {
  renderWithGame(<Eventos onCatalogo={() => {}} />, comCartoes([oportunidade]));
  expect(screen.getByText(`Custo: ${formatBRL(price(300000, comRenda(0)))}`)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Aceitar (+)' }));
  expect(screen.queryByRole('button', { name: 'Aceitar (+)' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Recusar (✕)' })).toBeNull();
});

it('liga o plano de saúde e o preço aparece', async () => {
  renderWithGame(<Vida />, comRenda(brl(100000)));
  const s = comRenda(brl(100000));
  const item = screen.getByRole('button', { name: /Plano de saúde/ });
  expect(item).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByText(`${formatBRL(insuranceAnnualCost(s, 'saude'))}/ano`)).toBeInTheDocument();
  await userEvent.click(item);
  expect(screen.getByRole('button', { name: /Plano de saúde/ })).toHaveAttribute('aria-pressed', 'true');
});

it('catálogo lista doença com 8% e o plano de saúde como proteção', () => {
  renderWithGame(<ImprevistosPossiveis onClose={() => {}} />, null);
  const linha = screen.getByText('Doença').closest('tr') as HTMLElement;
  expect(within(linha).getByText('8%')).toBeInTheDocument();
  expect(within(linha).getByText(/Plano de saúde/)).toBeInTheDocument();
});

it('resumo avisa acontecimentos pendentes', () => {
  renderWithGame(<Resumo />, comCartoes([imprevisto, oportunidade]));
  expect(screen.getByText('Você tem 2 acontecimentos para ver na aba Eventos.')).toBeInTheDocument();
});

it('fim de jogo mostra o legado do seguro de vida', () => {
  const s = comRenda(0);
  const morto = { ...s, insurance: { ...s.insurance, vida: true }, gameOver: { reason: 'morte', age: 70 } } as GameState;
  renderWithGame(<FimDeJogo />, morto);
  expect(screen.getByText(`Legado deixado à família: ${formatBRL(price(SEGURO_VIDA_COBERTURA, s))}`)).toBeInTheDocument();
});
