import { ALUGUEL_MENSAL, CASA_PRECO, EXTRA_CASA_PROPRIA } from '../../../config/lifestyle';
import { ALUGUEL, IDADE_PAIS_PENALIDADE, SEM_MORADIA } from '../../../config/wellbeing';
import { CORRETAGEM_IMOVEL } from '../../../config/investments';
import { formatBRL, formatPct } from '../../../engine/money';
import { moveOutMonthlyCost } from '../../../engine/lifestyle';
import { price } from '../../../engine/state';
import { creditLimit } from '../../../engine/year';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { menos, NOME_TIER, TIERS } from './textos';

export function Moradia() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const h = state.housing;
  const atual = h.kind === 'pais' ? 'Morando com os pais'
    : h.kind === 'aluguel' ? `Morando de aluguel (${NOME_TIER[h.tier]})`
      : `Casa própria (${NOME_TIER[h.tier]})`;
  return (
    <Secao
      titulo="Moradia"
      resumo="Onde você mora muda o custo de vida e a felicidade todo ano."
      regra={`Com os pais não custa aluguel e não tira felicidade até os ${IDADE_PAIS_PENALIDADE - 1} anos; depois tira ${Math.abs(SEM_MORADIA)} por ano. Aluguel tira ${Math.abs(ALUGUEL)} por ano. Casa própria rende felicidade e pode ser comprada à vista aqui ou financiada na aba Banco.`}
    >
      <p><strong>{atual}</strong></p>
      {h.kind === 'aluguel' && (
        <p>{`Seu aluguel: ${formatBRL(Math.round(price(ALUGUEL_MENSAL[h.tier], state) * state.events.rentFactor))}/mês${state.events.rentFactor > 1 ? ' (reajustado)' : ''}`}</p>
      )}
      {h.kind === 'propria' && (
        <p>
          {`Vender a casa rende ${formatBRL(h.value)}, com corretagem de ${formatPct(CORRETAGEM_IMOVEL)} e IR sobre o lucro. Você volta a morar com os pais. `}
          <button type="button" className="btn" onClick={() => dispatch({ type: 'SELL_HOUSE' })}>Vender casa</button>
        </p>
      )}
      <p>{`Limite do cheque especial neste ano: ${formatBRL(creditLimit(state))}. Se, depois dos juros, a conta passar disso no fim do ano, o banco vende seus bens; se não bastar, é falência.`}</p>
      <ul className="lista">
        <li>
          <span>{`Morar com os pais · R$ 0 · ${menos(SEM_MORADIA)} de felicidade/ano a partir dos ${IDADE_PAIS_PENALIDADE}`}</span>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'SET_HOUSING', housing: { kind: 'pais' } })}>Morar com os pais</button>
        </li>
        {TIERS.map((tier) => (
          <li key={`a-${tier}`}>
            <span>{`Aluguel ${NOME_TIER[tier]} · ${formatBRL(price(ALUGUEL_MENSAL[tier], state))}/mês · ${menos(ALUGUEL)} de felicidade/ano · saindo da casa dos pais custa ${formatBRL(moveOutMonthlyCost(state, tier))}/mês no total (aluguel + custo de vida + transporte)`}</span>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'SET_HOUSING', housing: { kind: 'aluguel', tier } })}>{`Alugar ${NOME_TIER[tier]}`}</button>
          </li>
        ))}
        {TIERS.map((tier) => (
          <li key={`c-${tier}`}>
            <span>{`Casa ${NOME_TIER[tier]} à vista · ${formatBRL(price(CASA_PRECO[tier], state))} · +${EXTRA_CASA_PROPRIA[tier]} de felicidade/ano`}</span>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'BUY_HOUSE', tier })}>{`Comprar casa ${NOME_TIER[tier]}`}</button>
          </li>
        ))}
      </ul>
    </Secao>
  );
}
