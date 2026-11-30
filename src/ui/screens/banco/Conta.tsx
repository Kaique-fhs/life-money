import { compound, formatBRL, formatPct } from '../../../engine/money';
import { creditLimit } from '../../../engine/bank';
import { useGame } from '../../GameContext';
import { Money } from '../../components/Money';
import { Secao } from '../vida/Secao';

export function Conta() {
  const { state } = useGame();
  if (!state) return null;
  const taxa = state.bank.overdraftRate;
  return (
    <Secao
      titulo="Conta e cheque especial"
      resumo={`Limite do cheque especial: ${formatBRL(creditLimit(state))}. Juros de ${formatPct(taxa)} ao mês (${formatPct(compound(taxa, 12))} ao ano).`}
      regra={`Se a conta fechar o ano negativa, o banco cobra ${formatPct(taxa)} ao mês (${formatPct(compound(taxa, 12))} ao ano) sobre o saldo negativo. Pagar antes do "Fim do ano" (voltando o saldo para o positivo) evita os juros. Passar do limite leva à venda forçada de bens e, se não bastar, à falência.`}
    >
      <p>Saldo da conta: <Money value={state.cash} /></p>
    </Secao>
  );
}
