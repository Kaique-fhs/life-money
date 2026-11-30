import { ALUGUEL_MENSAL, CASA_PRECO, EXTRA_CASA_PROPRIA } from '../../../config/lifestyle';
import { ALUGUEL, IDADE_PAIS_PENALIDADE, SEM_MORADIA } from '../../../config/wellbeing';
import { CORRETAGEM_IMOVEL } from '../../../config/investments';
import { formatBRL, formatPct } from '../../../engine/money';
import { moveOutMonthlyCost } from '../../../engine/lifestyle';
import { price } from '../../../engine/state';
import { creditLimit } from '../../../engine/year';
import { Opcao } from '../../components/Opcao';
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
    <>
      <Secao
        titulo="Onde você mora"
        resumo="Onde você mora muda o custo de vida e a felicidade todo ano."
        regra={`Com os pais não custa aluguel e não tira felicidade até os ${IDADE_PAIS_PENALIDADE - 1} anos; depois tira ${Math.abs(SEM_MORADIA)} por ano. Aluguel tira ${Math.abs(ALUGUEL)} por ano. Casa própria rende felicidade e pode ser comprada à vista aqui ou financiada na aba Banco. Se, depois dos juros, a conta passar do limite do cheque especial no fim do ano, o banco vende seus bens; se não bastar, é falência.`}
      >
        <p><strong>{atual}</strong></p>
        {h.kind === 'aluguel' && (
          <p>{`Seu aluguel: ${formatBRL(Math.round(price(ALUGUEL_MENSAL[h.tier], state) * state.events.rentFactor))}/mês${state.events.rentFactor > 1 ? ' (reajustado)' : ''}`}</p>
        )}
        {h.kind === 'propria' && (
          <>
            <p>{`Vender rende ${formatBRL(h.value)}, com corretagem de ${formatPct(CORRETAGEM_IMOVEL)} e IR sobre o lucro. Você volta a morar com os pais.`}</p>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'SELL_HOUSE' })}>Vender casa</button>
          </>
        )}
        <p className="nota">{`Limite do cheque especial neste ano: ${formatBRL(creditLimit(state))}`}</p>
      </Secao>

      <Secao
        titulo="Alugar"
        resumo={`Aluguel tira ${Math.abs(ALUGUEL)} de felicidade por ano. O total inclui custo de vida e transporte.`}
        regra={`Ao sair da casa dos pais você passa a pagar aluguel, custo de vida e transporte. Com os pais não há aluguel, mas a partir dos ${IDADE_PAIS_PENALIDADE} anos isso tira ${Math.abs(SEM_MORADIA)} de felicidade por ano.`}
      >
        <ul className="opcoes">
          <Opcao titulo="Morar com os pais" fatos={['R$ 0', `${menos(SEM_MORADIA)} 😊/ano a partir dos ${IDADE_PAIS_PENALIDADE}`]}>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'SET_HOUSING', housing: { kind: 'pais' } })}>Morar com os pais</button>
          </Opcao>
          {TIERS.map((tier) => (
            <Opcao
              key={`a-${tier}`}
              titulo={`Aluguel ${NOME_TIER[tier]}`}
              fatos={[`${formatBRL(price(ALUGUEL_MENSAL[tier], state))}/mês`, `${menos(ALUGUEL)} 😊/ano`]}
              nota={`${formatBRL(moveOutMonthlyCost(state, tier))}/mês no total`}
            >
              <button type="button" className="btn" onClick={() => dispatch({ type: 'SET_HOUSING', housing: { kind: 'aluguel', tier } })}>{`Alugar ${NOME_TIER[tier]}`}</button>
            </Opcao>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Comprar à vista"
        resumo="Ter casa rende felicidade todo ano. Para financiar, use a aba Banco."
        regra="Comprar à vista tira o valor inteiro da conta. A casa entra no seu patrimônio e pode ser vendida depois, com corretagem e IR sobre o lucro."
      >
        <ul className="opcoes">
          {TIERS.map((tier) => (
            <Opcao
              key={`c-${tier}`}
              titulo={`Casa ${NOME_TIER[tier]}`}
              fatos={[formatBRL(price(CASA_PRECO[tier], state)), `+${EXTRA_CASA_PROPRIA[tier]} 😊/ano`]}
            >
              <button type="button" className="btn" onClick={() => dispatch({ type: 'BUY_HOUSE', tier })}>{`Comprar casa ${NOME_TIER[tier]}`}</button>
            </Opcao>
          ))}
        </ul>
      </Secao>
    </>
  );
}
