import { ASSINATURAS } from '../../../config/lifestyle';
import { subscriptionCostLines } from '../../../engine/lifestyle';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { SubscriptionId } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';

const IDS = Object.keys(ASSINATURAS) as SubscriptionId[];

export function Assinaturas() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const provisionado = -subscriptionCostLines(state).reduce((sum, l) => sum + l.amount, 0);
  return (
    <Secao
      titulo="Assinaturas"
      resumo="Ligar e desligar não cobra nada; no fim do ano sai o ano inteiro das que estiverem ligadas."
      regra="Cada assinatura ligada dá felicidade por ano (a academia também dá saúde). O ganho diminui a cada ano seguido, até +1."
    >
      <ul className="lista">
        {IDS.map((id) => {
          const a = ASSINATURAS[id];
          return (
            <li key={id}>
              <label>
                <input
                  type="checkbox"
                  role="switch"
                  checked={state.subscriptions[id]}
                  onChange={() => dispatch({ type: 'TOGGLE_SUBSCRIPTION', id })}
                />
                {` ${a.nome} · ${formatBRL(price(a.custoAnual, state))}/ano · +${a.felicidade} felicidade/ano`}
              </label>
            </li>
          );
        })}
      </ul>
      <p className="nota">{`Provisionado para o fim do ano: ${formatBRL(provisionado)}`}</p>
    </Secao>
  );
}
