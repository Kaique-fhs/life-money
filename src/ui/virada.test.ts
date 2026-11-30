import { expect, it } from 'vitest';
import { brl } from '../engine/money';
import { startGame } from '../engine/year';
import type { GameState, Marco, ResultadoAtivo, YearReport } from '../engine/types';
import { destaques, iconeAtivo, proximoAno } from './virada';

const base: YearReport = { age: 17, money: [], happiness: [], health: [], events: [] };
const ativo = (id: ResultadoAtivo['id'], nome: string, antes: number, depois: number, retorno: number): ResultadoAtivo => ({ id, nome, antes, depois, retorno });
const marco = (texto: string, tom: Marco['tom']): Marco => ({ icone: '💼', texto, tom, grupo: 'carreira' });
const retrato = (happiness: number, health: number) => ({ cash: 0, netWorth: 0, happiness, health });

it('destaques: relatório antigo, sem campos novos, não tem destaques', () => {
  expect(destaques(base)).toEqual([]);
});

it('destaques: maior ganho e maior perda em R$ vêm antes dos marcos', () => {
  const r: YearReport = {
    ...base,
    investimentos: [
      ativo('nuvra', 'Nuvra', brl(100), brl(112), 0.12),
      ativo('vitalis', 'Vitalis', brl(1000), brl(1100), 0.1),
      ativo('bitnova', 'Bitnova', brl(500), brl(400), -0.2),
      ativo('cdb', 'CDB', brl(100), brl(99), -0.01),
    ],
    marcos: [marco('Você se casou!', 'bom')],
  };
  expect(destaques(r)).toEqual([
    { texto: '📈 Vitalis rendeu +10% — deu certo!', tom: 'bom' },
    { texto: '🪙 Bitnova caiu 20% — deu errado.', tom: 'ruim' },
    { texto: 'Você se casou!', tom: 'bom' },
  ]);
});

it('destaques: ativo que virou pó aparece como perda; neutros ficam de fora', () => {
  const r: YearReport = {
    ...base,
    investimentos: [ativo('lumacoin', 'Lumacoin', brl(50), 0, -1)],
    marcos: [marco('Nota do ENEM: 600.', 'neutro')],
  };
  expect(destaques(r)).toEqual([{ texto: '🪙 Lumacoin caiu 100% — deu errado.', tom: 'ruim' }]);
});

it('destaques: felicidade e saúde só com variação de 5 ou mais', () => {
  const r: YearReport = { ...base, inicio: retrato(100, 80), fim: retrato(93, 84), marcos: [] };
  expect(destaques(r)).toEqual([{ texto: '😊 Felicidade caiu 7.', tom: 'ruim' }]);
  const s: YearReport = { ...base, inicio: retrato(100, 80), fim: retrato(104, 85), marcos: [] };
  expect(destaques(s)).toEqual([{ texto: '❤️ Saúde subiu 5.', tom: 'bom' }]);
});

it('destaques: no máximo 4, na ordem de prioridade', () => {
  const r: YearReport = {
    ...base,
    investimentos: [ativo('nuvra', 'Nuvra', 100, 200, 1), ativo('cdb', 'CDB', 100, 50, -0.5)],
    marcos: [marco('A', 'bom'), marco('B', 'ruim'), marco('C', 'bom')],
    inicio: retrato(100, 80), fim: retrato(50, 80),
  };
  const d = destaques(r);
  expect(d).toHaveLength(4);
  expect(d.map((x) => x.texto)).toEqual(['📈 Nuvra rendeu +100% — deu certo!', '🏦 CDB caiu 50% — deu errado.', 'A', 'B']);
});

const jogo = (): GameState => startGame('Ana', '👩', 1);

it('proximoAno: sem curso e sem dívida', () => {
  const s = { ...jogo(), cash: brl(100), happiness: 150, currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(36000) }] };
  const p = proximoAno(s);
  expect(p.curso).toBe('Sem curso');
  expect(p.parcelas).toBe(0);
  expect(p.salarioMes).toBe(brl(3000));
  expect(p.economia).toMatch(/^IPCA .* · Selic .* · (Normal|Crise|Euforia)$/);
  expect(p.avisos).toEqual([]);
});

it('proximoAno: curso em andamento, parcela, conta negativa e felicidade baixa geram avisos', () => {
  const s: GameState = {
    ...jogo(), cash: -brl(10), happiness: 55,
    career: { ...jogo().career, study: { courseId: 'computacao', mode: 'publica', fies: false, partTime: false, yearsDone: 1, yearsTotal: 4 } },
    debts: [{ id: 'd', kind: 'pessoal', label: 'x', principal: brl(1000), annualRate: 0.1, yearsLeft: 2, annualPayment: brl(500), carencia: false, system: 'price' }],
  };
  const p = proximoAno(s);
  expect(p.curso).toBe('Computação 1/4');
  expect(p.parcelas).toBeGreaterThan(0);
  expect(p.avisos).toEqual([
    'As parcelas saem da conta na abertura do ano.',
    'Sua conta está negativa: haverá juros do cheque especial.',
    'Felicidade perto do esgotamento: faça lazer.',
  ]);
});

it('iconeAtivo: um ícone por classe do catálogo', () => {
  expect(iconeAtivo('cdb')).toBe('🏦');
  expect(iconeAtivo('nuvra')).toBe('📈');
  expect(iconeAtivo('fii_logos')).toBe('🏢');
  expect(iconeAtivo('bitnova')).toBe('🪙');
  expect(iconeAtivo('ouro')).toBe('🥇');
});

it('proximoAno: abertura do ano novo soma currentYear, lista as maiores saídas (até 5) e traz a conta agora', () => {
  const saidas = [1, 2, 3, 4, 5, 6].map((n) => ({ label: `Custo ${n}`, amount: -brl(n * 100) }));
  const s = { ...jogo(), cash: brl(1546), currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(36000) }, ...saidas] };
  const p = proximoAno(s);
  expect(p.abertura.total).toBe(brl(36000) - brl(2100));
  expect(p.abertura.linhas.map((l) => l.label)).toEqual(['Custo 6', 'Custo 5', 'Custo 4', 'Custo 3', 'Custo 2']);
  expect(p.abertura.entradas).toEqual([{ label: 'Salário líquido (CLT)', amount: brl(36000) }]);
  expect(p.contaAgora).toBe(brl(1546));
});
