import { CARRO_CUSTO_ANUAL_FRACAO, CARRO_PRECO, EXTRA_CARRO, TRANSPORTE_PUBLICO_MENSAL } from '../../../config/lifestyle';
import { IDADE_CARRO, SEM_CARRO } from '../../../config/wellbeing';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';
import { CARROS, NOME_CARRO } from './textos';

export function Transporte() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state) return null;
  const car = state.car;
  return (
    <Secao
      titulo="Transporte"
      resumo={`Sem carro você usa transporte público (${formatBRL(price(TRANSPORTE_PUBLICO_MENSAL, state))}/mês) e perde ${Math.abs(SEM_CARRO)} 😊/ano a partir dos ${IDADE_CARRO}.`}
      regra={`A partir dos ${IDADE_CARRO} anos, não ter carro tira ${Math.abs(SEM_CARRO)} de felicidade por ano. O carro perde valor todo ano e custa ${Math.round(CARRO_CUSTO_ANUAL_FRACAO * 100)}% do valor atual por ano. Ao trocar de carro, o antigo é vendido pelo valor de hoje.`}
    >
      <p>
        <strong>
          {car
            ? `Carro ${NOME_CARRO[car.tier]} · vale ${formatBRL(car.value)} · custa ${formatBRL(Math.round(car.value * CARRO_CUSTO_ANUAL_FRACAO))}/ano`
            : 'Transporte público'}
        </strong>
      </p>
      {car && <button type="button" className="btn" onClick={() => dispatch({ type: 'SELL_CAR' })}>Vender carro</button>}
      <ul className="opcoes">
        {CARROS.map((tier) => (
          <Opcao
            key={tier}
            titulo={`Carro ${NOME_CARRO[tier]}`}
            fatos={[formatBRL(price(CARRO_PRECO[tier], state)), `+${EXTRA_CARRO[tier]} 😊/ano`]}
          >
            <button type="button" className="btn" onClick={() => dispatch({ type: 'BUY_CAR', tier, pay: forma })}>{`Comprar carro ${NOME_CARRO[tier]}`}</button>
          </Opcao>
        ))}
      </ul>
    </Secao>
  );
}
