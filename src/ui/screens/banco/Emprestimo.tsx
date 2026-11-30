import { useState } from 'react';
import { EMPRESTIMO } from '../../../config/bank';
import { annuityPayment, brl, formatBRL, formatPct } from '../../../engine/money';
import { incomeOfYear } from '../../../engine/bank';
import { loanRate, maxLoan } from '../../../engine/loans';
import { AvisoConta } from '../../components/AvisoConta';
import { Botao } from '../../components/Botao';
import { CampoDinheiro } from '../../components/CampoDinheiro';
import { SeletorPrazo } from '../../components/SeletorPrazo';
import { Simulacao } from '../../components/Simulacao';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

const PRAZOS = Array.from({ length: EMPRESTIMO.anosMax - EMPRESTIMO.anosMin + 1 }, (_, i) => EMPRESTIMO.anosMin + i);

export function Emprestimo() {
  const { state, dispatch } = useGame();
  const [valor, setValor] = useState('');
  const [anos, setAnos] = useState(EMPRESTIMO.anosMin);
  if (!state) return null;
  const amount = brl(Number(valor));
  const valido = Number.isInteger(amount) && amount > 0;
  const parcela = valido ? annuityPayment(amount, loanRate(state), anos) : null;
  const total = parcela === null ? null : parcela * anos;
  const disponivel = maxLoan(state, anos);
  const atual = Number(valor) || 0;
  return (
    <Secao
      icone="🪙"
      titulo="Empréstimo pessoal"
      resumo={`Juros de ${formatPct(loanRate(state))} ao ano. Prazo de ${EMPRESTIMO.anosMin} a ${EMPRESTIMO.anosMax} anos.`}
      regra={`Parcela anual fixa (tabela Price). A soma das parcelas das suas dívidas não pode passar de ${formatPct(EMPRESTIMO.fracaoRendaMax)} da renda líquida do ano (${formatBRL(incomeOfYear(state))}).`}
    >
      <AvisoConta />
      <div className="form-colunas">
        <div>
          <CampoDinheiro rotulo="Valor (R$)" valor={valor} onChange={setValor} />
          <div className="atalhos">
            <Botao variante="secundario" onClick={() => setValor(String((brl(atual) + brl(500)) / 100))}>+500</Botao>
            <Botao variante="secundario" onClick={() => setValor(String((brl(atual) + brl(1000)) / 100))}>+1.000</Botao>
            {state.cash < 0 && <Botao variante="secundario" onClick={() => setValor(String(-state.cash / 100))}>Cobrir a conta</Botao>}
            <Botao variante="secundario" onClick={() => setValor(String(disponivel / 100))}>Máximo</Botao>
          </div>
          <SeletorPrazo rotulo="Prazo do empréstimo (anos)" opcoes={PRAZOS} valor={anos} onChange={setAnos} />
        </div>
        <div>
          <Simulacao
            linhas={[
              { rotulo: 'Parcela por ano', valor: parcela },
              { rotulo: 'Você paga no total', valor: total },
              { rotulo: 'Custo dos juros', valor: total === null ? null : total - amount },
            ]}
            limite={{ usado: valido ? amount : 0, disponivel }}
          />
          <Botao onClick={() => dispatch({ type: 'TAKE_LOAN', amount, years: anos })}>Pedir empréstimo</Botao>
        </div>
      </div>
    </Secao>
  );
}
