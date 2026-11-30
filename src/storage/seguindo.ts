import type { CareerId } from '../engine/types';

// Profissões que o jogador marcou para acompanhar na tela de carreira. É só preferência de tela:
// não entra no estado do jogo nem muda regra. Apagada junto com o save, num novo jogo.
export const SEGUINDO_KEY = 'lifemoney.carreiras.v1';

const IDS: CareerId[] = ['sem_formacao', 'professor', 'medico', 'programador', 'influenciador'];

export function loadSeguindo(): CareerId[] {
  try {
    const raw = localStorage.getItem(SEGUINDO_KEY);
    if (raw === null) return [];
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? IDS.filter((id) => data.includes(id)) : [];
  } catch {
    return [];
  }
}

export function saveSeguindo(ids: CareerId[]): void {
  try {
    localStorage.setItem(SEGUINDO_KEY, JSON.stringify(ids));
  } catch {
    // quota cheia ou armazenamento indisponível: ignora
  }
}

export function clearSeguindo(): void {
  try {
    localStorage.removeItem(SEGUINDO_KEY);
  } catch {
    // ignora
  }
}
