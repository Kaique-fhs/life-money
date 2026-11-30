import { formatPct } from '../../../engine/money';
import { FASE } from './fases';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';


export function Economia() {
  const { state } = useGame();
  if (!state) return null;
  const { ipca, selic, phase } = state.economy.current;
  return (
    <Secao
      titulo="Economia do ano"
      icone="🌎"
      resumo={`IPCA ${formatPct(ipca)} · Selic ${formatPct(selic)} · fase ${FASE[phase]}`}
      regra="Rende mais com Selic alta: renda fixa; sofre na crise: bolsa e imóvel econômico."
    >
    </Secao>
  );
}
