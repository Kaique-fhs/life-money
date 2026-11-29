import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { brl } from '../../engine/money';
import type { GameState } from '../../engine/types';
import { startGame } from '../../engine/year';
import { renderWithGame } from '../testUtils';
import { Resumo } from './Resumo';

it('Resumo mostra diário e botão de fim do ano', () => {
  renderWithGame(<Resumo />, startGame('Ana', '👩', 1));
  expect(screen.getByText(/Você fez 18 anos/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' })).toBeInTheDocument();
});

it('diário mostra só os 30 mais recentes, do mais novo para o mais antigo', () => {
  const s: GameState = {
    ...startGame('Ana', '👩', 1),
    log: Array.from({ length: 35 }, (_, i) => ({ age: 18 + i, text: `fato ${i}` })),
  };
  renderWithGame(<Resumo />, s);
  const itens = screen.getAllByRole('listitem').map((li) => li.textContent ?? '');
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

it('clicar em fim do ano abre o extrato', async () => {
  renderWithGame(<Resumo />, { ...startGame('Ana', '👩', 1), cash: brl(10000) });
  await userEvent.click(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' }));
  expect(screen.getByText('Extrato dos 18 anos')).toBeInTheDocument();
  expect(screen.getByText('Sem lazer no ano')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByText('Extrato dos 18 anos')).toBeNull();
});

const AVISO_FALENCIA = 'Risco de falência: sua conta passou do limite do cheque especial. Venda bens ou corte gastos antes de fechar o ano.';
const AVISO_NEGATIVA = 'Conta negativa: você pagará juros do cheque especial (~152% ao ano).';
const comRenda = (cash: number): GameState => {
  const s = startGame('Ana', '👩', 1);
  return { ...s, cash, currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(60000) }] };
};

it('prévia avisa risco de falência quando a conta passa do limite do cheque especial', () => {
  // sem renda o limite é 0: qualquer saldo negativo estoura
  renderWithGame(<Resumo />, { ...startGame('Ana', '👩', 1), cash: -brl(1) });
  expect(screen.getByText(AVISO_FALENCIA)).toBeInTheDocument();
  expect(screen.queryByText(AVISO_NEGATIVA)).toBeNull();
});

it('prévia avisa de juros quando a conta está negativa mas dentro do limite, e mostra o limite', () => {
  renderWithGame(<Resumo />, comRenda(-brl(1000)));
  expect(screen.getByText(AVISO_NEGATIVA)).toBeInTheDocument();
  expect(screen.queryByText(AVISO_FALENCIA)).toBeNull();
  expect(screen.getByText(/Limite do cheque especial/)).toHaveTextContent('R$ 2.500,00');
});

it('prévia sem aviso de conta com saldo positivo', () => {
  renderWithGame(<Resumo />, comRenda(brl(1000)));
  expect(screen.queryByText(AVISO_FALENCIA)).toBeNull();
  expect(screen.queryByText(AVISO_NEGATIVA)).toBeNull();
});
