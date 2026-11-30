import { useState } from 'react';
import { ATIVOS } from '../../../config/investments';
import { brl, formatBRL } from '../../../engine/money';
import { investedWealth } from '../../../engine/state';
import { ASSET_IDS, type AssetId, type Holding } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { Botao } from '../../components/Botao';
import { CampoDinheiro } from '../../components/CampoDinheiro';
import { Secao } from '../vida/Secao';

function Posicao({ id, h }: { id: AssetId; h: Holding }) {
  const { dispatch } = useGame();
  const [valor, setValor] = useState('');
  const nome = ATIVOS[id].nome;
  const lucro = h.value - h.cost;
  return (
    <li role="group" aria-label={`Posição ${nome}`} className="posicao">
      <div>
        <strong>{nome}</strong>{' '}
        {h.pledged && <span className="selo">em garantia</span>}
        <div>
          {`Valor ${formatBRL(h.value)} · `}
          <span className={`num ${lucro < 0 ? 'neg' : 'pos'}`}>{`${lucro < 0 ? 'prejuízo' : 'lucro'} ${formatBRL(Math.abs(lucro))}`}</span>
        </div>
      </div>
      <CampoDinheiro rotulo="Valor da venda (R$)" valor={valor} onChange={setValor} />
      <div className="acoes">
        <Botao onClick={() => { if (dispatch({ type: 'SELL_ASSET', id, amount: brl(Number(valor)) }) === null) setValor(''); }}>Vender</Botao>
        <Botao onClick={() => dispatch({ type: 'SELL_ASSET', id, amount: h.value })}>Vender tudo</Botao>
        {h.pledged
          ? <Botao onClick={() => dispatch({ type: 'RELEASE_ASSET', id })}>Liberar garantia</Botao>
          : <Botao onClick={() => dispatch({ type: 'PLEDGE_ASSET', id })}>Dar em garantia</Botao>}
      </div>
    </li>
  );
}

export function Carteira({ onInvestir }: { onInvestir?: () => void }) {
  const { state } = useGame();
  if (!state) return null;
  const posicoes = ASSET_IDS.flatMap((id) => { const h = state.investments[id]; return h ? [{ id, h }] : []; });
  return (
    <Secao
      titulo="Sua carteira"
      icone="👜"
      resumo={`Total investido: ${formatBRL(investedWealth(state))}.`}
      regra="Lucro ou prejuízo é o valor de hoje menos o que você pôs. Ativo em garantia só pode ser vendido com a conta negativa (o dinheiro abate o saldo). Com a conta positiva, libere a garantia antes de vender; com a conta negativa, não dá para liberar."
    >
      {posicoes.length === 0
        ? (
          <>
            <p>Você ainda não tem investimentos.</p>
            {onInvestir && <Botao onClick={onInvestir}>Ver onde investir</Botao>}
          </>
        )
        : <ul className="lista lista-bloco">{posicoes.map((p) => <Posicao key={p.id} id={p.id} h={p.h} />)}</ul>}
    </Secao>
  );
}
