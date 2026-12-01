import { describe, expect, it } from 'vitest';
import { estadoQualificacao, faltaParaBootcamp, faltaParaQualificacao } from './arvore';
import { startGame } from './year';
import type { CourseId, GameState, QualificationId } from './types';

const comCarreira = (experience: number, extra: Partial<GameState['career']> = {}): GameState => {
  const s = startGame('A', 'x', 1);
  return { ...s, career: { ...s.career, current: 'professor', job: 'full', experience, ...extra } };
};
const feitas = (ids: QualificationId[], graduated: CourseId[] = ['licenciatura']) => ({ qualificacoesFeitas: ids, graduated });

describe('árvore de capacitação', () => {
  it('curso online pede emprego integral e 1 ano de experiência', () => {
    const s = startGame('A', 'x', 1);
    expect(faltaParaQualificacao(s, 'curso_online')).toBe('Você precisa estar trabalhando na sua carreira.');
    expect(faltaParaQualificacao(comCarreira(0), 'curso_online')).toBe('Precisa de 1 ano de experiência na carreira (você tem 0).');
    expect(faltaParaQualificacao(comCarreira(1), 'curso_online')).toBeNull();
  });
  it('pós pede curso online, diploma e 3 anos', () => {
    expect(faltaParaQualificacao(comCarreira(5, feitas([])), 'pos')).toBe('Precisa concluir Curso online antes.');
    expect(faltaParaQualificacao(comCarreira(5, feitas(['curso_online'], [])), 'pos')).toBe('Precisa de um diploma de graduação.');
    expect(faltaParaQualificacao(comCarreira(5, feitas(['curso_online'], ['bootcamp'])), 'pos')).toBe('Precisa de um diploma de graduação.');
    expect(faltaParaQualificacao(comCarreira(2, feitas(['curso_online'])), 'pos')).toBe('Precisa de 3 anos de experiência na carreira (você tem 2).');
    expect(faltaParaQualificacao(comCarreira(3, feitas(['curso_online'])), 'pos')).toBeNull();
  });
  it('MBA pede a pós concluída, não em andamento', () => {
    const andamento = comCarreira(6, { ...feitas(['curso_online', 'pos']), qualificationsInProgress: [{ id: 'pos', yearsLeft: 1, bonus: 0.1 }] });
    expect(faltaParaQualificacao(andamento, 'mba')).toBe('Precisa concluir Pós-graduação antes.');
    expect(faltaParaQualificacao(comCarreira(4, feitas(['curso_online', 'pos'])), 'mba')).toBe('Precisa de 5 anos de experiência na carreira (você tem 4).');
    expect(faltaParaQualificacao(comCarreira(5, feitas(['curso_online', 'pos'])), 'mba')).toBeNull();
  });
  it('nó já feito ou em andamento não pode repetir', () => {
    expect(faltaParaQualificacao(comCarreira(5, feitas(['curso_online'])), 'curso_online')).toBe('Você já fez Curso online.');
  });
  it('estado de cada nó', () => {
    const s = comCarreira(3, { ...feitas(['curso_online', 'pos']), qualificationsInProgress: [{ id: 'pos', yearsLeft: 1, bonus: 0.1 }] });
    expect(estadoQualificacao(s, 'curso_online')).toBe('feito');
    expect(estadoQualificacao(s, 'pos')).toBe('andamento');
    expect(estadoQualificacao(s, 'mba')).toBe('bloqueado');
    expect(estadoQualificacao(comCarreira(1), 'curso_online')).toBe('disponivel');
  });
  it('bootcamp pede o curso online antes', () => {
    expect(faltaParaBootcamp(startGame('A', 'x', 1))).toBe('Precisa concluir Curso online antes.');
    expect(faltaParaBootcamp(comCarreira(1, feitas(['curso_online'])))).toBeNull();
  });
});
