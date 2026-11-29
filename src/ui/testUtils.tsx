import { render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import type { GameState } from '../engine/types';
import { GameProvider } from './GameContext';

// render com wrapper (não embrulho manual) para que rerender mantenha o provider.
export function renderWithGame(ui: ReactElement, state: GameState | null) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GameProvider initialState={state}>{children}</GameProvider>
  );
  return render(ui, { wrapper });
}
