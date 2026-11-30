import { FASE_CHANCE } from '../../config/economy';
import { IMPREVISTOS, type ImprevistoDef } from '../../config/events';
import { INSURANCE_IDS } from '../../engine/insurance';
import { SEGUROS } from '../../config/insurance';
import { formatBRL, formatPct } from '../../engine/money';
import { price } from '../../engine/state';
import type { GameState } from '../../engine/types';
import { Modal } from '../components/Modal';
import { useGame } from '../GameContext';

function efeito(d: ImprevistoDef, state: GameState | null): string {
  const partes: string[] = [];
  const p = (c: number): number => (state ? price(c, state) : c);
  if (d.custo) partes.push(`custo de ${formatBRL(p(d.custo[0]))} a ${formatBRL(p(d.custo[1]))}`);
  if (d.saude) partes.push(d.saude[0] === d.saude[1] ? `saúde ${d.saude[0]}` : `saúde ${d.saude[0]} a ${d.saude[1]}`);
  if (d.felicidade) partes.push(`felicidade ${d.felicidade}`);
  if (d.meses) partes.push(`${d.meses[0]} a ${d.meses[1]} meses sem emprego`);
  if (d.aumento) partes.push(`aluguel sobe ${formatPct(d.aumento[0])} a ${formatPct(d.aumento[1])}`);
  return partes.join(', ');
}

export function ImprevistosPossiveis({ onClose }: { onClose(): void }) {
  const { state } = useGame();
  return (
    <Modal title="Imprevistos possíveis" onClose={onClose}>
      <p>{state ? 'Custos já corrigidos pela inflação até hoje.' : 'Valores de referência do começo do jogo; os custos acompanham a inflação.'}</p>
      <table className="tabela">
        <thead>
          <tr><th>Imprevisto</th><th>Chance por ano</th><th>Quando</th><th>Efeito</th><th>Proteção</th></tr>
        </thead>
        <tbody>
          {IMPREVISTOS.map((d) => (
            <tr key={d.id}>
              <td>{d.nome}</td>
              <td>{formatPct(d.chance)}</td>
              <td>{d.condicao}</td>
              <td>{efeito(d, state)}</td>
              <td>{d.protecao}</td>
            </tr>
          ))}
          <tr>
            <td>Crise econômica</td>
            <td>{formatPct(FASE_CHANCE.crise)}</td>
            <td>sempre</td>
            <td>a economia entra em crise: demissões ficam mais prováveis e os ativos de risco costumam cair</td>
            <td>Reserva de emergência e diversificação.</td>
          </tr>
        </tbody>
      </table>
      <h3>Seguros</h3>
      <ul className="lista">
        {INSURANCE_IDS.map((id) => <li key={id}><span>{`${SEGUROS[id].nome}: ${SEGUROS[id].protege}`}</span></li>)}
      </ul>
    </Modal>
  );
}
