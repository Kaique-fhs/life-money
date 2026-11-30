import { useState } from 'react';
import { EMPRESTIMO } from '../../../config/bank';
import { annuityPayment, brl, formatBRL, formatPct } from '../../../engine/money';
import { incomeOfYear } from '../../../engine/bank';
import { loanRate, maxLoan } from '../../../engine/loans';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

const PRAZOS = Array.from({ length: EMPRESTIMO.anosMax - EMPRESTIMO.anosMin + 1 }, (_, i) => EMPRESTIMO.anosMin + i);

export function Emprestimo() {
  const { state, dispatch } = useGame();
  const [valor, setValor] = useState('');
  const [anos, setAnos] = useState(EMPRESTIMO.anosMin);
  if (!state) return null;
  const amount = brl(Number(valor));
  const parcela = Number.isInteger(amount) && amount > 0 ? annuityPayment(amount, loanRate(state), anos) : null;
  return (
    <Secao
      titulo="Empréstimo pessoal"
      resumo={`Juros de ${formatPct(loanRate(state))} ao ano. Prazo de ${EMPRESTIMO.anosMin} a ${EMPRESTIMO.anosMax} anos.`}
      regra={`Parcela anual fixa (tabela Price). A soma das parcelas das suas dívidas não pode passar de ${formatPct(EMPRESTIMO.fracaoRendaMax)} da renda líquida do ano (${formatBRL(incomeOfYear(state))}).`}
    >
      <label>
        Valor (R$)
        <input type="number" min={0} step="any" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
      </label>
      <label>
        Prazo do empréstimo (anos)
        <select value={anos} onChange={(e) => setAnos(Number(e.target.value))}>
          {PRAZOS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <p>{`Taxa: ${formatPct(loanRate(state))} ao ano · parcela anual: ${parcela === null ? '—' : formatBRL(parcela)}`}</p>
      <p>{`Disponível: ${formatBRL(maxLoan(state, anos))}`}</p>
      <button type="button" className="btn" onClick={() => dispatch({ type: 'TAKE_LOAN', amount, years: anos })}>Pedir empréstimo</button>
    </Secao>
  );
}
