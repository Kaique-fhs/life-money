export const PREFS_KEY = 'lifemoney.prefs.v1';

export interface Prefs { tutorialVisto: boolean }

const padrao = (): Prefs => ({ tutorialVisto: false });

export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw === null) return padrao();
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return padrao();
    const v = (data as Record<string, unknown>).tutorialVisto;
    return { tutorialVisto: typeof v === 'boolean' ? v : false };
  } catch {
    return padrao();
  }
}

export function savePrefs(p: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // quota cheia ou armazenamento indisponível: ignora
  }
}
