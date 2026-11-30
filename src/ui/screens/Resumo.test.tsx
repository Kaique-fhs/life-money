import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../engine/money';
import type { GameState } from '../../engine/types';
import { comRenda } from '../../engine/testFixtures';
import { startGame } from '../../engine/year';
import { renderWithGame } from '../testUtils';
import { Resumo } from './Resumo';

it('Resumo mostra diário e botão de fim do ano', () => {
  renderWithGame(<Resumo />, startGame('Ana', '👩', 1));
  expect(screen.getByText(/Você tem 17 anos/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' })).toBeInTheDocument();
});

it('diário mostra só os 30 mais recentes, do mais novo para o mais antigo', () => {
  const s: GameState = {
    ...startGame('Ana', '👩', 1),
    log: Array.from({ length: 35 }, (_, i) => ({ age: 18 + i, text: `fato ${i}` })),
  };
  renderWithGame(<Resumo />, s);
  const itens = within(screen.getByRole('list', { name: 'Diário' })).getAllByRole('listitem').map((li) => li.textContent ?? '');
  expect(itens).toHaveLength(30);
  expect(itens[0]).toContain('fato 34');
  expect(itens[0]).toContain('52 anos');
  expect(itens[29]).toContain('fato 5');
  expect(screen.queryByText(/fato 4$/)).toBeNull();
});

it('prévia mostra aviso quando a felicidade prevista fica abaixo de 50', () => {
  renderWithGame(<Resumo />, { ...startGame('Ana', '👩', 1), happiness: 40 });
  expect(screen.getByText('Prévia do fim do ano')).toBeInTheDocument();
  expect(screen.getByText('Sua felicidade vai ficar abaixo de 50. Faça algum lazer ou cuide das necessidades.')).toBeInTheDocument();
});

it('prévia sem aviso quando a felicidade prevista é >= 50', () => {
  renderWithGame(<Resumo />, { ...startGame('Ana', '👩', 1), happiness: 150 });
  expect(screen.queryByText(/abaixo de 50/)).toBeNull();
});

it('clicar em fim do ano abre a virada do ano', async () => {
  renderWithGame(<Resumo />, { ...startGame('Ana', '👩', 1), cash: brl(10000) });
  await userEvent.click(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' }));
  expect(screen.getByText('🎉 Você fez 18 anos')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Felicidade e saúde/ }));
  expect(screen.getByText('Sem lazer no ano')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Começar os 18 anos' }));
  expect(screen.queryByText('🎉 Você fez 18 anos')).toBeNull();
});

const AVISO_NEGATIVA = 'Conta negativa: você pagará juros do cheque especial (151,8% ao ano).';
const AVISO_FALENCIA = 'Risco de falência: com os juros, sua conta fecha o ano em -R$ 5.036,34, além do limite de R$ 2.500,00, e seus bens não cobrem a diferença. Pague dívidas, venda bens ou corte gastos antes de fechar o ano.';

it('prévia avisa risco de falência quando a conta, com os juros, passa do limite', () => {
  renderWithGame(<Resumo />, comRenda(-brl(2000)));
  expect(screen.getByText(AVISO_FALENCIA)).toBeInTheDocument();
  expect(screen.queryByText(AVISO_NEGATIVA)).toBeNull();
});

it('prévia avisa só de juros quando a conta negativa cabe no limite mesmo com os juros, e mostra o limite', () => {
  renderWithGame(<Resumo />, comRenda(-brl(500)));
  expect(screen.getByText(AVISO_NEGATIVA)).toBeInTheDocument();
  expect(screen.queryByText(/Risco de falência/)).toBeNull();
  expect(screen.queryByText(/Venda forçada/)).toBeNull();
  expect(screen.getByText(/Limite do cheque especial/).closest('div')).toHaveTextContent('R$ 2.500,00');
  expect(screen.getByText(/Saldo depois dos juros/)).toBeInTheDocument();
});

it('prévia avisa venda forçada quando há carro para cobrir', () => {
  const s = { ...comRenda(-brl(2000)), car: { tier: 'popular' as const, value: brl(75000) } };
  renderWithGame(<Resumo />, s);
  expect(screen.getByText(/Venda forçada: com os juros/)).toBeInTheDocument();
  expect(screen.queryByText(/Risco de falência/)).toBeNull();
});

it('prévia sem aviso de conta com saldo positivo', () => {
  renderWithGame(<Resumo />, comRenda(brl(1000)));
  expect(screen.queryByText(/Risco de falência/)).toBeNull();
  expect(screen.queryByText(/Conta negativa/)).toBeNull();
  expect(screen.queryByText(/Cartão: o que não for pago/)).toBeNull();
});

it('aposentado vê a retirada segura na prévia', () => {
  const s = {
    ...comRenda(brl(1000)),
    retired: true,
    investments: { cdb: { value: brl(1000000), cost: brl(1000000), pledged: false } },
  };
  renderWithGame(<Resumo />, s);
  expect(screen.getByText('Aposentado: vive de rendimentos. Retirada segura de 4% ao ano: R$ 40.000,00.')).toBeInTheDocument();
});

it('mostra o cartão Economia do ano com IPCA, Selic e fase', () => {
  renderWithGame(<Resumo />, comRenda(brl(1000)));
  expect(screen.getByText('Economia do ano')).toBeInTheDocument();
  expect(screen.getByText(/Fase/)).toBeInTheDocument();
});

it('prévia com venda forçada e investimentos diz que o banco vende investimentos e bens', () => {
  const s = {
    ...comRenda(-brl(2000)),
    investments: { cdb: { value: brl(100000), cost: brl(100000), pledged: false } },
  };
  renderWithGame(<Resumo />, s);
  expect(screen.getByText(/O banco vai vender seus investimentos e bens\./)).toBeInTheDocument();
  expect(screen.queryByText(/vender seu carro ou sua casa/)).toBeNull();
});
