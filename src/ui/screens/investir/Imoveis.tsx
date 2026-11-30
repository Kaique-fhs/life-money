import { CORRETAGEM_IMOVEL, IMOVEL_ALUGUEL, IR_ALUGUEL } from '../../../config/investments';
import { CASA_PRECO, NOME_IMOVEL } from '../../../config/lifestyle';
import { formatBRL, formatPct } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { Tier4 } from '../../../engine/types';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { Botao } from '../../components/Botao';
import { Secao } from '../vida/Secao';

const TIERS = Object.keys(CASA_PRECO) as Tier4[];

export function Imoveis() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  return (
    <Secao
      titulo="Imóveis para alugar"
      icone="🏘️"
      resumo={`${state.rentals.length} ${state.rentals.length === 1 ? 'imóvel alugado' : 'imóveis alugados'}.`}
      regra={`O aluguel bruto é uma porcentagem do valor do imóvel por ano, com IR de ${formatPct(IR_ALUGUEL)} sobre o aluguel. Ao vender, há corretagem de ${formatPct(CORRETAGEM_IMOVEL)} e IR sobre o lucro.`}
    >
      <ul className="opcoes">
        {TIERS.map((t) => (
          <Opcao key={t} titulo={`Imóvel ${NOME_IMOVEL[t]}`} fatos={[formatBRL(price(CASA_PRECO[t], state)), `aluguel ${formatPct(IMOVEL_ALUGUEL[t])} ao ano`]}>
            <Botao onClick={() => dispatch({ type: 'BUY_RENTAL', tier: t })}>{`Comprar imóvel ${NOME_IMOVEL[t]}`}</Botao>
          </Opcao>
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
                <Botao onClick={() => dispatch({ type: 'SELL_RENTAL', id: r.id })}>{`Vender imóvel ${NOME_IMOVEL[r.tier]}`}</Botao>
              </li>
            ))}
          </ul>
        )}
    </Secao>
  );
}
