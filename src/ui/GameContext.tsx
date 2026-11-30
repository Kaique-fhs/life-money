import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyAction, type Action } from '../engine/actions';
import { newSeed } from '../engine/rng';
import type { GameState } from '../engine/types';
import { startGame } from '../engine/year';
import { clearGame, loadGame, saveGame } from '../storage/save';

interface GameApi {
  state: GameState | null;
  dispatch(a: Action): string | null;
  startNewGame(name: string, avatar: string): void;
  abandon(): void;
  /** true logo depois de criar um jogo novo (nunca ao carregar um save). */
  jogoNovo: boolean;
  limparJogoNovo(): void;
}

const GameContext = createContext<GameApi | null>(null);

const AVISO_MS = 3000;

export function GameProvider({ children, initialState }: { children: ReactNode; initialState?: GameState | null }) {
  const [state, setState] = useState<GameState | null>(() => (initialState !== undefined ? initialState : loadGame()));
  const [jogoNovo, setJogoNovo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (aviso === null) return;
    const t = setTimeout(() => setAviso(null), AVISO_MS);
    return () => clearTimeout(t);
  }, [aviso]);

  const dispatch = useCallback((a: Action): string | null => {
    if (!state) return 'Nenhum jogo em andamento.';
    const r = applyAction(state, a);
    if (!r.ok) {
      setAviso(r.error);
      return r.error;
    }
    setState(r.state);
    saveGame(r.state);
    return null;
  }, [state]);

  const startNewGame = useCallback((name: string, avatar: string) => {
    const s = startGame(name, avatar, newSeed());
    setState(s);
    saveGame(s);
    setJogoNovo(true);
  }, []);

  const abandon = useCallback(() => {
    clearGame();
    setState(null);
    setJogoNovo(false);
  }, []);

  const limparJogoNovo = useCallback(() => setJogoNovo(false), []);

  const api = useMemo(() => ({ state, dispatch, startNewGame, abandon, jogoNovo, limparJogoNovo }), [state, dispatch, startNewGame, abandon, jogoNovo, limparJogoNovo]);

  return (
    <GameContext.Provider value={api}>
      {children}
      {aviso !== null && <div className="aviso" role="alert">{aviso}</div>}
    </GameContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components -- hook e provider ficam juntos por contrato da Task 11
export function useGame(): GameApi {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame precisa estar dentro de <GameProvider>');
  return ctx;
}
