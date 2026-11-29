import { useState } from 'react';
import { annualDebtPayments, incomeOfYear } from '../../engine/year';
import { previewHappiness } from '../../engine/wellbeing';
import { Card } from '../components/Card';
import { Money } from '../components/Money';
import { useGame } from '../GameContext';
import { ExtratoAno } from './ExtratoAno';

const DIARIO_MAX = 30;
const FELICIDADE_ALERTA = 50;

export function Resumo() {
  const { state, dispatch } = useGame();
  const [extrato, setExtrato] = useState(false);
  if (!state) return null;

  const previa = previewHappiness(state, annualDebtPayments(state), incomeOfYear(state));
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
        {previa < FELICIDADE_ALERTA && (
          <p role="status" className="neg">Sua felicidade vai ficar abaixo de 50. Faça algum lazer ou cuide das necessidades.</p>
        )}
      </Card>
      <button type="button" className="btn btn-grande" onClick={fimDoAno}>Fim do ano (+1 ano)</button>
      {extrato && state.lastReport && <ExtratoAno report={state.lastReport} onClose={() => setExtrato(false)} />}
    </>
  );
}
