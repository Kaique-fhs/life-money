import { SEGUROS } from '../../../config/insurance';
import { INSURANCE_IDS, insuranceAnnualCost } from '../../../engine/insurance';
import { formatBRL } from '../../../engine/money';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';

export function Seguros() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state) return null;
  return (
    <Secao
      titulo="Seguros"
      resumo="Pagos uma vez por ano ao ligar; protegem de imprevistos. Desligue quando não quiser mais."
      regra="Cada seguro ligado reduz ou cobre o custo de certos imprevistos (veja Imprevistos possíveis na aba Eventos). Auto exige carro; residencial exige casa própria ou aluguel."
    >
      <ul className="lista">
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
                onClick={() => dispatch({ type: 'TOGGLE_INSURANCE', id, pay: forma })}
              >
                {seg.nome}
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
