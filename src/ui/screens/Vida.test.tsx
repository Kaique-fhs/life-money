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

const abrir = (assunto: RegExp) => userEvent.click(screen.getByRole('button', { name: assunto }));

beforeEach(() => localStorage.clear());

const comInfluenciador = (): GameState => {
  const s = startGame('Ana', '👩', 1);
  return { ...s, career: { ...s.career, current: 'influenciador', job: 'full' } };
};

it('mostra moradia atual e valores do aluguel', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await abrir(/^Moradia/);
  expect(screen.getByText('Morando com os pais')).toBeInTheDocument();
  const aluguel = `${formatBRL(ALUGUEL_MENSAL.economica)}/mês`;
  expect(screen.getByText((_, el) => el?.tagName === 'SPAN' && !!el.textContent?.includes(aluguel))).toBeInTheDocument();
});

it('mostra erro de saldo ao tentar viajar sem dinheiro', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await abrir(/^Lazer do ano/);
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
  await abrir(/^Assinaturas/);
  const chave = screen.getByRole('switch', { name: /Streaming/ });
  expect(chave).not.toBeChecked();
  await userEvent.click(chave);
  expect(screen.getByRole('switch', { name: /Streaming/ })).toBeChecked();
  expect(screen.getByText(/Provisionado para o fim do ano: R\$\s*600,00/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('switch', { name: /Streaming/ }));
  expect(screen.getByRole('switch', { name: /Streaming/ })).not.toBeChecked();
});

it('seção do influenciador só aparece para influenciador', async () => {
  const { unmount } = renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await abrir(/^Carreira/);
  expect(screen.queryByRole('button', { name: /Comprar equipamento/ })).not.toBeInTheDocument();
  unmount();
  renderWithGame(<Vida />, comInfluenciador());
  await abrir(/^Carreira/);
  expect(screen.getByRole('button', { name: /Comprar equipamento/ })).toBeInTheDocument();
  expect(screen.getByText(/Chance de viralizar: 5%/)).toBeInTheDocument();
});

it('Vida abre as carreiras pelo atalho e volta para a grade', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await abrir(/^Carreira/);
  expect(screen.getByRole('button', { name: 'Aceitar emprego: Sem formação' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '← Vida' }));
  expect(screen.getByRole('navigation', { name: 'Vida' })).toBeInTheDocument();
});

it('a grade tem Carreira e Estudo separados, e Ver em Estudo abre o Estudo', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.getByRole('button', { name: /^Carreira/ })).toHaveTextContent('Sem emprego');
  expect(screen.getByRole('button', { name: /^Estudo/ })).toHaveTextContent('Sem curso');
  expect(screen.queryByRole('button', { name: /Carreira e estudo/ })).not.toBeInTheDocument();
  await abrir(/^Carreira/);
  await userEvent.click(screen.getAllByRole('button', { name: 'Ver em Estudo' })[0]);
  expect(screen.getByRole('checkbox', { name: 'Fazer cursinho' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Aceitar emprego: Sem formação' })).not.toBeInTheDocument();
});

it('aluguel mostra o custo mensal total de sair da casa dos pais', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await abrir(/^Moradia/);
  // aluguel + custo de vida + transporte público
  const total = ALUGUEL_MENSAL.economica + CUSTO_VIDA_SOZINHO_MENSAL + TRANSPORTE_PUBLICO_MENSAL;
  expect(screen.getByRole('group', { name: 'Aluguel econômica' })).toHaveTextContent(`${formatBRL(total)}/mês no total`);
});

it('com carro o custo total de sair não inclui transporte público', async () => {
  const s = startGame('Ana', '👩', 1);
  renderWithGame(<Vida />, { ...s, car: { tier: 'popular', value: CARRO_PRECO.popular } });
  await abrir(/^Moradia/);
  expect(screen.getByRole('group', { name: 'Aluguel econômica' })).toHaveTextContent(`${formatBRL(ALUGUEL_MENSAL.economica + CUSTO_VIDA_SOZINHO_MENSAL)}/mês no total`);
});

it('Vida mostra o limite do cheque especial', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await abrir(/^Moradia/);
  expect(screen.getByText(/Limite do cheque especial/)).toHaveTextContent('R$ 0,00');
});

it('curso particular mostra a mensalidade anual e alerta quando passa da renda líquida anual', async () => {
  renderWithGame(<Carreiras foco="estudo" />, startGame('Ana', '👩', 1));
  const alertas = screen.getAllByText(/Atenção: a mensalidade anual de R\$ 18\.000,00/);
  expect(alertas.length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Mensalidade anual: R\$ 18\.000,00/).length).toBeGreaterThan(0);
  const antes = screen.getAllByText(/Atenção: a mensalidade anual/).length;
  expect(screen.getAllByRole('checkbox', { name: /Usar FIES/ })[0]).toBeDisabled();
  expect(screen.getAllByText(/Atenção: a mensalidade anual/).length).toBe(antes);
});

it('sem alerta quando a renda líquida anual cobre a mensalidade', async () => {
  const s = startGame('Ana', '👩', 1);
  renderWithGame(<Carreiras foco="estudo" />, { ...s, currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(500000) }] });
  expect(screen.getByText(/Licenciatura · /)).toBeInTheDocument();
  expect(screen.queryByText(/Atenção: a mensalidade anual/)).toBeNull();
});

it('paga lazer com cartão', async () => {
  renderWithGame(<><Painel /><Vida /></>, comRenda(brl(1000)));
  await abrir(/^Lazer do ano/);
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
  await abrir(/^Moradia/);
  expect(screen.getByText(/Casa própria/)).toBeInTheDocument();
  expect(screen.getByText(/corretagem de 6%/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Vender casa' }));
  expect(screen.getByText('Morando com os pais')).toBeInTheDocument();
});

it('carreira mostra Aposentado quando aposentado', () => {
  renderWithGame(<Carreiras />, { ...startGame('Ana', '👩', 1), retired: true });
  expect(screen.getByText('Aposentado')).toBeInTheDocument();
});
