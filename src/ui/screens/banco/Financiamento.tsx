import { useState } from 'react';
import { FINANCIAMENTO } from '../../../config/bank';
import { CASA_PRECO } from '../../../config/lifestyle';
import { incomeOfYear } from '../../../engine/bank';
import { firstSacPayment, mortgageRate } from '../../../engine/loans';
import { brl, formatBRL, formatPct } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { Tier4 } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';
import { NOME_TIER, TIERS } from '../vida/textos';

const PRAZOS = [5, 10, 15, 20, 25, 30].filter((p) => p <= FINANCIAMENTO.anosMax);

export function Financiamento() {
  const { state, dispatch } = useGame();
  const [tier, setTier] = useState<Tier4>('economica');
  const [entrada, setEntrada] = useState<string | null>(null);
  const [anos, setAnos] = useState(PRAZOS[0]);
  if (!state) return null;
  const valor = price(CASA_PRECO[tier], state);
  const padrao = Math.ceil(valor * FINANCIAMENTO.entradaMin);
  const entradaCents = entrada === null ? padrao : brl(Number(entrada));
  const financiado = valor - entradaCents;
  const parcela = Number.isInteger(entradaCents) && financiado > 0 ? firstSacPayment(financiado, mortgageRate(state), anos) : null;
  const teto = Math.round(FINANCIAMENTO.fracaoRendaMax * incomeOfYear(state));
  return (
    <Secao
      titulo="Financiamento imobiliário"
      resumo={`Juros de ${formatPct(mortgageRate(state))} ao ano, entrada mínima de ${formatPct(FINANCIAMENTO.entradaMin)}.`}
      regra={`Sistema SAC: a amortização é constante e a parcela cai a cada ano. A primeira parcela não pode passar de ${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda líquida do ano (${formatBRL(teto)}). Prazo de até ${FINANCIAMENTO.anosMax} anos. Se o banco vender a casa (venda forçada), o saldo é quitado com o valor.`}
    >
      <label>
        Tipo de casa
        <select value={tier} onChange={(e) => { setTier(e.target.value as Tier4); setEntrada(null); }}>
          {TIERS.map((t) => <option key={t} value={t}>{`${NOME_TIER[t]} · ${formatBRL(price(CASA_PRECO[t], state))}`}</option>)}
        </select>
      </label>
      <label>
        Entrada (R$)
        <input
          type="number" min={0} step="any" inputMode="decimal"
          value={entrada ?? String(padrao / 100)} onChange={(e) => setEntrada(e.target.value)}
        />
      </label>
      <label>
        Prazo do financiamento (anos)
        <select value={anos} onChange={(e) => setAnos(Number(e.target.value))}>
          {PRAZOS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <p>{`Primeira parcela: ${parcela === null ? '—' : formatBRL(parcela)} · teto (${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda): ${formatBRL(teto)}`}</p>
      <button type="button" className="btn" onClick={() => dispatch({ type: 'FINANCE_HOUSE', tier, downPayment: entradaCents, years: anos })}>Financiar</button>
    </Secao>
  );
}
