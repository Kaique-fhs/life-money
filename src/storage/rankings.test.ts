import { beforeEach, describe, expect, it } from 'vitest';
import type { GameState } from '../engine/types';
import { startGame } from '../engine/year';
import { RANKINGS_KEY, addEntry, clearRankings, entryFromGame, history, loadEntries, rankByCareer, rankByFi, rankByPeak, type RankingEntry } from './rankings';

beforeEach(() => localStorage.clear());

const e = (o: Partial<RankingEntry>): RankingEntry => ({ id: Math.random().toString(), name: 'X', avatar: 'x', career: 'professor', yearsLived: 10, finalAge: 28, peakNetWorth: 0, fiAge: null, reason: 'morte', date: '2026-01-01T00:00:00.000Z', ...o });

describe('rankings', () => {
  it('rankings', () => {
    const es = [e({ name: 'A', yearsLived: 50, peakNetWorth: 10 }), e({ name: 'B', yearsLived: 60 }), e({ name: 'C', career: 'medico', yearsLived: 70, peakNetWorth: 999 }), e({ name: 'D', fiAge: 40 }), e({ name: 'E', fiAge: 35 })];
    expect(rankByCareer(es, 'professor').map(x => x.name)).toEqual(['B', 'A', 'D', 'E']);
    expect(rankByPeak(es)[0].name).toBe('C');
    expect(rankByFi(es).map(x => x.name)).toEqual(['E', 'D']);
  });
  it('rankings limitam a 10 e não mutam a entrada', () => {
    const es = Array.from({ length: 15 }, (_, i) => e({ name: String(i), yearsLived: i, peakNetWorth: i, fiAge: 30 + i }));
    const copy = [...es];
    expect(rankByCareer(es, 'professor')).toHaveLength(10);
    expect(rankByPeak(es)).toHaveLength(10);
    expect(rankByFi(es)).toHaveLength(10);
    expect(es).toEqual(copy);
  });
  it('rankByCareer desempata por peakNetWorth', () => {
    const es = [e({ name: 'A', yearsLived: 5, peakNetWorth: 1 }), e({ name: 'B', yearsLived: 5, peakNetWorth: 9 })];
    expect(rankByCareer(es, 'professor').map(x => x.name)).toEqual(['B', 'A']);
  });
  it('history traz as 20 mais recentes', () => {
    const es = Array.from({ length: 25 }, (_, i) => e({ name: String(i), date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString() }));
    const h = history(es);
    expect(h).toHaveLength(20);
    expect(h[0].name).toBe('24');
    expect(h[19].name).toBe('5');
  });
  it('entryFromGame', () => {
    const s = { ...startGame('Ana', '👩', 1), age: 70, peakNetWorth: 500, gameOver: { reason: 'morte', age: 70 } } as GameState;
    expect(entryFromGame(s, new Date('2026-11-29T00:00:00Z'))).toMatchObject({ career: 'sem_formacao', yearsLived: 52, finalAge: 70, peakNetWorth: 500, id: `Ana|70|${s.rngState}` });
  });
  it('a mesma partida gravada duas vezes entra uma só vez', () => {
    const s = { ...startGame('Ana', '👩', 1), age: 70, gameOver: { reason: 'morte', age: 70 } } as GameState;
    addEntry(entryFromGame(s, new Date('2026-11-29T00:00:00Z')));
    addEntry(entryFromGame(s, new Date('2026-11-30T09:00:00Z')));
    expect(loadEntries()).toHaveLength(1);
    addEntry(entryFromGame({ ...s, rngState: s.rngState + 1 }, new Date('2026-12-01T00:00:00Z')));
    expect(loadEntries()).toHaveLength(2);
  });
  it('entryFromGame sem gameOver usa age e o maior patrimônio', () => {
    const s = { ...startGame('Ana', '👩', 1), age: 40, peakNetWorth: 0, cash: 12345 } as GameState;
    const r = entryFromGame(s, new Date('2026-11-29T00:00:00Z'));
    expect(r.finalAge).toBe(40);
    expect(r.peakNetWorth).toBe(12345);
  });
  it('addEntry/loadEntries guardam no máximo 200 mais recentes', () => {
    for (let i = 0; i < 205; i++) addEntry(e({ name: String(i) }));
    const all = loadEntries();
    expect(all).toHaveLength(200);
    expect(all[0].name).toBe('5');
    expect(all[199].name).toBe('204');
  });
  it('loadEntries: vazio se inválido e descarta itens malformados', () => {
    expect(loadEntries()).toEqual([]);
    localStorage.setItem(RANKINGS_KEY, '{quebrado'); expect(loadEntries()).toEqual([]);
    localStorage.setItem(RANKINGS_KEY, '{"a":1}'); expect(loadEntries()).toEqual([]);
    const ok = e({ name: 'ok' });
    localStorage.setItem(RANKINGS_KEY, JSON.stringify([ok, { name: 5 }, null, 'x']));
    expect(loadEntries()).toEqual([ok]);
  });
});

describe('clearRankings', () => {
  it('apaga todas as entradas', () => {
    addEntry(e({ name: 'A' }));
    expect(loadEntries()).toHaveLength(1);
    clearRankings();
    expect(loadEntries()).toEqual([]);
    expect(localStorage.getItem(RANKINGS_KEY)).toBeNull();
  });
});
