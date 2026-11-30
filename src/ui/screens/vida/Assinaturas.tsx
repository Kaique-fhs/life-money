import { ASSINATURAS } from '../../../config/lifestyle';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { SubscriptionId } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';

const IDS = Object.keys(ASSINATURAS) as SubscriptionId[];

export function Assinaturas() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state) return null;
  return (
    <Secao
      titulo="Assinaturas"
      resumo="Pagas uma vez por ano ao ligar; desligue quando não quiser mais."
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
                  onChange={() => dispatch({ type: 'TOGGLE_SUBSCRIPTION', id, pay: forma })}
                />
                {` ${a.nome} · ${formatBRL(price(a.custoAnual, state))}/ano · +${a.felicidade} felicidade/ano`}
              </label>
            </li>
          );
        })}
      </ul>
    </Secao>
  );
}
