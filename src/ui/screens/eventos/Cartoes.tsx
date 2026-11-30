import type { EventCard } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { resumoOportunidade } from './resumoOportunidade';

export function Cartao({ card }: { card: EventCard }) {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const pendente = !card.resolved;
  return (
    <li className={pendente ? 'cartao' : 'cartao resolvido'}>
      <strong>{card.title}</strong>
      <p>{card.text}</p>
      {card.opportunity && pendente && resumoOportunidade(state, card.opportunity).map((l) => <p key={l}>{l}</p>)}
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
