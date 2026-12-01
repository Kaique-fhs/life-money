import { BOOTCAMP_REQUER, QUALIFICACOES } from '../config/careers';
import type { GameState, QualificationId } from './types';

// Árvore de capacitação (ADR-005).
export const NOME_QUALIFICACAO: Record<QualificationId, string> = {
  curso_online: 'Curso online', pos: 'Pós-graduação', mba: 'MBA',
};
export const ORDEM_QUALIFICACOES: QualificationId[] = ['curso_online', 'pos', 'mba'];

export type EstadoNo = 'feito' | 'andamento' | 'disponivel' | 'bloqueado';

const emAndamento = (s: GameState, id: QualificationId) => s.career.qualificationsInProgress.some((q) => q.id === id);

// Comprada (cada uma só uma vez). Em save antigo, a que está em andamento também conta.
export const qualificacaoFeita = (s: GameState, id: QualificationId): boolean =>
  (s.career.qualificacoesFeitas ?? []).includes(id) || emAndamento(s, id);

const concluida = (s: GameState, id: QualificationId) => qualificacaoFeita(s, id) && !emAndamento(s, id);
const temDiploma = (s: GameState) => s.career.graduated.some((c) => c !== 'bootcamp');
const anos = (n: number) => `${n} ${n === 1 ? 'ano' : 'anos'}`;

// Primeiro requisito que falta, ou null quando dá para comprar.
export function faltaParaQualificacao(s: GameState, id: QualificationId): string | null {
  if (s.career.job !== 'full' || s.career.current === null) return 'Você precisa estar trabalhando na sua carreira.';
  if (qualificacaoFeita(s, id)) return `Você já fez ${NOME_QUALIFICACAO[id]}.`;
  const q = QUALIFICACOES[id];
  if (q.requer && !concluida(s, q.requer)) return `Precisa concluir ${NOME_QUALIFICACAO[q.requer]} antes.`;
  if (q.diploma && !temDiploma(s)) return 'Precisa de um diploma de graduação.';
  if (s.career.experience < q.experiencia) {
    return `Precisa de ${anos(q.experiencia)} de experiência na carreira (você tem ${s.career.experience}).`;
  }
  return null;
}

export function estadoQualificacao(s: GameState, id: QualificationId): EstadoNo {
  if (emAndamento(s, id)) return 'andamento';
  if (qualificacaoFeita(s, id)) return 'feito';
  return faltaParaQualificacao(s, id) === null ? 'disponivel' : 'bloqueado';
}

export function faltaParaBootcamp(s: GameState): string | null {
  return concluida(s, BOOTCAMP_REQUER) ? null : `Precisa concluir ${NOME_QUALIFICACAO[BOOTCAMP_REQUER]} antes.`;
}
