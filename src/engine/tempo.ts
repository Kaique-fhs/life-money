import { ASSINATURAS, LAZER } from '../config/lifestyle';
import { IDADE_MAIORIDADE } from '../config/wellbeing';
import { TEMPO } from '../config/tempo';
import { careerName, courseName } from './careers';
import type { GameState, SubscriptionId, LeisureId } from './types';

export type FatiaTempo = 'trabalho' | 'estudo' | 'familia' | 'lazer';
export interface ItemTempo { fatia: FatiaTempo; nome: string; horas: number }

// Horas livres por semana depois de sono, necessidades e compromissos. Função pura.
export function timeBudget(s: GameState): { estoque: number; itens: ItemTempo[]; usado: number; livre: number } {
  const estoque = TEMPO.semana - TEMPO.sono - TEMPO.necessidades;
  const itens: ItemTempo[] = [];
  const { job, current, study, enem } = s.career;
  if (job !== 'none') {
    const nome = current ? careerName(current) : 'Trabalho';
    itens.push({ fatia: 'trabalho', nome: `Emprego: ${nome}`, horas: job === 'full' ? TEMPO.empregoIntegral : TEMPO.empregoMeio });
  }
  if (study) {
    itens.push({ fatia: 'estudo', nome: `Graduação: ${courseName(study.courseId)}`, horas: study.partTime ? TEMPO.estudoMeio : TEMPO.estudoIntegral });
  }
  if (s.age < IDADE_MAIORIDADE) itens.push({ fatia: 'estudo', nome: 'Ensino médio', horas: TEMPO.ensinoMedio });
  if (enem.inscrito?.cursinho) itens.push({ fatia: 'estudo', nome: 'Cursinho', horas: TEMPO.cursinho });
  if (s.family.partner) itens.push({ fatia: 'familia', nome: 'Parceiro(a)', horas: TEMPO.parceiro });
  for (const c of s.family.children) {
    if (!c.withEx && c.age < IDADE_MAIORIDADE) itens.push({ fatia: 'familia', nome: `Filho: ${c.name}`, horas: TEMPO.filho });
  }
  for (const id of Object.keys(TEMPO.assinatura) as SubscriptionId[]) {
    if (s.subscriptions[id]) itens.push({ fatia: 'lazer', nome: ASSINATURAS[id].nome, horas: TEMPO.assinatura[id] ?? 0 });
  }
  for (const id of s.leisureThisYear as LeisureId[]) {
    itens.push({ fatia: 'lazer', nome: LAZER[id].nome, horas: TEMPO.lazer[id] });
  }
  const usado = itens.reduce((a, i) => a + i.horas, 0);
  return { estoque, itens, usado, livre: estoque - usado };
}

// Livre projetado: conta a matrícula aprovada (pendingStudy) como graduação, pois ela começa no ano seguinte,
// e o emprego como o openYear o deixará (curso integral: sem emprego; meio período: meio período).
export function projectedFree(s: GameState): number {
  const { study, pendingStudy } = s.career;
  if (study || !pendingStudy) return timeBudget(s).livre;
  const job = pendingStudy.partTime ? 'part' : 'none';
  return timeBudget({ ...s, career: { ...s.career, study: pendingStudy, job } }).livre;
}
