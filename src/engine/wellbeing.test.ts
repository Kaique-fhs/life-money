import { describe, expect, it } from 'vitest';
import { ALUGUEL, ENVELHECIMENTO, GASTO_MEDICO, SEM_CARRO, SEM_MORADIA } from '../config/wellbeing';
import { LAZER } from '../config/lifestyle';
import { brl } from './money';
import { fixedRng } from './rng';
import { newGame } from './state';
import type { GameState } from './types';
import { clampHappiness, clampHealth, extraBonus, happinessLines, healthLines, naturalDeathChance, nextStreaks, previewHappiness } from './wellbeing';

describe('wellbeing', () => {
  it('extras com retorno decrescente', () => {
    expect(extraBonus(3, 0)).toBe(3); expect(extraBonus(3, 1)).toBe(2); expect(extraBonus(3, 5)).toBe(1); expect(extraBonus(0, 0)).toBe(0);
  });
  it('18 anos, com os pais, sem nada: só falta lazer', () => {
    expect(happinessLines(newGame('A', 'x', 1), 0, 0)).toEqual([{ label: 'Sem lazer no ano', delta: -5 }]);
  });
  it('25 anos, com os pais, sem carro e sem lazer', () => {
    const s = { ...newGame('A', 'x', 1), age: 25 };
    expect(happinessLines(s, 0, 0)).toEqual([
      { label: 'Sem carro', delta: SEM_CARRO }, { label: 'Mora com os pais', delta: SEM_MORADIA }, { label: 'Sem lazer no ano', delta: -5 },
    ]);
  });
  it('aluguel gera a penalidade de aluguel', () => {
    const s = { ...newGame('A', 'x', 1), housing: { kind: 'aluguel', tier: 'padrao' } } as GameState;
    expect(happinessLines(s, 0, 0)).toContainEqual({ label: 'Mora de aluguel', delta: ALUGUEL });
  });
  it('estresse por parcelas e conta negativa', () => {
    const s = { ...newGame('A', 'x', 1), cash: -100, leisureThisYear: ['restaurantes'] } as GameState;
    const lines = happinessLines(s, 40000, 100000);
    expect(lines).toContainEqual({ label: 'Parcelas acima de 30% da renda', delta: -3 });
    expect(lines).toContainEqual({ label: 'Conta no negativo', delta: -5 });
    expect(lines).toContainEqual({ label: 'Restaurantes e saídas', delta: LAZER.restaurantes.felicidade });
  });
  it('parcelas exatamente em 30% não estressam', () => {
    expect(happinessLines(newGame('A', 'x', 1), 30000, 100000).map((l) => l.label)).not.toContain('Parcelas acima de 30% da renda');
  });
  it('extras de carro, casa e assinatura com streak, na ordem', () => {
    const s = {
      ...newGame('A', 'x', 1),
      age: 30,
      car: { tier: 'medio', value: 1 },
      housing: { kind: 'propria', tier: 'premium', value: 1, cost: 1 },
      subscriptions: { academia: true, streaming: false, delivery: false, clube: true },
      leisureThisYear: ['viagem_nacional'],
      streaks: { 'car:medio': 1, 'house:premium': 4, 'sub:academia': 10, 'leisure:viagem_nacional': 2 },
    } as GameState;
    expect(happinessLines(s, 0, 0)).toEqual([
      { label: 'Viagem nacional', delta: LAZER.viagem_nacional.felicidade - 2 },
      { label: 'Carro médio', delta: 2 },
      { label: 'Casa própria premium', delta: 2 },
      { label: 'Academia', delta: 1 },
      { label: 'Clube', delta: 3 },
    ]);
  });
  it('rótulos de luxo e tiers sem extra', () => {
    const lux = { ...newGame('A', 'x', 1), car: { tier: 'luxo', value: 1 }, housing: { kind: 'propria', tier: 'luxo', value: 1, cost: 1 }, leisureThisYear: ['restaurantes'] } as GameState;
    expect(happinessLines(lux, 0, 0).map((l) => l.label)).toEqual(['Restaurantes e saídas', 'Carro de luxo', 'Casa própria de luxo']);
    const low = { ...newGame('A', 'x', 1), car: { tier: 'popular', value: 1 }, housing: { kind: 'propria', tier: 'economica', value: 1, cost: 1 }, leisureThisYear: ['restaurantes'] } as GameState;
    expect(happinessLines(low, 0, 0).map((l) => l.label)).toEqual(['Restaurantes e saídas']);
  });
  it('saúde baixa aplica só a mais grave', () => {
    const base = { ...newGame('A', 'x', 1), leisureThisYear: ['restaurantes'] } as GameState;
    expect(happinessLines({ ...base, health: 45 }, 0, 0)).toContainEqual({ label: 'Saúde baixa', delta: -5 });
    expect(happinessLines({ ...base, health: 20 }, 0, 0)).toContainEqual({ label: 'Saúde baixa', delta: -10 });
    expect(happinessLines({ ...base, health: 50 }, 0, 0).map((l) => l.label)).not.toContain('Saúde baixa');
  });
  it('saúde por idade e academia', () => {
    const s = { ...newGame('A', 'x', 1), age: 45, subscriptions: { academia: true, streaming: false, delivery: false, clube: false } };
    expect(healthLines(s, fixedRng([0.5])).lines).toEqual([{ label: 'Idade', delta: ENVELHECIMENTO[1].delta }, { label: 'Academia', delta: 3 }]);
  });
  it('saúde: faixas de idade e lazer', () => {
    const s = { ...newGame('A', 'x', 1), leisureThisYear: ['restaurantes'] } as GameState;
    expect(healthLines(s, fixedRng([0.5])).lines).toEqual([{ label: 'Idade', delta: ENVELHECIMENTO[0].delta }, { label: 'Lazer', delta: 1 }]);
    expect(healthLines({ ...s, age: 70 }, fixedRng([0.5])).lines[0]).toEqual({ label: 'Idade', delta: ENVELHECIMENTO[2].delta });
  });
  it('envelhecimento: limites de idade são inclusivos', () => {
    const idade = (age: number) => healthLines({ ...newGame('A', 'x', 1), age }, fixedRng([0.5])).lines[0];
    const [ate40, ate60, depois] = ENVELHECIMENTO.map((f) => f.delta);
    expect(idade(40)).toEqual({ label: 'Idade', delta: ate40 });
    expect(idade(41)).toEqual({ label: 'Idade', delta: ate60 });
    expect(idade(60)).toEqual({ label: 'Idade', delta: ate60 });
    expect(idade(61)).toEqual({ label: 'Idade', delta: depois });
  });
  it('gasto médico com saúde baixa', () => {
    expect(healthLines({ ...newGame('A', 'x', 1), health: 40 }, fixedRng([0.5])).medicalCost).toBe((GASTO_MEDICO.min + GASTO_MEDICO.max) / 2);
  });
  it('gasto médico escala com a inflação e é zero com saúde boa', () => {
    expect(healthLines({ ...newGame('A', 'x', 1), health: 40, priceIndex: 2 }, fixedRng([0.5])).medicalCost).toBe(GASTO_MEDICO.min + GASTO_MEDICO.max);
    expect(healthLines(newGame('A', 'x', 1), fixedRng([0.5])).medicalCost).toBe(0);
  });
  it('chance de morte natural', () => {
    expect(naturalDeathChance(59, 50)).toBe(0);
    expect(naturalDeathChance(60, 50)).toBeCloseTo(0.01);
    expect(naturalDeathChance(68, 100)).toBeCloseTo(0.01);
    expect(naturalDeathChance(200, 0)).toBe(1);
  });
  it('nextStreaks incrementa ativos e remove os demais', () => {
    const s = {
      ...newGame('A', 'x', 1),
      car: { tier: 'medio', value: 1 },
      housing: { kind: 'propria', tier: 'padrao', value: 1, cost: 1 },
      subscriptions: { academia: true, streaming: false, delivery: false, clube: false },
      leisureThisYear: ['restaurantes'],
      streaks: { 'car:medio': 2, 'car:luxo': 5, 'sub:academia': 1, 'sub:clube': 4, 'leisure:viagem_nacional': 3 },
    } as GameState;
    expect(nextStreaks(s)).toEqual({ 'car:medio': 3, 'house:padrao': 1, 'sub:academia': 2, 'leisure:restaurantes': 1 });
  });
  it('clamps e preview', () => {
    expect(clampHappiness(-3)).toBe(0); expect(clampHappiness(250)).toBe(200); expect(clampHealth(120)).toBe(100); expect(clampHealth(-1)).toBe(0);
    expect(previewHappiness(newGame('A', 'x', 1), 0, 0)).toBe(95);
    expect(previewHappiness({ ...newGame('A', 'x', 1), happiness: 2 }, 0, 0)).toBe(0);
  });

  it('rotativo tira 5 de felicidade', () => {
    const s = newGame('A', 'x', 1);
    expect(happinessLines(s, 0, 0)).not.toContainEqual({ label: 'Rotativo do cartão', delta: -5 });
    const r = { ...s, bank: { ...s.bank, revolving: brl(100) } };
    expect(happinessLines(r, 0, 0)).toContainEqual({ label: 'Rotativo do cartão', delta: -5 });
  });
});
