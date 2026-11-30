import { ROTATIVO_JUROS_MES } from '../../../config/bank';
import { loanRate, mortgageRate } from '../../../engine/loans';
import { compound, formatPct } from '../../../engine/money';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

export function Comparacao() {
  const { state } = useGame();
  if (!state) return null;
  const itens = [
    { nome: 'Rotativo do cartão', taxa: compound(ROTATIVO_JUROS_MES, 12) },
    { nome: 'Cheque especial', taxa: compound(state.bank.overdraftRate, 12) },
    { nome: 'Empréstimo pessoal', taxa: loanRate(state) },
    { nome: 'Financiamento imobiliário', taxa: mortgageRate(state) },
  ].sort((a, b) => b.taxa - a.taxa);
  return (
    <Secao
      icone="⚖️"
      titulo="Comparação de juros (ao ano)"
      resumo="Do mais caro para o mais barato."
      regra="Juros mensais viram anuais por capitalização composta. Dívida cara no rotativo e no cheque especial cresce muito mais rápido que as parceladas."
    >
      <ul className="lista" aria-label="Comparação de juros">
        {itens.map((i) => <li key={i.nome}><span>{i.nome}</span><span className="num">{formatPct(i.taxa)}</span></li>)}
      </ul>
    </Secao>
  );
}
