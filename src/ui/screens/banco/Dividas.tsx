import { formatBRL, formatPct } from '../../../engine/money';
import { paymentDue } from '../../../engine/loans';
import { AvisoConta } from '../../components/AvisoConta';
import { Botao } from '../../components/Botao';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

export function Dividas() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  return (
    <Secao
      icone="📉"
      titulo="Dívidas"
      resumo="As parcelas saem da conta na abertura do próximo ano."
      regra="Quitar paga o saldo devedor de uma vez, saindo da conta (pode usar o cheque especial). Dívida em carência não cobra parcela."
    >
      <AvisoConta />
      {state.debts.length === 0 ? <p>Nenhuma dívida.</p> : (
        <ul className="opcoes" aria-label="Dívidas">
          {state.debts.map((d) => (
            <Opcao
              key={d.id}
              titulo={d.label}
              fatos={[
                `saldo ${formatBRL(d.principal)}`,
                d.carencia ? 'em carência, sem parcela' : `parcela ${formatBRL(paymentDue(d))}`,
                `${d.yearsLeft} ${d.yearsLeft === 1 ? 'ano restante' : 'anos restantes'}`,
                `${formatPct(d.annualRate)} ao ano`,
              ]}
            >
              <Botao onClick={() => dispatch({ type: 'PAY_OFF_DEBT', id: d.id })}>{`Quitar ${d.label}`}</Botao>
            </Opcao>
          ))}
        </ul>
      )}
    </Secao>
  );
}
