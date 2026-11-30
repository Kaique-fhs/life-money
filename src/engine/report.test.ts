import { describe, expect, it } from 'vitest';
import { brl } from './money';
import { marcosDoAno, retrato } from './report';
import { comRenda } from './testFixtures';
import type { GameState, Partner, Study } from './types';

const nada = { notaEnem: null, esgotamento: false, independencia: false };
const base = (): GameState => comRenda(brl(1000));
const estudo = (yearsDone = 0, yearsTotal = 4): Study => ({
  courseId: 'computacao', mode: 'publica', fies: false, partTime: false, yearsDone, yearsTotal,
});
const parceiro = (stage: Partner['stage']): Partner => ({
  name: 'Bia', job: 'x', monthlyNet: 0, stage, yearsTogether: 1, regime: null, netWorthAtMarriage: 0,
});
const comFamilia = (s: GameState, f: Partial<GameState['family']>): GameState => ({ ...s, family: { ...s.family, ...f } });
const comCarreira = (s: GameState, c: Partial<GameState['career']>): GameState => ({ ...s, career: { ...s.career, ...c } });

describe('retrato', () => {
  it('copia caixa, felicidade, saúde e patrimônio', () => {
    const s = base();
    const r = retrato(s);
    expect(r.cash).toBe(s.cash);
    expect(r.happiness).toBe(s.happiness);
    expect(r.health).toBe(s.health);
    expect(r.netWorth).toBeGreaterThan(0);
  });
});

describe('marcosDoAno', () => {
  it('sem mudança, sem marcos', () => {
    const s = base();
    expect(marcosDoAno(s, s, nada)).toEqual([]);
  });
  it('nota do ENEM', () => {
    const s = base();
    expect(marcosDoAno(s, s, { ...nada, notaEnem: 712 })).toEqual([
      { icone: '📝', texto: 'Sua nota no ENEM: 712.', tom: 'neutro', grupo: 'carreira' },
    ]);
  });
  it('curso começou', () => {
    const s = base();
    const d = comCarreira(s, { study: estudo() });
    expect(marcosDoAno(s, d, nada)).toEqual([
      { icone: '🎓', texto: 'Você começou Computação.', tom: 'bom', grupo: 'carreira' },
    ]);
  });
  it('matrícula para o próximo ano', () => {
    const s = base();
    const d = comCarreira(s, { pendingStudy: estudo() });
    expect(marcosDoAno(s, d, nada)).toEqual([
      { icone: '🎓', texto: 'Matrícula em Computação no próximo ano.', tom: 'bom', grupo: 'carreira' },
    ]);
  });
  it('formatura: study some e graduated ganha o curso', () => {
    const s = comCarreira(base(), { study: estudo(3), current: null, job: 'none' });
    const d = comCarreira(s, { study: null, graduated: ['computacao'], current: 'programador', job: 'full' });
    const m = marcosDoAno(s, d, nada);
    expect(m[0]).toEqual({ icone: '🎓', texto: 'Você se formou em Computação!', tom: 'bom', grupo: 'carreira' });
    expect(m[1].texto).toBe('Agora você trabalha como Programador.');
  });
  it('abandono do curso não é formatura', () => {
    const s = comCarreira(base(), { study: estudo(1) });
    const d = comCarreira(s, { study: null });
    expect(marcosDoAno(s, d, nada).some((x) => x.texto.includes('formou'))).toBe(false);
  });
  it('emprego novo e desemprego', () => {
    const s = base();
    const empregado = comCarreira(s, { current: 'professor', job: 'full' });
    expect(marcosDoAno(s, empregado, nada)).toEqual([
      { icone: '💼', texto: 'Agora você trabalha como Professor.', tom: 'bom', grupo: 'carreira' },
    ]);
    const demitido = comCarreira(empregado, { job: 'none' });
    expect(marcosDoAno(empregado, demitido, nada)).toEqual([
      { icone: '💼', texto: 'Você ficou sem emprego.', tom: 'ruim', grupo: 'carreira' },
    ]);
  });
  it('começar curso em tempo integral não vira "sem emprego"', () => {
    const s = comCarreira(base(), { current: 'professor', job: 'full' });
    const d = comCarreira(s, { job: 'none', study: estudo() });
    expect(marcosDoAno(s, d, nada).map((x) => x.texto)).toEqual(['Você começou Computação.']);
  });
  it('família: namoro, casamento, filho e divórcio', () => {
    const s = base();
    const namoro = comFamilia(s, { partner: parceiro('namoro') });
    expect(marcosDoAno(s, namoro, nada)).toEqual([
      { icone: '❤️', texto: 'Você começou a namorar Bia.', tom: 'bom', grupo: 'familia' },
    ]);
    const casado = comFamilia(s, { partner: parceiro('casado') });
    expect(marcosDoAno(namoro, casado, nada)).toEqual([
      { icone: '💍', texto: 'Você se casou!', tom: 'bom', grupo: 'familia' },
    ]);
    const filho = comFamilia(casado, {
      children: [{ name: 'Leo', age: 0, school: 'publica', college: 'publica', withEx: false }],
    });
    expect(marcosDoAno(casado, filho, nada)).toEqual([
      { icone: '👶', texto: 'Nasceu Leo!', tom: 'bom', grupo: 'familia' },
    ]);
    const divorciado = comFamilia(filho, { partner: null });
    expect(marcosDoAno(filho, divorciado, nada)).toEqual([
      { icone: '💔', texto: 'Divórcio.', tom: 'ruim', grupo: 'familia' },
    ]);
  });
  it('fim do namoro não é divórcio', () => {
    const s = comFamilia(base(), { partner: parceiro('namoro') });
    const d = comFamilia(s, { partner: null });
    expect(marcosDoAno(s, d, nada)).toEqual([]);
  });
  it('esgotamento e independência', () => {
    const s = base();
    expect(marcosDoAno(s, s, { ...nada, esgotamento: true, independencia: true })).toEqual([
      { icone: '😵', texto: 'Esgotamento: salário −30% no próximo ano.', tom: 'ruim', grupo: 'vida' },
      { icone: '🏆', texto: 'Independência financeira!', tom: 'bom', grupo: 'vida' },
    ]);
  });
});
