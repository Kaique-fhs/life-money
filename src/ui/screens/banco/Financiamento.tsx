import { useState } from 'react';
import { FINANCIAMENTO } from '../../../config/bank';
import { CASA_PRECO } from '../../../config/lifestyle';
import { incomeOfYear } from '../../../engine/bank';
import { firstSacPayment, mortgageRate } from '../../../engine/loans';
import { brl, formatBRL, formatPct } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { Tier4 } from '../../../engine/types';
import { Botao } from '../../components/Botao';
import { Campo } from '../../components/Campo';
import { CampoDinheiro } from '../../components/CampoDinheiro';
import { SeletorPrazo } from '../../components/SeletorPrazo';
import { Simulacao } from '../../components/Simulacao';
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
      icone="🏠"
      titulo="Financiamento imobiliário"
      resumo={`Juros de ${formatPct(mortgageRate(state))} ao ano, entrada mínima de ${formatPct(FINANCIAMENTO.entradaMin)}.`}
      regra={`Sistema SAC: a amortização é constante e a parcela cai a cada ano. A primeira parcela não pode passar de ${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda líquida do ano (${formatBRL(teto)}). Prazo de até ${FINANCIAMENTO.anosMax} anos. Se o banco vender a casa (venda forçada), o saldo é quitado com o valor.`}
    >
      <div className="form-colunas">
        <div>
          <Campo rotulo="Tipo de casa">
            {(id) => (
              <select id={id} value={tier} onChange={(e) => { setTier(e.target.value as Tier4); setEntrada(null); }}>
                {TIERS.map((t) => <option key={t} value={t}>{`${NOME_TIER[t]} · ${formatBRL(price(CASA_PRECO[t], state))}`}</option>)}
              </select>
            )}
          </Campo>
          <CampoDinheiro rotulo="Entrada (R$)" valor={entrada ?? String(padrao / 100)} onChange={setEntrada} />
          <SeletorPrazo rotulo="Prazo do financiamento (anos)" opcoes={PRAZOS} valor={anos} onChange={setAnos} />
        </div>
        <div>
          <Simulacao
            linhas={[
              { rotulo: 'Valor da casa', valor },
              { rotulo: 'Valor financiado', valor: financiado > 0 ? financiado : null },
              { rotulo: 'Primeira parcela', valor: parcela, destaque: true },
              { rotulo: `Teto da parcela (${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda)`, valor: teto },
            ]}
          />
          <Botao onClick={() => dispatch({ type: 'FINANCE_HOUSE', tier, downPayment: entradaCents, years: anos })}>Financiar</Botao>
        </div>
      </div>
    </Secao>
  );
}
