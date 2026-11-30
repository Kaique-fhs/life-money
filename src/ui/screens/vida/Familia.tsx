import { useState } from 'react';
import {
  CHANCE_CONHECER, FESTA, FILHO_CUSTO_MENSAL, FILHO_FAIXAS, NAMORO_MIN_ANOS, PENSAO_FRACAO,
} from '../../../config/family';
import { incomeOfYear } from '../../../engine/bank';
import { familyCostLines } from '../../../engine/family';
import { baseCostLines } from '../../../engine/lifestyle';
import { applyRate, formatBRL, formatPct } from '../../../engine/money';
import { childrenAtHome, price } from '../../../engine/state';
import type { Child, Regime } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';

type Festa = keyof typeof FESTA;
const NOME_FESTA: Record<Festa, string> = { nenhuma: 'Sem festa', simples: 'Festa simples', grande: 'Festa grande' };
const ROTULO_REGIME: Record<Regime, string> = {
  comunhao: 'Comunhão parcial (finanças juntas)',
  separacao: 'Separação de bens (finanças separadas)',
};

function custoMensalFilho(c: Child): number {
  const f = FILHO_FAIXAS;
  const m = FILHO_CUSTO_MENSAL;
  if (c.age <= f.bebeAte) return m.bebe;
  if (c.age <= f.escolaAte) return c.school === 'particular' ? m.escolaParticular : m.escolaPublica;
  return c.college === 'particular' ? m.faculdadeParticular : m.faculdadePublica;
}

function faixa(c: Child): string {
  if (c.age <= FILHO_FAIXAS.bebeAte) return 'creche';
  if (c.age <= FILHO_FAIXAS.escolaAte) return 'escola';
  return 'faculdade';
}

export function Familia() {
  const { state, dispatch } = useGame();
  const [festa, setFesta] = useState<Festa>('simples');
  const [regime, setRegime] = useState<Regime>('comunhao');
  if (!state) return null;
  const { partner, offer, children, tryingChild } = state.family;
  const renda = incomeOfYear(state);
  const gasto = -familyCostLines(state, baseCostLines(state, renda), renda)
    .filter((l) => l.amount < 0).reduce((sum, l) => sum + l.amount, 0);
  const emCasa = childrenAtHome(state);
  const comEx = children.filter((c) => c.withEx && c.age < FILHO_FAIXAS.saiDeCasaAos);
  const pensao = applyRate(renda, PENSAO_FRACAO);
  const anoNamoro = NAMORO_MIN_ANOS === 1 ? 'ano' : 'anos';

  return (
    <Secao
      titulo="Família"
      resumo={`Namoro, casamento e filhos mudam renda, custos e felicidade. Gasto família/ano: ${formatBRL(gasto)}.`}
      regra={`Uma vez por ano pode surgir alguém (chance de ${formatPct(CHANCE_CONHECER)}). Depois de ${NAMORO_MIN_ANOS} ${anoNamoro} de namoro dá para pedir em casamento. Comunhão parcial: as finanças são juntas, o salário do cônjuge entra na sua renda e, no divórcio, metade do que o patrimônio cresceu desde o casamento vai para ele(a). Separação de bens: cada um cuida do seu, o cônjuge paga parte da moradia e do custo de vida e não há partilha. Filhos custam por faixa de idade (creche, escola, faculdade) e você escolhe escola e faculdade pública ou particular. Depois do divórcio, filhos menores ficam com o ex-cônjuge e você paga pensão de ${formatPct(PENSAO_FRACAO)} da renda de trabalho.`}
    >
      {!partner && (offer ? (
        <p>
          {`Você conheceu ${offer.name} (${offer.job}, ${formatBRL(price(offer.monthlyNet, state))}/mês) `}
          <button type="button" className="btn" onClick={() => dispatch({ type: 'ACCEPT_DATE' })}>Começar a namorar</button>
        </p>
      ) : (
        <p>{`Ninguém novo este ano. A cada ano há ${formatPct(CHANCE_CONHECER)} de chance de conhecer alguém.`}</p>
      ))}
      {partner?.stage === 'namoro' && (
        <>
          <p>
            <strong>{`Namorando ${partner.name} (${partner.job}) há ${partner.yearsTogether} ano(s)`}</strong>{' '}
            <button type="button" className="btn" onClick={() => dispatch({ type: 'END_RELATIONSHIP' })}>Terminar namoro</button>
          </p>
          <p>
            <label>
              Festa{' '}
              <select value={festa} onChange={(e) => setFesta(e.target.value as Festa)}>
                {(Object.keys(FESTA) as Festa[]).map((f) => (
                  <option key={f} value={f}>{`${NOME_FESTA[f]} (${formatBRL(price(FESTA[f], state))})`}</option>
                ))}
              </select>
            </label>{' '}
            <label>
              Regime de bens{' '}
              <select value={regime} onChange={(e) => setRegime(e.target.value as Regime)}>
                {(Object.keys(ROTULO_REGIME) as Regime[]).map((r) => <option key={r} value={r}>{ROTULO_REGIME[r]}</option>)}
              </select>
            </label>{' '}
            <button type="button" className="btn" onClick={() => dispatch({ type: 'PROPOSE', party: festa, regime })}>Pedir em casamento</button>
          </p>
        </>
      )}
      {partner?.stage === 'casado' && (
        <>
          <p><strong>{`Casado com ${partner.name} (${partner.job})`}</strong></p>
          <p>{`${formatBRL(price(partner.monthlyNet, state))}/mês · finanças: ${partner.regime === 'comunhao' ? 'juntas' : 'separadas'}`}</p>
          <p>
            <button
              type="button"
              className="btn"
              aria-pressed={tryingChild}
              onClick={() => dispatch({ type: 'TRY_CHILD', on: !tryingChild })}
            >
              Tentar ter filho
            </button>{' '}
            <button type="button" className="btn" onClick={() => dispatch({ type: 'DIVORCE' })}>Divorciar</button>
          </p>
        </>
      )}
      {(emCasa.length > 0 || comEx.length > 0) && (
        <ul className="lista">
          {emCasa.map((c) => {
            const i = children.indexOf(c);
            const escola = c.age > FILHO_FAIXAS.bebeAte && c.age <= FILHO_FAIXAS.escolaAte;
            const faculdade = c.age > FILHO_FAIXAS.escolaAte;
            return (
              <li key={`${c.name}-${i}`}>
                <span>{`${c.name}, ${c.age} anos · ${faixa(c)} · ${formatBRL(price(custoMensalFilho(c), state))}/mês`}</span>
                {escola && (
                  <select
                    aria-label={`Escola de ${c.name}`}
                    value={c.school}
                    onChange={(e) => dispatch({ type: 'SET_SCHOOL', index: i, school: e.target.value as Child['school'] })}
                  >
                    <option value="publica">Escola pública</option>
                    <option value="particular">Escola particular</option>
                  </select>
                )}
                {faculdade && (
                  <select
                    aria-label={`Faculdade de ${c.name}`}
                    value={c.college}
                    onChange={(e) => dispatch({ type: 'SET_SCHOOL', index: i, college: e.target.value as Child['college'] })}
                  >
                    <option value="publica">Faculdade pública</option>
                    <option value="particular">Faculdade particular</option>
                  </select>
                )}
              </li>
            );
          })}
          {comEx.map((c, i) => (
            <li key={`ex-${c.name}-${i}`}>
              <span>{`${c.name}, ${c.age} anos · com o ex-cônjuge`}</span>
            </li>
          ))}
        </ul>
      )}
      {state.family.alimony && comEx.length > 0 && <p>{`Pensão: ${formatBRL(pensao)}/ano`}</p>}
    </Secao>
  );
}
