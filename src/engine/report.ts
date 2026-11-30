import { careerName, courseName } from './careers';
import { netWorth } from './state';
import type { GameState, Marco, Retrato } from './types';

export function retrato(s: GameState): Retrato {
  return { cash: s.cash, netWorth: netWorth(s), happiness: s.happiness, health: s.health };
}

// Marcos do ano por diferença entre o estado de antes e o de depois do fechamento (nada aqui sorteia).
export function marcosDoAno(
  antes: GameState, depois: GameState,
  extra: { notaEnem: number | null; esgotamento: boolean; independencia: boolean },
): Marco[] {
  const m: Marco[] = [];
  const a = antes.career;
  const d = depois.career;

  if (extra.notaEnem !== null) {
    m.push({ icone: '📝', texto: `Sua nota no ENEM: ${extra.notaEnem}.`, tom: 'neutro', grupo: 'carreira' });
  }

  const cursoComecou = (d.study !== null && a.study === null) || (d.pendingStudy !== null && a.pendingStudy === null);
  if (d.study !== null && a.study === null) {
    m.push({ icone: '🎓', texto: `Você começou ${courseName(d.study.courseId)}.`, tom: 'bom', grupo: 'carreira' });
  } else if (d.pendingStudy !== null && a.pendingStudy === null) {
    m.push({ icone: '🎓', texto: `Matrícula em ${courseName(d.pendingStudy.courseId)} no próximo ano.`, tom: 'bom', grupo: 'carreira' });
  }
  // Formatura: um curso novo em `graduated` (abandonar o curso não adiciona nada).
  for (const c of d.graduated) {
    if (!a.graduated.includes(c)) {
      m.push({ icone: '🎓', texto: `Você se formou em ${courseName(c)}!`, tom: 'bom', grupo: 'carreira' });
    }
  }

  if (d.job !== 'none' && d.current !== null && (d.current !== a.current || a.job === 'none')) {
    m.push({ icone: '💼', texto: `Agora você trabalha como ${careerName(d.current)}.`, tom: 'bom', grupo: 'carreira' });
  } else if (d.job === 'none' && a.job !== 'none' && !cursoComecou) {
    // Largar o emprego para estudar em tempo integral não é "ficar sem emprego".
    m.push({ icone: '💼', texto: 'Você ficou sem emprego.', tom: 'ruim', grupo: 'carreira' });
  }

  const pa = antes.family.partner;
  const pd = depois.family.partner;
  if (pd && pd.stage === 'casado' && (!pa || pa.stage !== 'casado')) {
    m.push({ icone: '💍', texto: 'Você se casou!', tom: 'bom', grupo: 'familia' });
  }
  for (const c of depois.family.children.slice(antes.family.children.length)) {
    m.push({ icone: '👶', texto: `Nasceu ${c.name}!`, tom: 'bom', grupo: 'familia' });
  }
  if (pa && pa.stage === 'casado' && !pd) {
    m.push({ icone: '💔', texto: 'Divórcio.', tom: 'ruim', grupo: 'familia' });
  }
  if (pd && pd.stage === 'namoro' && !pa) {
    m.push({ icone: '❤️', texto: `Você começou a namorar ${pd.name}.`, tom: 'bom', grupo: 'familia' });
  }

  if (extra.esgotamento) m.push({ icone: '😵', texto: 'Esgotamento: salário −30% no próximo ano.', tom: 'ruim', grupo: 'vida' });
  if (extra.independencia) m.push({ icone: '🏆', texto: 'Independência financeira!', tom: 'bom', grupo: 'vida' });
  return m;
}
