import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { brl } from './money';
import { projectedFree, timeBudget } from './tempo';
import { endYear, startGame } from './year';
import type { Child, GameState } from './types';

const filho = (name: string, age = 5): Child => ({ name, age, school: 'publica', college: 'publica', withEx: false });
const parceiro = { name: 'P', job: 'x', monthlyNet: 0, stage: 'casado' as const, yearsTogether: 1, regime: null, netWorthAtMarriage: 0 };
const base = (): GameState => ({ ...startGame('A', 'x', 1), age: 30, cash: brl(1000000) });
const estudoMeio = { courseId: 'licenciatura' as const, mode: 'publica' as const, fies: false, partTime: true, yearsDone: 0, yearsTotal: 6 };
const com = (s: GameState, extra: Partial<GameState>): GameState => ({ ...s, ...extra });
const filhos = (n: number): Child[] => Array.from({ length: n }, (_, i) => filho(`F${i}`));

describe('guarda de tempo em applyAction', () => {
  it('recusa TAKE_JOB integral com estudo meio período e 3 filhos, sem mudar o estado', () => {
    const b = base();
    const s = com(b, { career: { ...b.career, study: estudoMeio }, family: { ...b.family, children: filhos(5) } });
    // 20 estudo + 50 filhos = 70 => livre 14; com estudo meio período o emprego é meio período (20 h) e não cabe
    const r = applyAction(s, { type: 'TAKE_JOB', career: 'sem_formacao' });
    expect(r).toEqual({ ok: false, error: 'Sem tempo: isso ocupa 20 h/sem e você tem 14 h livres. Libere tempo antes (lazer, assinaturas, emprego ou estudo).' });
  });

  it('aceita quando cabe', () => {
    const b = base();
    const s = com(b, { career: { ...b.career, study: estudoMeio } });
    expect(applyAction(s, { type: 'TAKE_JOB', career: 'sem_formacao' }).ok).toBe(true);
  });

  it('ENROLL_PRIVATE recusada quando o curso futuro não cabe', () => {
    const b = base();
    const s = com(b, { family: { ...b.family, partner: parceiro, children: filhos(4) }, subscriptions: { ...b.subscriptions, academia: true, clube: true } });
    // 5 + 40 + 4 + 3 = 52 => livre 32; graduação integral (40 h) não cabe
    const r = applyAction(s, { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: false, partTime: false });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/^Sem tempo: isso ocupa 40 h\/sem e você tem 32 h livres\./);
  });

  it('emprego integral + parceiro + 2 filhos aceita matrícula integral (o emprego sai ao abrir o ano)', () => {
    const b = base();
    const s = com(b, { career: { ...b.career, job: 'full', current: 'sem_formacao' }, family: { ...b.family, partner: parceiro, children: filhos(2) } });
    // hoje: 44+5+20 = 69; projetado: 40+5+20 = 65
    expect(applyAction(s, { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: false, partTime: false }).ok).toBe(true);
  });

  it('projectedFree conta a matrícula pendente como graduação', () => {
    const b = base();
    const s = com(b, { career: { ...b.career, pendingStudy: estudoMeio } });
    expect(timeBudget(s).livre).toBe(84);
    expect(projectedFree(s)).toBe(44); // estudo 20 + emprego meio período 20 que o openYear cria
  });

  it('projectedFree: pendência integral tira o emprego; meio período conta o emprego como meio período', () => {
    const b = base();
    const emprego = { ...b.career, job: 'full' as const, current: 'sem_formacao' as const };
    expect(projectedFree(com(b, { career: { ...emprego, pendingStudy: { ...estudoMeio, partTime: false } } }))).toBe(84 - 40);
    expect(projectedFree(com(b, { career: { ...emprego, pendingStudy: estudoMeio } }))).toBe(84 - 20 - 20);
  });

  it('DO_LEISURE e TOGGLE_SUBSCRIPTION ligando recusados sem tempo; desligar sempre permitido', () => {
    const b = base();
    const cheio = com(b, { career: { ...b.career, job: 'full', current: 'sem_formacao' }, family: { ...b.family, children: filhos(4) } }); // 44+40 = 84, livre 0
    expect(timeBudget(cheio).livre).toBe(0);
    const lazer = applyAction(cheio, { type: 'DO_LEISURE', id: 'restaurantes' });
    expect(lazer).toEqual({ ok: false, error: 'Sem tempo: isso ocupa 3 h/sem e você tem 0 h livres. Libere tempo antes (lazer, assinaturas, emprego ou estudo).' });
    expect(applyAction(cheio, { type: 'TOGGLE_SUBSCRIPTION', id: 'academia' }).ok).toBe(false);
    const estourado = com(cheio, { subscriptions: { ...cheio.subscriptions, academia: true } });
    const des = applyAction(estourado, { type: 'TOGGLE_SUBSCRIPTION', id: 'academia' });
    expect(des.ok && des.state.subscriptions.academia).toBe(false);
  });

  it('TRY_CHILD on recusado com menos de 10 h; off permitido', () => {
    const b = base();
    const s = com(b, { career: { ...b.career, job: 'full', current: 'sem_formacao' }, family: { ...b.family, partner: parceiro, children: filhos(3), tryingChild: false }, subscriptions: { ...b.subscriptions, academia: true } });
    // 44 + 5 + 30 + 4 = 83 => livre 1
    expect(applyAction(s, { type: 'TRY_CHILD', on: true })).toEqual({ ok: false, error: 'Sem tempo para um filho: ele ocupa 10 h/sem e você tem 1 h livres.' });
    const sobra = com(s, { family: { ...s.family, children: filhos(2) } }); // livre 11
    expect(applyAction(sobra, { type: 'TRY_CHILD', on: true }).ok).toBe(true);
    const tentando = com(s, { family: { ...s.family, tryingChild: true } });
    expect(applyAction(tentando, { type: 'TRY_CHILD', on: false }).ok).toBe(true);
  });
});

describe('ajuste no fim do ano', () => {
  const sobrecarregado = (): GameState => {
    const b = base();
    return com(b, {
      career: { ...b.career, job: 'full', current: 'sem_formacao' },
      family: { ...b.family, partner: parceiro, children: filhos(3), tryingChild: true },
      subscriptions: { ...b.subscriptions, academia: true, clube: true },
    }); // 44+5+30+4+3 = 86 => -2
  };

  it('corta o clube primeiro e para quando o livre volta a >= 0', () => {
    const b = sobrecarregado();
    const r = endYear(com(b, { family: { ...b.family, tryingChild: false } })); // sem sorteio de nascimento
    expect(r.gameOver).toBeNull();
    expect(r.subscriptions.clube).toBe(false);
    expect(r.subscriptions.academia).toBe(true);
    expect(r.log.map((l) => l.text)).toContain('Sem tempo: o clube foi cancelado.');
    expect(timeBudget(r).livre).toBeGreaterThanOrEqual(0);
  });

  it('corta na ordem clube, academia, tentar filho, emprego', () => {
    const b = sobrecarregado();
    const s = com(b, { family: { ...b.family, children: filhos(6) } }); // 44+5+60+7 = 116 => livre -32, ainda negativo depois de todos os cortes
    const r = endYear(s);
    const texts = r.log.map((l) => l.text).filter((t) => t.startsWith('Sem tempo'));
    expect(texts.slice(0, 4)).toEqual([
      'Sem tempo: o clube foi cancelado.',
      'Sem tempo: a academia foi cancelada.',
      'Sem tempo: você parou de tentar ter filho.',
      'Sem tempo: o emprego passou a meio período.',
    ]);
    expect(texts[4]).toBe('Sem tempo: você deixou o emprego.');
    expect(r.career.job).toBe('none');
    expect(r.family.tryingChild).toBe(false);
  });

  it('se ainda estourar depois do meio período, deixa o emprego', () => {
    const b = sobrecarregado();
    const s = com(b, { family: { ...b.family, children: filhos(9), tryingChild: false }, subscriptions: { ...b.subscriptions, academia: false, clube: false } });
    // 5 + 90 = 95 + emprego 44 => -55; meio período 20 => -31; ainda negativo
    const r = endYear(s);
    const texts = r.log.map((l) => l.text).filter((x) => x.startsWith('Sem tempo'));
    expect(texts).toEqual(['Sem tempo: o emprego passou a meio período.', 'Sem tempo: você deixou o emprego.']);
    expect(r.career.job).toBe('none');
  });

  it('aos 18 sem tempo mantém meio período e registra', () => {
    const b = base();
    const s = com(b, {
      age: 17,
      career: { ...b.career, job: 'part', current: 'sem_formacao' },
      family: { ...b.family, children: filhos(5) }, // 50 + 20 = 70; com +24 = 94 > 84
    });
    const r = endYear(s);
    expect(r.career.job).toBe('part');
    expect(r.log.map((l) => l.text)).toContain('Você fez 18 anos, mas não tem tempo para o emprego em tempo integral.');
  });

  it('aos 18 com tempo passa a integral', () => {
    const b = base();
    const r = endYear(com(b, { age: 17, career: { ...b.career, job: 'part', current: 'sem_formacao' } }));
    expect(r.career.job).toBe('full');
  });
});
