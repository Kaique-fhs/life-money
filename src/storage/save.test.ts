import { beforeEach, describe, expect, it } from 'vitest';
import { endYear, startGame } from '../engine/year';
import { SAVE_KEY, clearGame, loadGame, saveGame } from './save';

beforeEach(() => localStorage.clear());

describe('save', () => {
  it('save/load preserva rngState e o resultado do fim do ano', () => {
    const s = startGame('Ana', '👩', 77);
    saveGame(s);
    const loaded = loadGame()!;
    expect(loaded).toEqual(s);
    expect(endYear(loaded)).toEqual(endYear(s));
  });
  it('loadGame retorna null para JSON inválido e versão diferente', () => {
    localStorage.setItem(SAVE_KEY, '{quebrado'); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 99 })); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1 })); expect(loadGame()).toBeNull();
  });
  it('loadGame retorna null se ausente ou com forma errada', () => {
    expect(loadGame()).toBeNull();
    const s = startGame('Ana', '👩', 3);
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, log: 'x' })); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, cash: '1' })); expect(loadGame()).toBeNull();
    localStorage.setItem(SAVE_KEY, 'null'); expect(loadGame()).toBeNull();
  });
  it('clearGame apaga o save', () => {
    saveGame(startGame('Ana', '👩', 3));
    clearGame();
    expect(loadGame()).toBeNull();
  });
});
