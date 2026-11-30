import { ROTATIVO_JUROS_MES } from '../../../config/bank';
import { cardAvailable, cardLimit } from '../../../engine/bank';
import { formatBRL, formatPct } from '../../../engine/money';
import { AvisoConta } from '../../components/AvisoConta';
import { Botao } from '../../components/Botao';
import { Numeros } from '../../components/Numeros';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

export function Cartao() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const b = state.bank;
  return (
    <Secao
      icone="💳"
      titulo="Cartão de crédito"
      resumo="Compras no cartão viram fatura, paga no fim do ano."
      regra={`A fatura fecha no fim do ano. O que a conta não cobrir vira rotativo, com juros de ${formatPct(ROTATIVO_JUROS_MES)} ao mês. O rotativo só paga juros a partir do fechamento seguinte e, se passar do limite do cartão, o excedente é cobrado na conta. Você pode pagar a fatura antes com o botão abaixo.`}
    >
      <AvisoConta />
      <Numeros
        itens={[
          { rotulo: 'Limite', valor: <span className="num">{formatBRL(cardLimit(state))}</span> },
          { rotulo: 'Disponível', valor: <span className="num">{formatBRL(cardAvailable(state))}</span> },
          { rotulo: 'Fatura do ano', valor: <span className="num">{formatBRL(b.cardInvoice)}</span> },
          { rotulo: 'Rotativo', valor: <span className="num">{formatBRL(b.revolving)}</span> },
        ]}
      />
      {b.cardLines.length > 0 && (
        <ul className="lista" aria-label="Linhas da fatura">
          {b.cardLines.map((l, i) => (
            <li key={`${l.label}-${i}`}><span>{l.label}</span><span className="num">{formatBRL(-l.amount)}</span></li>
          ))}
        </ul>
      )}
      <Botao onClick={() => dispatch({ type: 'PAY_CARD' })}>Pagar cartão</Botao>
    </Secao>
  );
}
