import { formatBRL } from '../../engine/money';
import { useGame } from '../GameContext';
import { Alerta } from './Alerta';

export function AvisoConta() {
  const { state } = useGame();
  if (!state || state.cash >= 0) return null;
  return <Alerta>Conta no vermelho: {formatBRL(state.cash)}</Alerta>;
}
