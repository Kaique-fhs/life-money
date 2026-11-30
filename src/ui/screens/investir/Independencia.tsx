import { META_INDEPENDENCIA, RETIRADA_SEGURA } from '../../../config/retirement';
import { formatBRL, formatPct } from '../../../engine/money';
import { fiTarget, safeWithdrawal } from '../../../engine/retirement';
import { investedWealth } from '../../../engine/state';
import { Numeros } from '../../components/Numeros';
import { useGame } from '../../GameContext';
import { Botao } from '../../components/Botao';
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
      icone="🎯"
      resumo="Quando o investido cobrir a meta, você pode parar de trabalhar."
      regra={`Você é independente quando o investido cobre a meta (${META_INDEPENDENCIA}× as despesas anuais que você terá aposentado). A retirada segura é de ${formatPct(RETIRADA_SEGURA)} ao ano sobre o investido.`}
    >
      <Numeros
        itens={[
          { rotulo: 'Investido', valor: <span className="num">{formatBRL(investido)}</span> },
          { rotulo: 'Meta', valor: <span className="num">{formatBRL(meta)}</span> },
          { rotulo: `Retirada segura (${formatPct(RETIRADA_SEGURA)}/ano)`, valor: <span className="num">{formatBRL(safeWithdrawal(state))}</span> },
        ]}
      />
      <label htmlFor="progresso-fi" className="rotulo">{`Progresso até a meta: ${formatPct(Math.min(investido / max, 1))}`}</label>
      <progress id="progresso-fi" max={max} value={Math.min(investido, max)} />
      {state.fiAge !== null && !state.retired && (
        <>
          <p>{`Com a independência, você pode parar de trabalhar e viver da retirada de ${formatPct(RETIRADA_SEGURA)} ao ano.`}</p>
          <Botao onClick={() => dispatch({ type: 'RETIRE' })}>Aposentar</Botao>
        </>
      )}
      {state.retired && <p>Você está aposentado.</p>}
    </Secao>
  );
}
