import { CORRETAGEM_IMOVEL, IMOVEL_ALUGUEL, IR_ALUGUEL } from '../../../config/investments';
import { CASA_PRECO, NOME_IMOVEL } from '../../../config/lifestyle';
import { formatBRL, formatPct } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { Tier4 } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

const TIERS = Object.keys(CASA_PRECO) as Tier4[];

export function Imoveis() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  return (
    <Secao
      titulo="Imóveis para alugar"
      resumo={`${state.rentals.length} ${state.rentals.length === 1 ? 'imóvel alugado' : 'imóveis alugados'}.`}
      regra={`O aluguel bruto é uma porcentagem do valor do imóvel por ano, com IR de ${formatPct(IR_ALUGUEL)} sobre o aluguel. Ao vender, há corretagem de ${formatPct(CORRETAGEM_IMOVEL)} e IR sobre o lucro.`}
    >
      <ul className="lista lista-bloco">
        {TIERS.map((t) => (
          <li key={t} className="posicao">
            <span>{`Imóvel ${NOME_IMOVEL[t]}: ${formatBRL(price(CASA_PRECO[t], state))} · aluguel bruto de ${formatPct(IMOVEL_ALUGUEL[t])} ao ano`}</span>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'BUY_RENTAL', tier: t })}>{`Comprar imóvel ${NOME_IMOVEL[t]}`}</button>
          </li>
        ))}
      </ul>
      <h3>Seus imóveis</h3>
      {state.rentals.length === 0
        ? <p>Nenhum imóvel para alugar.</p>
        : (
          <ul className="lista lista-bloco">
            {state.rentals.map((r) => (
              <li key={r.id} className="posicao">
                <span>{`Imóvel ${NOME_IMOVEL[r.tier]}: ${formatBRL(r.value)}`}</span>
                <button type="button" className="btn" onClick={() => dispatch({ type: 'SELL_RENTAL', id: r.id })}>{`Vender imóvel ${NOME_IMOVEL[r.tier]}`}</button>
              </li>
            ))}
          </ul>
        )}
    </Secao>
  );
}
