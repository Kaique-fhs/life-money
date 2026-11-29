import { INFLUENCER } from '../../../config/careers';
import { viralChance } from '../../../engine/careers';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';

export function Influenciador() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state || state.career.current !== 'influenciador') return null;
  const nivel = state.career.influencer.equipment;
  const custo = formatBRL(price(INFLUENCER.equipamentoCusto, state));
  return (
    <Secao
      titulo="Influenciador"
      resumo={`Equipamento nível ${nivel}/${INFLUENCER.equipamentoMax}`}
      regra={`Cada nível de equipamento aumenta a chance anual de viralizar. Viralizar multiplica sua receita por ${INFLUENCER.multiplicadorViral}, até ${INFLUENCER.multiplicadorMax} vezes.`}
    >
      <p>{`Chance de viralizar: ${Math.round(viralChance(nivel) * 100)}% por ano`}</p>
      <button type="button" className="btn" onClick={() => dispatch({ type: 'BUY_INFLUENCER_GEAR', pay: forma })}>{`Comprar equipamento (${custo})`}</button>
    </Secao>
  );
}
