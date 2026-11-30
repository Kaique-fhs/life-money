import { useState } from 'react';
import { ROTATIVO_JUROS_MES } from '../../config/bank';
import { FELICIDADE_MINIMA_ANO } from '../../config/wellbeing';
import { RETIRADA_SEGURA } from '../../config/retirement';
import { closingProjection } from '../../engine/bank';
import { compound, formatBRL, formatPct } from '../../engine/money';
import { safeWithdrawal } from '../../engine/retirement';
import { investedWealth } from '../../engine/state';
import { annualDebtPayments, creditLimit, incomeOfYear } from '../../engine/year';
import { previewHappiness } from '../../engine/wellbeing';
import { Card } from '../components/Card';
import { Money } from '../components/Money';
import { useGame } from '../GameContext';
import { ExtratoAno } from './ExtratoAno';
import { FASE } from './investir/fases';

const DIARIO_MAX = 30;

export function Resumo() {
  const { state, dispatch } = useGame();
  const [extrato, setExtrato] = useState(false);
  if (!state) return null;

  const p = closingProjection(state);
  const previa = previewHappiness(p.state, annualDebtPayments(p.state), incomeOfYear(state));
  const limite = creditLimit(state);
  const { ipca, selic, phase } = state.economy.current;
  const pendentes = state.events.cards.filter((c) => !c.resolved).length;
  const diario = state.log.slice(-DIARIO_MAX).reverse();

  const fimDoAno = () => {
    if (dispatch({ type: 'END_YEAR' }) === null) setExtrato(true);
  };

  return (
    <>
      {pendentes > 0 && (
        <Card>
          <p>{`Você tem ${pendentes} acontecimento${pendentes === 1 ? '' : 's'} para ver na aba Eventos.`}</p>
        </Card>
      )}
      <Card title="Diário da vida">
        <ul className="lista diario">
          {diario.map((e, i) => (
            <li key={i}><span><strong>{e.age} anos</strong> — {e.text}</span></li>
          ))}
        </ul>
      </Card>
      <Card title="Economia do ano">
        <p>{`IPCA ${formatPct(ipca)} · Selic ${formatPct(selic)} · Fase ${FASE[phase]}`}</p>
      </Card>
      <Card title="Prévia do fim do ano">
        {state.retired && (
          <p>{`Aposentado: vive de rendimentos. Retirada segura de ${formatPct(RETIRADA_SEGURA)} ao ano: ${formatBRL(safeWithdrawal(state))}.`}</p>
        )}
        <p>Felicidade prevista: <span className="num">{previa}</span></p>
        <p>Saldo atual: <Money value={state.cash} /></p>
        <p>Saldo depois dos juros: <Money value={p.cashAfter} /></p>
        <p>Limite do cheque especial: <span className="num">{formatBRL(limite)}</span></p>
        {p.bankrupt && (
          <p role="status" className="neg">{`Risco de falência: com os juros, sua conta fecha o ano em ${formatBRL(p.cashAfter)}, além do limite de ${formatBRL(p.limit)}, e seus bens não cobrem a diferença. Pague dívidas, venda bens ou corte gastos antes de fechar o ano.`}</p>
        )}
        {!p.bankrupt && p.forcedSale && (
          <p role="status" className="neg">{`Venda forçada: com os juros, sua conta fecha o ano em ${formatBRL(p.cashAfter)}, além do limite de ${formatBRL(p.limit)}. ${investedWealth(state) > 0 ? 'O banco vai vender seus investimentos e bens.' : 'O banco vai vender seu carro ou sua casa.'}`}</p>
        )}
        {!p.bankrupt && !p.forcedSale && p.cashAfter < 0 && (
          <p role="status" className="neg">{`Conta negativa: você pagará juros do cheque especial (${formatPct(compound(state.bank.overdraftRate, 12))} ao ano).`}</p>
        )}
        {(state.bank.revolving > 0 || state.bank.cardInvoice > Math.max(0, state.cash)) && (
          <p role="status" className="neg">{`Cartão: o que não for pago vira rotativo a ${formatPct(compound(ROTATIVO_JUROS_MES, 12))} ao ano.`}</p>
        )}
        {previa < FELICIDADE_MINIMA_ANO && (
          <p role="status" className="neg">{`Sua felicidade vai ficar abaixo de ${FELICIDADE_MINIMA_ANO}. Faça algum lazer ou cuide das necessidades.`}</p>
        )}
      </Card>
      <button type="button" className="btn btn-grande" onClick={fimDoAno}>Fim do ano (+1 ano)</button>
      {extrato && state.lastReport && <ExtratoAno report={state.lastReport} onClose={() => setExtrato(false)} />}
    </>
  );
}
