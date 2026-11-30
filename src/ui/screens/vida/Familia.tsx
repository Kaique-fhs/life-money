import { useState } from 'react';
import {
  CHANCE_CONHECER, FESTA, FILHO_FAIXAS, NAMORO_MIN_ANOS, PENSAO_FRACAO,
} from '../../../config/family';
import { playerWorkIncome } from '../../../engine/bank';
import { childMonthlyCost, divorceSettlement, familyCostLines } from '../../../engine/family';
import { baseCostLines } from '../../../engine/lifestyle';
import { formatBRL, formatPct } from '../../../engine/money';
import { childrenAtHome, price } from '../../../engine/state';
import type { Child, Regime } from '../../../engine/types';
import { Botao } from '../../components/Botao';
import { Campo } from '../../components/Campo';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';

type Festa = keyof typeof FESTA;
const NOME_FESTA: Record<Festa, string> = { nenhuma: 'Sem festa', simples: 'Festa simples', grande: 'Festa grande' };
const ROTULO_REGIME: Record<Regime, string> = {
  comunhao: 'Comunhão parcial (finanças juntas)',
  separacao: 'Separação de bens (finanças separadas)',
};

export function Familia() {
  const { state, dispatch } = useGame();
  const [festa, setFesta] = useState<Festa>('simples');
  const [regime, setRegime] = useState<Regime>('comunhao');
  const [divorciando, setDivorciando] = useState(false);
  if (!state) return null;
  const { partner, offer, children, tryingChild } = state.family;
  const renda = playerWorkIncome(state);
  const custos = familyCostLines(state, baseCostLines(state, renda), renda);
  const gasto = -custos.filter((l) => l.amount < 0).reduce((sum, l) => sum + l.amount, 0);
  const emCasa = childrenAtHome(state);
  const comEx = children.filter((c) => c.withEx && c.age < FILHO_FAIXAS.saiDeCasaAos);
  const pensao = -(custos.find((l) => l.label === 'Pensão alimentícia')?.amount ?? 0);
  const partilha = divorceSettlement(state);
  const anoNamoro = NAMORO_MIN_ANOS === 1 ? 'ano' : 'anos';

  return (
    <Secao
      icone="👨‍👩‍👧"
      titulo="Família"
      resumo={`Namoro, casamento e filhos mudam renda, custos e felicidade. Gasto família/ano: ${formatBRL(gasto)}.`}
      regra={`Uma vez por ano pode surgir alguém (chance de ${formatPct(CHANCE_CONHECER)}). Depois de ${NAMORO_MIN_ANOS} ${anoNamoro} de namoro dá para pedir em casamento. Comunhão parcial: as finanças são juntas, o salário do cônjuge entra na sua renda e, no divórcio, metade do que o patrimônio cresceu desde o casamento vai para ele(a). Separação de bens: cada um cuida do seu, o cônjuge paga parte da moradia e do custo de vida e não há partilha. Filhos custam por faixa de idade (creche, escola, faculdade) e você escolhe escola e faculdade pública ou particular. Depois do divórcio, filhos menores ficam com o ex-cônjuge e você paga pensão de ${formatPct(PENSAO_FRACAO)} da renda de trabalho.`}
    >
      {!partner && (offer ? (
        <p>
          {`Você conheceu ${offer.name} (${offer.job}, ${formatBRL(price(offer.monthlyNet, state))}/mês) `}
          <Botao onClick={() => dispatch({ type: 'ACCEPT_DATE' })}>Começar a namorar</Botao>
        </p>
      ) : (
        <p>{`Ninguém novo este ano. A cada ano há ${formatPct(CHANCE_CONHECER)} de chance de conhecer alguém.`}</p>
      ))}
      {partner?.stage === 'namoro' && (
        <>
          <p>
            <strong>{`Namorando ${partner.name} (${partner.job}) há ${partner.yearsTogether} ano(s)`}</strong>{' '}
            <Botao onClick={() => dispatch({ type: 'END_RELATIONSHIP' })}>Terminar namoro</Botao>
          </p>
          <div className="campos">
            <Campo rotulo="Festa">
              {(id) => (
                <select id={id} value={festa} onChange={(e) => setFesta(e.target.value as Festa)}>
                  {(Object.keys(FESTA) as Festa[]).map((f) => (
                    <option key={f} value={f}>{`${NOME_FESTA[f]} (${formatBRL(price(FESTA[f], state))})`}</option>
                  ))}
                </select>
              )}
            </Campo>
            <Campo rotulo="Regime de bens">
              {(id) => (
                <select id={id} value={regime} onChange={(e) => setRegime(e.target.value as Regime)}>
                  {(Object.keys(ROTULO_REGIME) as Regime[]).map((r) => <option key={r} value={r}>{ROTULO_REGIME[r]}</option>)}
                </select>
              )}
            </Campo>
            <Botao onClick={() => dispatch({ type: 'PROPOSE', party: festa, regime })}>Pedir em casamento</Botao>
          </div>
        </>
      )}
      {partner?.stage === 'casado' && (
        <>
          <p><strong>{`Casado com ${partner.name} (${partner.job})`}</strong></p>
          <p>{`${formatBRL(price(partner.monthlyNet, state))}/mês · finanças: ${partner.regime === 'comunhao' ? 'juntas' : 'separadas'}`}</p>
          <p>
            <Botao
              aria-pressed={tryingChild}
              onClick={() => dispatch({ type: 'TRY_CHILD', on: !tryingChild })}
            >
              Tentar ter filho
            </Botao>{' '}
            {!divorciando && <Botao onClick={() => setDivorciando(true)}>Divorciar</Botao>}
          </p>
          {divorciando && (
            <p>
              {partilha > 0
                ? `Divorciar-se divide o patrimônio: a partilha estimada é de ${formatBRL(partilha)}, paga com o saldo e, se faltar, com a venda de ativos. Confirmar?`
                : 'Divorciar-se encerra o casamento. Confirmar?'}{' '}
              <Botao onClick={() => { setDivorciando(false); dispatch({ type: 'DIVORCE' }); }}>Confirmar divórcio</Botao>{' '}
              <Botao onClick={() => setDivorciando(false)}>Cancelar</Botao>
            </p>
          )}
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
                <span>{`${c.name}, ${c.age} anos · ${childMonthlyCost(state, c).faixa} · ${formatBRL(childMonthlyCost(state, c).mensal)}/mês`}</span>
                {escola && (
                  <Campo rotulo={`Escola de ${c.name}`}>
                    {(id) => (
                      <select
                        id={id}
                        value={c.school}
                        onChange={(e) => dispatch({ type: 'SET_SCHOOL', index: i, school: e.target.value as Child['school'] })}
                      >
                        <option value="publica">Escola pública</option>
                        <option value="particular">Escola particular</option>
                      </select>
                    )}
                  </Campo>
                )}
                {faculdade && (
                  <Campo rotulo={`Faculdade de ${c.name}`}>
                    {(id) => (
                      <select
                        id={id}
                        value={c.college}
                        onChange={(e) => dispatch({ type: 'SET_SCHOOL', index: i, college: e.target.value as Child['college'] })}
                      >
                        <option value="publica">Faculdade pública</option>
                        <option value="particular">Faculdade particular</option>
                      </select>
                    )}
                  </Campo>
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
