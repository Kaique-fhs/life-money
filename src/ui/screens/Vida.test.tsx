import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ALUGUEL_MENSAL, CARRO_PRECO, CUSTO_VIDA_SOZINHO_MENSAL, TRANSPORTE_PUBLICO_MENSAL } from '../../config/lifestyle';
import { brl, formatBRL } from '../../engine/money';
import type { GameState } from '../../engine/types';
import { comRenda } from '../../engine/testFixtures';
import { startGame } from '../../engine/year';
import { renderWithGame } from '../testUtils';
import { Painel } from '../components/Painel';
import { Carreiras } from './Carreiras';
import { Vida } from './Vida';

const comInfluenciador = (): GameState => {
  const s = startGame('Ana', '👩', 1);
  return { ...s, career: { ...s.career, current: 'influenciador', job: 'full' } };
};

it('mostra moradia atual e valores do aluguel', () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.getByText('Morando com os pais')).toBeInTheDocument();
  const aluguel = `${formatBRL(ALUGUEL_MENSAL.economica)}/mês`;
  expect(screen.getByText((_, el) => el?.tagName === 'SPAN' && !!el.textContent?.includes(aluguel))).toBeInTheDocument();
});

it('mostra erro de saldo ao tentar viajar sem dinheiro', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: /Viagem internacional/ }));
  expect(screen.getByText('Saldo insuficiente.')).toBeInTheDocument();
});

it('aceitar emprego sem formação', async () => {
  renderWithGame(<Carreiras />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: 'Aceitar emprego: Sem formação' }));
  expect(screen.getByText(/Trabalhando como Sem formação/)).toBeInTheDocument();
});

it('assinatura liga e desliga', async () => {
  renderWithGame(<Vida />, { ...startGame('Ana', '👩', 1), cash: brl(10000) });
  const chave = screen.getByRole('switch', { name: /Streaming/ });
  expect(chave).not.toBeChecked();
  await userEvent.click(chave);
  expect(screen.getByRole('switch', { name: /Streaming/ })).toBeChecked();
  await userEvent.click(screen.getByRole('switch', { name: /Streaming/ }));
  expect(screen.getByRole('switch', { name: /Streaming/ })).not.toBeChecked();
});

it('seção do influenciador só aparece para influenciador', () => {
  const { unmount } = renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.queryByRole('button', { name: /Comprar equipamento/ })).not.toBeInTheDocument();
  unmount();
  renderWithGame(<Vida />, comInfluenciador());
  expect(screen.getByRole('button', { name: /Comprar equipamento/ })).toBeInTheDocument();
  expect(screen.getByText(/Chance de viralizar: 5%/)).toBeInTheDocument();
});

it('prestar vestibular grava o vestibular pendente', async () => {
  renderWithGame(<Carreiras />, startGame('Ana', '👩', 1));
  expect(screen.queryByText(/Vestibular de Licenciatura neste ano/)).not.toBeInTheDocument();
  await userEvent.click(screen.getAllByRole('button', { name: 'Prestar vestibular' })[0]);
  expect(screen.getByText(/Vestibular de Licenciatura neste ano/)).toBeInTheDocument();
});

it('Vida abre as carreiras num modal', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: 'Ver carreiras' }));
  expect(screen.getByRole('dialog', { name: 'Carreiras' })).toBeInTheDocument();
});

it('aluguel mostra o custo mensal total de sair da casa dos pais', () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  // aluguel + custo de vida + transporte público
  const total = ALUGUEL_MENSAL.economica + CUSTO_VIDA_SOZINHO_MENSAL + TRANSPORTE_PUBLICO_MENSAL;
  expect(screen.getByText(/Aluguel econômica/)).toHaveTextContent(`${formatBRL(total)}/mês no total`);
});

it('com carro o custo total de sair não inclui transporte público', () => {
  const s = startGame('Ana', '👩', 1);
  renderWithGame(<Vida />, { ...s, car: { tier: 'popular', value: CARRO_PRECO.popular } });
  expect(screen.getByText(/Aluguel econômica/)).toHaveTextContent(`${formatBRL(ALUGUEL_MENSAL.economica + CUSTO_VIDA_SOZINHO_MENSAL)}/mês no total`);
});

it('Vida mostra o limite do cheque especial', () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.getByText(/Limite do cheque especial/)).toHaveTextContent('R$ 0,00');
});

it('curso particular mostra a mensalidade anual e alerta quando passa da renda líquida anual', async () => {
  renderWithGame(<Carreiras />, startGame('Ana', '👩', 1));
  const alertas = screen.getAllByText(/Atenção: a mensalidade anual de R\$ 18\.000,00/);
  expect(alertas.length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Mensalidade anual: R\$ 18\.000,00/).length).toBeGreaterThan(0);
  const antes = screen.getAllByText(/Atenção: a mensalidade anual/).length;
  await userEvent.click(screen.getAllByRole('checkbox', { name: /Usar FIES/ })[0]);
  expect(screen.getAllByText(/Atenção: a mensalidade anual/).length).toBe(antes - 1);
});

it('sem alerta quando a renda líquida anual cobre a mensalidade', () => {
  const s = startGame('Ana', '👩', 1);
  renderWithGame(<Carreiras />, { ...s, currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(500000) }] });
  expect(screen.queryByText(/Atenção: a mensalidade anual/)).toBeNull();
});

it('paga lazer com cartão', async () => {
  renderWithGame(<><Painel /><Vida /></>, comRenda(brl(1000)));
  const disponivel = () => screen.getByText(/Cartão disponível/).textContent;
  const antes = disponivel();
  expect(screen.getByRole('button', { name: 'Pagar com conta' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByRole('button', { name: 'Pagar com cartão' }));
  expect(screen.getByRole('button', { name: 'Pagar com cartão' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByRole('button', { name: /Restaurantes/ }));
  expect(disponivel()).not.toBe(antes);
  expect(screen.getByText('Conta').nextSibling).toHaveTextContent('R$ 1.000,00');
});

it('vender casa pela Vida', async () => {
  const s = {
    ...comRenda(brl(1000)),
    housing: { kind: 'propria' as const, tier: 'padrao' as const, value: brl(300000), cost: brl(300000) },
  };
  renderWithGame(<><Vida /><Painel /></>, s);
  expect(screen.getByText(/Casa própria/)).toBeInTheDocument();
  expect(screen.getByText(/corretagem de 6%/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Vender casa' }));
  expect(screen.getByText('Morando com os pais')).toBeInTheDocument();
});

it('carreira mostra Aposentado quando aposentado', () => {
  renderWithGame(<Carreiras />, { ...startGame('Ana', '👩', 1), retired: true });
  expect(screen.getByText('Aposentado')).toBeInTheDocument();
});
