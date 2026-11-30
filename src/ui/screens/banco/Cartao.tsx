import { ROTATIVO_JUROS_MES } from '../../../config/bank';
import { cardAvailable, cardLimit } from '../../../engine/bank';
import { formatBRL, formatPct } from '../../../engine/money';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

export function Cartao() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const b = state.bank;
  return (
    <Secao
      titulo="Cartão de crédito"
      resumo={`Limite: ${formatBRL(cardLimit(state))} · disponível: ${formatBRL(cardAvailable(state))}.`}
      regra={`A fatura fecha no fim do ano. O que a conta não cobrir vira rotativo, com juros de ${formatPct(ROTATIVO_JUROS_MES)} ao mês. O rotativo só paga juros a partir do fechamento seguinte e, se passar do limite do cartão, o excedente é cobrado na conta. Você pode pagar a fatura antes com o botão abaixo.`}
    >
      <p>{`Fatura do ano: ${formatBRL(b.cardInvoice)} · rotativo: ${formatBRL(b.revolving)}`}</p>
      {b.cardLines.length > 0 && (
        <ul className="lista" aria-label="Linhas da fatura">
          {b.cardLines.map((l, i) => (
            <li key={`${l.label}-${i}`}><span>{l.label}</span><span className="num">{formatBRL(-l.amount)}</span></li>
          ))}
        </ul>
      )}
      <button type="button" className="btn" onClick={() => dispatch({ type: 'PAY_CARD' })}>Pagar cartão</button>
    </Secao>
  );
}
