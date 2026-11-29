import { useState } from 'react';
import { FELICIDADE_MINIMA_ANO } from '../../config/wellbeing';
import { formatBRL } from '../../engine/money';
import { annualDebtPayments, creditLimit, incomeOfYear } from '../../engine/year';
import { previewHappiness } from '../../engine/wellbeing';
import { Card } from '../components/Card';
import { Money } from '../components/Money';
import { useGame } from '../GameContext';
import { ExtratoAno } from './ExtratoAno';

const DIARIO_MAX = 30;

export function Resumo() {
  const { state, dispatch } = useGame();
  const [extrato, setExtrato] = useState(false);
  if (!state) return null;

  const previa = previewHappiness(state, annualDebtPayments(state), incomeOfYear(state));
  const limite = creditLimit(state);
  const diario = state.log.slice(-DIARIO_MAX).reverse();

  const fimDoAno = () => {
    if (dispatch({ type: 'END_YEAR' }) === null) setExtrato(true);
  };

  return (
    <>
      <Card title="Diário da vida">
        <ul className="lista diario">
          {diario.map((e, i) => (
            <li key={i}><span><strong>{e.age} anos</strong> — {e.text}</span></li>
          ))}
        </ul>
      </Card>
      <Card title="Prévia do fim do ano">
        <p>Felicidade prevista: <span className="num">{previa}</span></p>
        <p>Saldo atual: <Money value={state.cash} /></p>
        <p>Limite do cheque especial: <span className="num">{formatBRL(limite)}</span></p>
        {state.cash < -limite && (
          <p role="status" className="neg">Risco de falência: sua conta passou do limite do cheque especial. Venda bens ou corte gastos antes de fechar o ano.</p>
        )}
        {state.cash < 0 && state.cash >= -limite && (
          <p role="status" className="neg">Conta negativa: você pagará juros do cheque especial (~152% ao ano).</p>
        )}
        {previa < FELICIDADE_MINIMA_ANO && (
          <p role="status" className="neg">Sua felicidade vai ficar abaixo de 50. Faça algum lazer ou cuide das necessidades.</p>
        )}
      </Card>
      <button type="button" className="btn btn-grande" onClick={fimDoAno}>Fim do ano (+1 ano)</button>
      {extrato && state.lastReport && <ExtratoAno report={state.lastReport} onClose={() => setExtrato(false)} />}
    </>
  );
}
