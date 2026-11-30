import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IMPREVISTOS } from '../../config/events';
import { SEGURO_VIDA_COBERTURA } from '../../config/insurance';
import { COLECIONADOR_MULT, OPORTUNIDADES } from '../../config/opportunities';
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

const abrir = (assunto: RegExp) => userEvent.click(screen.getByRole('button', { name: assunto }));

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

it('Recusar e Ver imprevistos são secundários; Aceitar é principal', () => {
  renderWithGame(<Eventos onCatalogo={() => {}} />, comCartoes([oportunidade]));
  expect(screen.getByRole('button', { name: 'Recusar (✕)' })).toHaveClass('btn', 'btn-sec');
  expect(screen.getByRole('button', { name: 'Ver imprevistos possíveis' })).toHaveClass('btn', 'btn-sec');
  expect(screen.getByRole('button', { name: 'Aceitar (+)' })).not.toHaveClass('btn-sec');
});

it('liga o plano de saúde e o preço aparece', async () => {
  renderWithGame(<Vida />, comRenda(brl(100000)));
  await abrir(/^Seguros/);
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

// formatBRL usa espaço não separável: compara com espaços normais.
const plano = (t: string): string => t.replace(/\s/g, ' ');

const oport = (id: EventCard['opportunity']): EventCard => ({ id: `1-${id}`, kind: 'oportunidade', title: id!, text: 'x', opportunity: id, resolved: false });

it('cartões de oportunidade mostram custo e ganho lidos da config', () => {
  const s = comRenda(brl(100000));
  renderWithGame(
    <Eventos onCatalogo={() => {}} />,
    comCartoes([oport('hackathon'), oport('colecionador'), oport('freela'), oport('viagem_promocao')], s),
  );
  expect(screen.getByText(`Custo: ${formatBRL(price(OPORTUNIDADES.hackathon.custo!, s))}`)).toBeInTheDocument();
  expect(screen.getByText(/1º lugar: R\$\s?20\.000,00 \(5%\); 2º lugar: R\$\s?10\.000,00 \(5%\); 3º lugar: R\$\s?5\.000,00 \(10%\)/)).toBeInTheDocument();
  const mult = (n: number): string => n.toLocaleString('pt-BR');
  expect(screen.getByText(`Vendido sozinho em 3 anos por ${mult(COLECIONADOR_MULT[0])}× a ${mult(COLECIONADOR_MULT[1])}× o preço pago.`)).toBeInTheDocument();
  expect(screen.getByText('Sem custo')).toBeInTheDocument();
  expect(screen.getByText(/Ganho de R\$\s?2\.000,00 a R\$\s?8\.000,00; felicidade −2\./)).toBeInTheDocument();
  // Colecionador (R$ 3.000) e viagem (metade de R$ 6.000) custam o mesmo.
  expect(screen.getAllByText(`Custo: ${formatBRL(price(300000, s))}`)).toHaveLength(2);
  expect(screen.queryByText(/Custo: R\$\s?0,00/)).toBeNull();
});

it('seguro mostra o estado em texto, sem cobrar ao ligar', async () => {
  const s = comRenda(brl(100000));
  renderWithGame(<Vida />, s);
  await abrir(/^Seguros/);
  expect(screen.getByRole('button', { name: 'Plano de saúde: Não contratado' })).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(screen.getByRole('button', { name: /Plano de saúde/ }));
  expect(screen.getByRole('button', { name: 'Plano de saúde: Contratado' })).toHaveAttribute('aria-pressed', 'true');
});

it('regra dos seguros traz os números da config', async () => {
  renderWithGame(<Vida />, comRenda(brl(100000)));
  await abrir(/^Seguros/);
  await userEvent.click(screen.getByRole('button', { name: 'Regra: Seguros' }));
  expect(screen.getByText(/Vale a partir do próximo ano/)).toHaveTextContent(/paga 50%.*pago só 10%|você paga só 10%/);
});

it('moradia mostra o aluguel reajustado', async () => {
  const s = comRenda(brl(100000));
  const alugando = { ...s, housing: { kind: 'aluguel', tier: 'padrao' }, events: { ...s.events, rentFactor: 1.5 } } as GameState;
  renderWithGame(<Vida />, alugando);
  await abrir(/^Moradia/);
  expect(screen.getByText(/Seu aluguel: .*\/mês \(reajustado\)/)).toBeInTheDocument();
});

it('catálogo usa price quando há jogo em andamento', () => {
  const s = { ...comRenda(brl(100000)), priceIndex: 2 };
  renderWithGame(<ImprevistosPossiveis onClose={() => {}} />, s);
  const linha = screen.getByText('Celular quebrado').closest('tr') as HTMLElement;
  const [min, max] = IMPREVISTOS.find((d) => d.id === 'celular')!.custo!;
  expect(plano(linha.textContent!)).toContain(plano(`custo de ${formatBRL(price(min, s))} a ${formatBRL(price(max, s))}`));
  expect(linha.closest('table')).toHaveClass('tabela');
});
