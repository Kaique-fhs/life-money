import type { EventCard } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { resumoOportunidade } from './resumoOportunidade';

const SELO: Record<EventCard['kind'], string> = { imprevisto: '⚠️ Imprevisto', oportunidade: '✨ Oportunidade', aviso: '📢 Aviso' };

export function Cartao({ card }: { card: EventCard }) {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const pendente = !card.resolved;
  return (
    <li className={`cartao ${card.kind}${pendente ? '' : ' resolvido'}`}>
      <span className="selo-tipo">{SELO[card.kind]}</span>
      <strong className="cartao-titulo">{card.title}</strong>
      <p>{card.text}</p>
      {card.opportunity && pendente && (
        <div className="fatos">{resumoOportunidade(state, card.opportunity).map((l) => <span key={l} className="fato">{l}</span>)}</div>
      )}
      {pendente && (card.kind === 'oportunidade'
        ? (
          <div className="acoes">
            <button type="button" className="btn" onClick={() => dispatch({ type: 'ACCEPT_OPPORTUNITY', id: card.id })}>Aceitar (+)</button>
            <button type="button" className="btn btn-sec" onClick={() => dispatch({ type: 'DECLINE_OPPORTUNITY', id: card.id })}>Recusar (✕)</button>
          </div>
        )
        : <button type="button" className="btn" onClick={() => dispatch({ type: 'DISMISS_CARD', id: card.id })}>Entendi</button>)}
    </li>
  );
}
