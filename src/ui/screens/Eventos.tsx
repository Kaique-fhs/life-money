import { Botao } from '../components/Botao';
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
        {pendentes.length === 0 && <p className="vazio">Nada para ver agora. 🎉</p>}
        <ul className="cartoes">{pendentes.map((c) => <Cartao key={c.id} card={c} />)}</ul>
        <div className="rodape-card">
          <span className="nota">Seguros ficam na aba Vida.</span>
          <Botao variante="secundario" onClick={onCatalogo}>Ver imprevistos possíveis</Botao>
        </div>
      </Card>
      {resolvidos.length > 0 && (
        <Card title="Já resolvidos">
          <ul className="cartoes">{resolvidos.map((c) => <Cartao key={c.id} card={c} />)}</ul>
        </Card>
      )}
    </>
  );
}
