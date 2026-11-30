import { compound, formatBRL, formatPct } from '../../../engine/money';
import { creditLimit } from '../../../engine/bank';
import { Numeros } from '../../components/Numeros';
import { useGame } from '../../GameContext';
import { Money } from '../../components/Money';
import { Secao } from '../vida/Secao';

export function Conta() {
  const { state } = useGame();
  if (!state) return null;
  const taxa = state.bank.overdraftRate;
  return (
    <Secao
      icone="🏦"
      titulo="Conta e cheque especial"
      resumo="Se a conta ficar negativa, o cheque especial cobre a diferença, com juros altos."
      regra={`Se a conta fechar o ano negativa, o banco cobra ${formatPct(taxa)} ao mês (${formatPct(compound(taxa, 12))} ao ano) sobre o saldo negativo. Pagar antes do "Fim do ano" (voltando o saldo para o positivo) evita os juros. Passar do limite leva à venda forçada de bens e, se não bastar, à falência.`}
    >
      <Numeros
        itens={[
          { rotulo: 'Saldo da conta', valor: <Money value={state.cash} /> },
          { rotulo: 'Limite do cheque especial', valor: <span className="num">{formatBRL(creditLimit(state))}</span> },
          { rotulo: 'Juros ao mês', valor: <span className="num">{formatPct(taxa)}</span> },
          { rotulo: 'Juros ao ano', valor: <span className="num">{formatPct(compound(taxa, 12))}</span> },
        ]}
      />
    </Secao>
  );
}
