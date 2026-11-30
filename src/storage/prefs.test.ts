import { beforeEach, describe, expect, it } from 'vitest';
import { PREFS_KEY, loadPrefs, savePrefs } from './prefs';

beforeEach(() => localStorage.clear());

describe('prefs', () => {
  it('sem nada guardado volta ao padrão', () => {
    expect(loadPrefs()).toEqual({ tutorialVisto: false });
  });
  it('grava e lê', () => {
    savePrefs({ tutorialVisto: true });
    expect(loadPrefs()).toEqual({ tutorialVisto: true });
  });
  it('prefs com JSON quebrado volta ao padrão', () => {
    localStorage.setItem(PREFS_KEY, '{quebrado');
    expect(loadPrefs()).toEqual({ tutorialVisto: false });
  });
  it('formato inesperado volta ao padrão', () => {
    localStorage.setItem(PREFS_KEY, '{"tutorialVisto":"sim"}');
    expect(loadPrefs()).toEqual({ tutorialVisto: false });
    localStorage.setItem(PREFS_KEY, '[1]');
    expect(loadPrefs()).toEqual({ tutorialVisto: false });
  });
});
