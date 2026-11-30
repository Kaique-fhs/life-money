import { POUCO_TEMPO_LIVRE } from '../../config/tempo';
import { timeBudget, type FatiaTempo } from '../../engine/tempo';
import { useGame } from '../GameContext';
import { horasTexto } from '../horas';
import { Modal } from './Modal';

type Fatia = FatiaTempo | 'livre';

const ROTULO: Record<Fatia, string> = {
  trabalho: 'Trabalho', estudo: 'Estudo', familia: 'Família', lazer: 'Lazer', livre: 'Livre',
};
const ORDEM: Fatia[] = ['trabalho', 'estudo', 'familia', 'lazer', 'livre'];

// Barra da semana: cada fatia leva rótulo e horas escritos; a cor só reforça.
export function BarraTempo() {
  const { state } = useGame();
  if (!state) return null;
  const { estoque, itens, usado, livre: bruto } = timeBudget(state);
  const livre = Math.max(0, bruto);
  const horas: Record<Fatia, number> = { trabalho: 0, estudo: 0, familia: 0, lazer: 0, livre };
  for (const i of itens) horas[i.fatia] += i.horas;
  const fatias = ORDEM.filter((f) => horas[f] > 0);
  // Se usado passar do estoque, a base é a soma, para a barra não estourar.
  const base = Math.max(estoque, usado) || 1;
  const rotulos = fatias.map((f) => `${ROTULO[f]} ${horasTexto(horas[f])}`);

  return (
    <div className="tempo">
      <div role="img" aria-label={`Distribuição das horas livres da semana: ${rotulos.join(', ')}`}>
        <div className="tempo-barra" aria-hidden="true">
          {fatias.map((f) => <span key={f} className={`tempo-fatia tempo-${f}`} style={{ width: `${(horas[f] / base) * 100}%` }} />)}
        </div>
        <ul className="tempo-legenda">
          {fatias.map((f, i) => (
            <li key={f}><span className={`tempo-cor tempo-${f}`} aria-hidden="true" />{rotulos[i]}</li>
          ))}
        </ul>
      </div>
      {itens.length > 0 && (
        <ul className="lista">
          {itens.map((i, k) => <li key={k}><span>{i.nome}</span><span>{horasTexto(i.horas)}</span></li>)}
        </ul>
      )}
      <p className="nota">{`Sobram ${horasTexto(livre)} por semana de ${estoque} h, depois do sono e das necessidades.`}</p>
    </div>
  );
}

export function TempoDetalhe({ onClose }: { onClose(): void }) {
  const { state } = useGame();
  if (!state) return null;
  const livre = Math.max(0, timeBudget(state).livre);
  return (
    <Modal title="Seu tempo" onClose={onClose}>
      {livre === 0 && <p role="status" className="alerta">Sem tempo livre.</p>}
      {livre > 0 && livre < POUCO_TEMPO_LIVRE && <p role="status" className="alerta">Pouco tempo livre.</p>}
      <BarraTempo />
    </Modal>
  );
}
