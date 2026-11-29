import { formatBRL, formatPct } from '../../../engine/money';
import { paymentDue } from '../../../engine/loans';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

export function Dividas() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  return (
    <Secao
      titulo="Dívidas"
      resumo="Parcelas saem da conta no fim do ano."
      regra="Quitar paga o saldo devedor de uma vez, saindo da conta (pode usar o cheque especial). Dívida em carência não cobra parcela no ano."
    >
      {state.debts.length === 0 ? <p>Nenhuma dívida.</p> : (
        <ul className="lista" aria-label="Dívidas">
          {state.debts.map((d) => (
            <li key={d.id}>
              <span>{`${d.label} · saldo ${formatBRL(d.principal)} · parcela deste ano ${formatBRL(paymentDue(d))} · ${d.yearsLeft} ${d.yearsLeft === 1 ? 'ano restante' : 'anos restantes'} · ${formatPct(d.annualRate)} ao ano`}</span>
              <button type="button" className="btn" onClick={() => dispatch({ type: 'PAY_OFF_DEBT', id: d.id })}>{`Quitar ${d.label}`}</button>
            </li>
          ))}
        </ul>
      )}
    </Secao>
  );
}
