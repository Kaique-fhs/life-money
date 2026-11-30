import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { brl } from '../../engine/money';
import type { YearReport } from '../../engine/types';
import { startGame } from '../../engine/year';
import { Topico } from '../components/Topico';
import { ViradaDoAno } from './ViradaDoAno';

const estado = { ...startGame('Ana', '👩', 1), cash: brl(100), happiness: 150 };

const completo: YearReport = {
  age: 17,
  money: [{ label: 'Salário', amount: brl(1000) }, { label: 'Aluguel', amount: -brl(400) }],
  happiness: [{ label: 'Lazer', delta: -7 }],
  health: [{ label: 'Descanso', delta: 2 }],
  events: [],
  inicio: { cash: brl(100), netWorth: brl(500), happiness: 100, health: 80 },
  fim: { cash: brl(700), netWorth: brl(900), happiness: 93, health: 82 },
  investimentos: [
    { id: 'nuvra', nome: 'Nuvra', antes: brl(100), depois: brl(112), retorno: 0.12 },
    { id: 'bitnova', nome: 'Bitnova', antes: brl(50), depois: 0, retorno: -1 },
  ],
  marcos: [
    { icone: '🎓', texto: 'Você começou Computação.', tom: 'bom', grupo: 'carreira' },
    { icone: '💍', texto: 'Você se casou!', tom: 'bom', grupo: 'familia' },
  ],
};

const antigo: YearReport = {
  age: 17, money: [{ label: 'Salário', amount: brl(1000) }], happiness: [{ label: 'Lazer', delta: 3 }], health: [], events: [],
};

it('Topico abre e fecha por clique e por teclado, com aria-expanded e aria-controls', async () => {
  render(<Topico icone="💰" titulo="Dinheiro" resumo="Conta +R$ 1,00">detalhe aqui</Topico>);
  const b = screen.getByRole('button', { name: /Dinheiro/ });
  expect(b).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText('detalhe aqui')).toBeNull();
  expect(screen.getByText('Conta +R$ 1,00')).toBeInTheDocument();
  await userEvent.click(b);
  expect(b).toHaveAttribute('aria-expanded', 'true');
  expect(document.getElementById(b.getAttribute('aria-controls')!)).toHaveTextContent('detalhe aqui');
  b.focus();
  await userEvent.keyboard('{Enter}');
  expect(b).toHaveAttribute('aria-expanded', 'false');
  await userEvent.keyboard(' ');
  expect(b).toHaveAttribute('aria-expanded', 'true');
});

it('Topico respeita abertoInicial', () => {
  render(<Topico icone="📈" titulo="Investimentos" resumo="x" abertoInicial>detalhe</Topico>);
  expect(screen.getByText('detalhe')).toBeInTheDocument();
});

it('mostra o título com a idade nova, os destaques e os tópicos', () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  expect(screen.getByRole('dialog', { name: '🎉 Você fez 18 anos' })).toBeInTheDocument();
  const dest = screen.getByRole('region', { name: 'Destaques do ano' });
  expect(within(dest).getByText('📈 Nuvra rendeu +12% — deu certo!')).toBeInTheDocument();
  expect(screen.getByText('📜 O que você fez nos 17 anos')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Investimentos/ })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: /Dinheiro/ })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('button', { name: /Carreira e estudo/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Família/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Felicidade e saúde/ })).toBeInTheDocument();
});

it('investimentos: antes → depois com selos e total do ano', () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  expect(screen.getByText('no total −R$ 38,00')).toBeInTheDocument();
  expect(screen.getByText('+12%')).toHaveClass('selo-bom');
  expect(screen.getByText('−100%')).toHaveClass('selo-ruim');
  expect(screen.getByText('Nuvra')).toBeInTheDocument();
  expect(screen.getByText('R$ 100,00 → R$ 112,00')).toBeInTheDocument();
  expect(screen.getByText('R$ 50,00 → R$ 0,00')).toBeInTheDocument();
});

it('ano sem investimento mostra o aviso', () => {
  render(<ViradaDoAno report={{ ...completo, investimentos: [] }} state={estado} onClose={() => {}} />);
  expect(screen.getByText('Você não tinha investimentos')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Investimentos/ })).toHaveTextContent('Sem investimentos');
});

it('dinheiro: saldo do ano pela soma das linhas, conta A → B e linhas entrou/saiu', async () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  const b = screen.getByRole('button', { name: /Dinheiro/ });
  expect(b).toHaveTextContent('Saldo do ano +R$ 600,00');
  await userEvent.click(b);
  expect(screen.getByText('Conta: R$ 100,00 → R$ 700,00')).toBeInTheDocument();
  expect(screen.getByText('Entrou')).toBeInTheDocument();
  expect(screen.getByText('Saiu')).toBeInTheDocument();
  expect(screen.getByText('Salário')).toBeInTheDocument();
  expect(screen.getByText('Aluguel')).toBeInTheDocument();
});

it('dinheiro: saldo negativo mesmo com a conta igual no retrato (abertura do ano nas linhas)', async () => {
  const r: YearReport = { ...completo, money: [{ label: 'Custos', amount: -brl(1954) }], inicio: { ...completo.inicio!, cash: brl(1546) }, fim: { ...completo.fim!, cash: brl(1546) } };
  render(<ViradaDoAno report={r} state={estado} onClose={() => {}} />);
  const b = screen.getByRole('button', { name: /Dinheiro/ });
  expect(b).toHaveTextContent('Saldo do ano −R$ 1.954,00');
  await userEvent.click(b);
  expect(screen.getByText('Conta: R$ 3.500,00 → R$ 1.546,00')).toBeInTheDocument();
});

it('próximo ano: já na abertura mostra o total, as saídas e a conta agora', async () => {
  const s = { ...estado, cash: brl(1546), currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(36000) }, { label: 'Aluguel anual', amount: -brl(12000) }] };
  render(<ViradaDoAno report={completo} state={s} onClose={() => {}} />);
  expect(screen.getByText('Já na abertura dos 18 anos')).toBeInTheDocument();
  expect(screen.getByText('Conta agora')).toBeInTheDocument();
  expect(screen.getByText('R$ 1.546,00')).toBeInTheDocument();
  const b = screen.getByRole('button', { name: /Abertura do ano/ });
  expect(b).toHaveTextContent('+R$ 24.000,00');
  await userEvent.click(b);
  expect(screen.getByText('Entrou')).toBeInTheDocument();
  expect(screen.getByText('Saiu')).toBeInTheDocument();
  expect(screen.getByText('Salário líquido (CLT)')).toBeInTheDocument();
  expect(screen.getByText('Aluguel anual')).toBeInTheDocument();
});

it('manchetes usam a classe manchete, sem colidir com numero destaque', () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  const dest = screen.getByRole('region', { name: 'Destaques do ano' });
  expect(dest.querySelector('.manchete')).not.toBeNull();
  expect(dest.querySelector('.destaque')).toBeNull();
});

it('não há botão Fechar duplicado; só Começar', () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
});

it('ícone do ativo por tipo na lista', () => {
  render(<ViradaDoAno report={{ ...completo, investimentos: [{ id: 'cdb', nome: 'CDB', antes: 1, depois: 2, retorno: 1 }, { id: 'bitnova', nome: 'Bitnova', antes: 1, depois: 2, retorno: 1 }] }} state={estado} onClose={() => {}} />);
  expect(screen.getByText('🏦')).toBeInTheDocument();
  expect(screen.getByText('🪙')).toBeInTheDocument();
});

it('carreira e família listam os marcos do grupo', async () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: /Carreira e estudo/ }));
  expect(screen.getAllByText('Você começou Computação.').length).toBeGreaterThan(0);
  await userEvent.click(screen.getByRole('button', { name: /Família/ }));
  expect(screen.getAllByText('Você se casou!').length).toBeGreaterThan(0);
});

it('felicidade e saúde: resumo e linhas', async () => {
  render(<ViradaDoAno report={completo} state={estado} onClose={() => {}} />);
  const b = screen.getByRole('button', { name: /Felicidade e saúde/ });
  expect(b).toHaveTextContent('Felicidade −7 · Saúde +2');
  await userEvent.click(b);
  expect(screen.getByText('Lazer')).toBeInTheDocument();
  expect(screen.getByText('Descanso')).toBeInTheDocument();
});

it('relatório antigo: modo simples, sem investimentos, destaques, carreira nem família', async () => {
  render(<ViradaDoAno report={antigo} state={estado} onClose={() => {}} />);
  expect(screen.queryByRole('region', { name: 'Destaques do ano' })).toBeNull();
  expect(screen.queryByRole('button', { name: /Investimentos/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Carreira e estudo/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Família/ })).toBeNull();
  const b = screen.getByRole('button', { name: /Dinheiro/ });
  expect(b).toHaveTextContent('+R$ 1.000,00');
  await userEvent.click(b);
  expect(screen.getByText('Salário')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Felicidade e saúde/ })).toHaveTextContent('Felicidade +3 · Saúde 0');
});

it('próximo ano: quadradinhos e avisos', () => {
  const s = { ...estado, cash: -brl(10) };
  render(<ViradaDoAno report={completo} state={s} onClose={() => {}} />);
  expect(screen.getByText('⏭ Nos 18 anos')).toBeInTheDocument();
  const n = screen.getByRole('group', { name: 'Próximo ano' });
  expect(within(n).getByText('Economia')).toBeInTheDocument();
  expect(within(n).getByText('Curso')).toBeInTheDocument();
  expect(within(n).getByText('Sem curso')).toBeInTheDocument();
  expect(within(n).getByText('Parcelas no ano')).toBeInTheDocument();
  expect(within(n).getByText('Salário por mês')).toBeInTheDocument();
  expect(screen.getByText('Sua conta está negativa: haverá juros do cheque especial.')).toBeInTheDocument();
});

it('o botão Começar chama onClose', async () => {
  const onClose = vi.fn();
  render(<ViradaDoAno report={completo} state={estado} onClose={onClose} />);
  await userEvent.click(screen.getByRole('button', { name: 'Começar os 18 anos' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
