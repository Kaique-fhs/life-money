import { META_INDEPENDENCIA, RETIRADA_SEGURA } from '../../../config/retirement';
import { formatBRL, formatPct } from '../../../engine/money';
import { fiTarget, safeWithdrawal } from '../../../engine/retirement';
import { investedWealth } from '../../../engine/state';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

export function Independencia() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const investido = investedWealth(state);
  const meta = fiTarget(state);
  const max = Math.max(meta, 1);
  return (
    <Secao
      titulo="Independência financeira"
      resumo={`Investido ${formatBRL(investido)} de uma meta de ${formatBRL(meta)}.`}
      regra={`Você é independente quando o investido cobre a meta (${META_INDEPENDENCIA}× as despesas anuais que você terá aposentado). A retirada segura é de ${formatPct(RETIRADA_SEGURA)} ao ano sobre o investido.`}
    >
      <label htmlFor="progresso-fi">Progresso até a meta</label>
      <progress id="progresso-fi" max={max} value={Math.min(investido, max)} />
      <p>{`Retirada segura de ${formatPct(RETIRADA_SEGURA)}: ${formatBRL(safeWithdrawal(state))} por ano.`}</p>
      {state.fiAge !== null && !state.retired && (
        <>
          <p>{`Com a independência, você pode parar de trabalhar e viver da retirada de ${formatPct(RETIRADA_SEGURA)} ao ano.`}</p>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'RETIRE' })}>Aposentar</button>
        </>
      )}
      {state.retired && <p>Você está aposentado.</p>}
    </Secao>
  );
}
