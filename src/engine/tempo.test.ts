import { describe, expect, it } from 'vitest';
import { startGame } from './year';
import { timeBudget } from './tempo';
import type { Child, GameState } from './types';

const filho = (name: string): Child => ({ name, age: 5, school: 'publica', college: 'publica', withEx: false });
const base = (): GameState => startGame('A', 'x', 1);

describe('timeBudget', () => {
  it('jogo novo: estoque 84, ensino médio 25 h, livre 59', () => {
    const t = timeBudget(base());
    expect(t.estoque).toBe(84);
    expect(t.itens.find((i) => i.nome === 'Ensino médio')?.horas).toBe(25);
    expect(t.livre).toBe(59);
  });

  it('emprego integral + 2 filhos + parceiro + cursinho aos 30', () => {
    const b = base();
    const s: GameState = {
      ...b, age: 30,
      career: { ...b.career, current: 'professor', job: 'full', enem: { ...b.career.enem, inscrito: { cursinho: true } } },
      family: { ...b.family, partner: { name: 'P', job: 'x', monthlyNet: 0, stage: 'casado', yearsTogether: 1, regime: null, netWorthAtMarriage: 0 }, children: [filho('A'), filho('B')] },
    };
    const t = timeBudget(s);
    expect(t.usado).toBe(44 + 20 + 5 + 12);
    expect(t.livre).toBe(3);
  });

  it('sobrecarga: livre negativo e sem NaN', () => {
    const b = base();
    const s: GameState = {
      ...b, age: 30,
      career: { ...b.career, current: 'professor', job: 'full', study: { courseId: 'licenciatura', mode: 'publica', fies: false, partTime: true, yearsDone: 0, yearsTotal: 6 } },
      subscriptions: { ...b.subscriptions, academia: true },
      family: { ...b.family, children: [filho('A'), filho('B'), filho('C')] },
    };
    const t = timeBudget(s);
    expect(t.livre).toBe(84 - (44 + 20 + 30 + 4));
    expect(t.livre).toBe(-14);
    expect(Object.values(t).every((v) => typeof v !== 'number' || !Number.isNaN(v))).toBe(true);
    expect(t.itens.some((i) => i.nome === 'Graduação: Licenciatura')).toBe(true);
  });

  it('filho que mora com o ex ou maior de idade não conta; lazer entra', () => {
    const b = base();
    const s: GameState = {
      ...b, age: 30, leisureThisYear: ['restaurantes'],
      family: { ...b.family, children: [{ ...filho('A'), withEx: true }, { ...filho('B'), age: 18 }] },
    };
    const t = timeBudget(s);
    expect(t.itens.filter((i) => i.fatia === 'familia')).toHaveLength(0);
    expect(t.usado).toBe(3);
  });
});
