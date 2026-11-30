import { OPORTUNIDADES } from '../../../config/opportunities';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { EventCard } from '../../../engine/types';
import { useGame } from '../../GameContext';

export function Cartao({ card }: { card: EventCard }) {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const def = card.opportunity ? OPORTUNIDADES[card.opportunity] : null;
  const pendente = !card.resolved;
  return (
    <li className={pendente ? 'cartao' : 'cartao resolvido'} style={pendente ? undefined : { opacity: 0.6 }}>
      <strong>{card.title}</strong>
      <p>{card.text}</p>
      {def && pendente && <p>{`Custo: ${formatBRL(price(def.custo, state))}`}</p>}
      {pendente && (card.kind === 'oportunidade'
        ? (
          <>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'ACCEPT_OPPORTUNITY', id: card.id })}>Aceitar (+)</button>{' '}
            <button type="button" className="btn" onClick={() => dispatch({ type: 'DECLINE_OPPORTUNITY', id: card.id })}>Recusar (✕)</button>
          </>
        )
        : <button type="button" className="btn" onClick={() => dispatch({ type: 'DISMISS_CARD', id: card.id })}>Entendi</button>)}
    </li>
  );
}
