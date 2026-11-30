import { LAZER } from '../../../config/lifestyle';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { LeisureId } from '../../../engine/types';
import { Botao } from '../../components/Botao';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';

const IDS = Object.keys(LAZER) as LeisureId[];

export function Lazer() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state) return null;
  return (
    <Secao
      icone="🎉"
      titulo="Lazer do ano"
      resumo="Qualquer lazer no ano evita a perda de felicidade por ficar sem lazer. Cada um pode ser feito uma vez por ano."
      regra="Lazer dá felicidade e um pouco de saúde. Os extras rendem menos a cada ano seguido. Passar o ano sem nenhum lazer tira felicidade."
    >
      <div className="grade-botoes">
        {IDS.map((id) => {
          const feito = state.leisureThisYear.includes(id);
          const l = LAZER[id];
          return (
            <Botao
              key={id}
              aria-pressed={feito}
              onClick={() => dispatch({ type: 'DO_LEISURE', id, pay: forma })}
            >
              <span className="botao-nome">{l.nome}</span>
              <span className="botao-fatos">{`${formatBRL(price(l.custo, state))} · +${l.felicidade} 😊${feito ? ' · feito ✓' : ''}`}</span>
            </Botao>
          );
        })}
      </div>
    </Secao>
  );
}
