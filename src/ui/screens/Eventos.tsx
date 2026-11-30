import { Card } from '../components/Card';
import { useGame } from '../GameContext';
import { Cartao } from './eventos/Cartoes';

export function Eventos({ onCatalogo }: { onCatalogo(): void }) {
  const { state } = useGame();
  if (!state) return null;
  const cards = state.events.cards;
  const pendentes = cards.filter((c) => !c.resolved);
  const resolvidos = cards.filter((c) => c.resolved);
  return (
    <>
      <Card title="Acontecimentos do ano">
        {pendentes.length === 0 && <p>Nada para ver agora.</p>}
        <ul className="lista">{pendentes.map((c) => <Cartao key={c.id} card={c} />)}</ul>
        <p>Seguros ficam na aba Vida.</p>
        <button type="button" className="btn" onClick={onCatalogo}>Ver imprevistos possíveis</button>
      </Card>
      {resolvidos.length > 0 && (
        <Card title="Já resolvidos">
          <ul className="lista">{resolvidos.map((c) => <Cartao key={c.id} card={c} />)}</ul>
        </Card>
      )}
    </>
  );
}
