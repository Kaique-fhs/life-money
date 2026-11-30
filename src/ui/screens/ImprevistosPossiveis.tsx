import { FASE_CHANCE } from '../../config/economy';
import { IMPREVISTOS, type ImprevistoDef } from '../../config/events';
import { INSURANCE_IDS } from '../../engine/insurance';
import { SEGUROS } from '../../config/insurance';
import { formatBRL, formatPct } from '../../engine/money';
import { Modal } from '../components/Modal';

function efeito(d: ImprevistoDef): string {
  const partes: string[] = [];
  if (d.custo) partes.push(`custo de ${formatBRL(d.custo[0])} a ${formatBRL(d.custo[1])}`);
  if (d.saude) partes.push(d.saude[0] === d.saude[1] ? `saúde ${d.saude[0]}` : `saúde ${d.saude[0]} a ${d.saude[1]}`);
  if (d.felicidade) partes.push(`felicidade ${d.felicidade}`);
  if (d.meses) partes.push(`${d.meses[0]} a ${d.meses[1]} meses sem emprego`);
  if (d.aumento) partes.push(`aluguel sobe ${formatPct(d.aumento[0])} a ${formatPct(d.aumento[1])}`);
  return partes.join(', ');
}

export function ImprevistosPossiveis({ onClose }: { onClose(): void }) {
  return (
    <Modal title="Imprevistos possíveis" onClose={onClose}>
      <p>Valores de referência do começo do jogo; os custos acompanham a inflação.</p>
      <table>
        <thead>
          <tr><th>Imprevisto</th><th>Chance por ano</th><th>Quando</th><th>Efeito</th><th>Proteção</th></tr>
        </thead>
        <tbody>
          {IMPREVISTOS.map((d) => (
            <tr key={d.id}>
              <td>{d.nome}</td>
              <td>{formatPct(d.chance)}</td>
              <td>{d.condicao}</td>
              <td>{efeito(d)}</td>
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
