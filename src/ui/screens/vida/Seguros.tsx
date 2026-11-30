import { FRANQUIA_AUTO, PLANO_SAUDE_REDUZ, RESIDENCIAL_CONSERTO_COBRE } from '../../../config/events';
import {
  PLANO_SAUDE_MENSAL, PLANO_SAUDE_POR_FILHO_MENSAL, SEGURO_AUTO_FRACAO, SEGURO_RESIDENCIAL_FRACAO, SEGURO_RESIDENCIAL_MIN_ANUAL,
  SEGURO_VIDA_MENSAL, SEGUROS,
} from '../../../config/insurance';
import { INSURANCE_IDS, insuranceAnnualCost } from '../../../engine/insurance';
import { formatBRL, formatPct } from '../../../engine/money';
import { price } from '../../../engine/state';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';

export function Seguros() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  return (
    <Secao
      titulo="Seguros"
      resumo="Contratado agora, vale a partir do próximo ano: é cobrado na abertura do ano e protege dos imprevistos daquele ano. Desligue para não renovar (sem reembolso)."
      regra={`Vale a partir do próximo ano: o seguro contratado é cobrado na abertura do ano, antes do sorteio dos imprevistos, e renova sozinho até você desligar (sem reembolso). Plano de saúde: ${formatBRL(price(PLANO_SAUDE_MENSAL, state))}/mês mais ${formatBRL(price(PLANO_SAUDE_POR_FILHO_MENSAL, state))} por filho em casa; paga ${formatPct(1 - PLANO_SAUDE_REDUZ)} do custo e da perda de saúde de doença, acidente e filho doente. Seguro auto: ${formatPct(SEGURO_AUTO_FRACAO)} do valor do carro por ano; você paga só ${formatPct(FRANQUIA_AUTO)} da batida. Seguro residencial: ${formatPct(SEGURO_RESIDENCIAL_FRACAO)} do valor da casa por ano (mínimo ${formatBRL(price(SEGURO_RESIDENCIAL_MIN_ANUAL, state))}); cobre ${formatPct(RESIDENCIAL_CONSERTO_COBRE)} do conserto e a enchente inteira. Seguro de vida: ${formatBRL(price(SEGURO_VIDA_MENSAL, state))}/mês; deixa legado para a família e cobre o custo de morte na família. Auto exige carro; residencial exige casa própria ou aluguel.`}
    >
      <ul className="lista lista-seguros">
        {INSURANCE_IDS.map((id) => {
          const seg = SEGUROS[id];
          const semBem = (id === 'auto' && !state.car) || (id === 'residencial' && state.housing.kind === 'pais');
          return (
            <li key={id}>
              <button
                type="button"
                className="btn"
                aria-pressed={state.insurance[id]}
                disabled={semBem && !state.insurance[id]}
                onClick={() => dispatch({ type: 'TOGGLE_INSURANCE', id })}
              >
                {`${seg.nome}: ${state.insurance[id] ? 'Contratado' : 'Não contratado'}`}
              </button>{' '}
              {semBem ? <span>não se aplica</span> : <span>{`${formatBRL(insuranceAnnualCost(state, id))}/ano`}</span>}
              <br />
              <small>{`Protege: ${seg.protege}`}</small>
            </li>
          );
        })}
      </ul>
    </Secao>
  );
}
