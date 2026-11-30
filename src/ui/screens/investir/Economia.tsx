import { formatPct } from '../../../engine/money';
import type { Phase } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

const FASE: Record<Phase, string> = { normal: 'Normal', crise: 'Crise', euforia: 'Euforia' };

export function Economia() {
  const { state } = useGame();
  if (!state) return null;
  const { ipca, selic, phase } = state.economy.current;
  return (
    <Secao
      titulo="Economia do ano"
      resumo={`Inflação (IPCA) de ${formatPct(ipca)}, Selic de ${formatPct(selic)}, fase ${FASE[phase]}.`}
      regra="Rende mais com Selic alta: renda fixa; sofre na crise: bolsa e imóvel econômico."
    >
      <ul className="lista">
        <li><span>IPCA</span><span className="num">{formatPct(ipca)}</span></li>
        <li><span>Selic</span><span className="num">{formatPct(selic)}</span></li>
        <li><span>Fase</span><span className="num">{FASE[phase]}</span></li>
      </ul>
    </Secao>
  );
}
