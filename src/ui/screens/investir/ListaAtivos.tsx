import { useState } from 'react';
import { ATIVOS, IR_INVESTIMENTO, type AssetClass } from '../../../config/investments';
import { brl, formatBRL, formatPct } from '../../../engine/money';
import { ASSET_IDS, type AssetId } from '../../../engine/types';
import { Grafico } from '../../components/Grafico';
import { SubAbas } from '../../components/Submenu';
import { useGame } from '../../GameContext';
import { Secao } from '../vida/Secao';

const CLASSES: { classe: AssetClass; titulo: string; isento: boolean }[] = [
  { classe: 'renda_fixa', titulo: 'Renda fixa', isento: false },
  { classe: 'acao', titulo: 'Ações', isento: true },
  { classe: 'fii', titulo: 'FIIs', isento: true },
  { classe: 'cripto', titulo: 'Cripto', isento: false },
  { classe: 'ouro', titulo: 'Ouro', isento: false },
];

function Ativo({ id }: { id: AssetId }) {
  const { state, dispatch } = useGame();
  const [valor, setValor] = useState('');
  if (!state) return null;
  const a = ATIVOS[id];
  const ret = state.market.lastReturn[id];
  const tem = state.investments[id]?.value ?? 0;
  const extras = [
    a.setor ? `setor: ${a.setor}` : null,
    a.dividendos ? `dividendos de ${formatPct(a.dividendos)} ao ano` : null,
    a.aluguel ? `aluguel de ${formatPct(a.aluguel)} ao ano` : null,
  ].filter((x): x is string => x !== null);
  return (
    <li role="group" aria-label={`Ativo ${a.nome}`} className="posicao">
      <div>
        <strong>{a.nome}</strong>
        <div>{`Último ano: ${ret === undefined ? '—' : formatPct(ret)}${extras.length ? ` · ${extras.join(' · ')}` : ''}`}</div>
        <div>{`Você tem: ${formatBRL(tem)}`}</div>
      </div>
      <Grafico pontos={state.market.index[id] ?? []} rotulo={`Índice de ${a.nome}`} />
      <label>
        Valor (R$)
        <input type="number" min={0} step="any" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
      </label>
      <button type="button" className="btn" onClick={() => { if (dispatch({ type: 'BUY_ASSET', id, amount: brl(Number(valor)) }) === null) setValor(''); }}>{`Investir em ${a.nome}`}</button>
    </li>
  );
}

export function ListaAtivos() {
  const [classe, setClasse] = useState<AssetClass>('renda_fixa');
  const c = CLASSES.find((x) => x.classe === classe) ?? CLASSES[0];
  const ids = ASSET_IDS.filter((id) => ATIVOS[id].classe === c.classe);
  return (
    <SubAbas rotulo="Tipo de investimento" itens={CLASSES.map((x) => ({ id: x.classe, titulo: x.titulo }))} ativo={classe} onChange={setClasse}>
      <Secao
        titulo={c.titulo}
        resumo={`${ids.length} ${ids.length === 1 ? 'opção' : 'opções'} para investir.`}
        regra={`Ao vender com lucro, o IR é de ${formatPct(IR_INVESTIMENTO)} sobre o lucro.${c.isento ? ' Dividendos e rendimentos de FIIs são isentos.' : ''}`}
      >
        <ul className="lista lista-bloco">{ids.map((id) => <Ativo key={id} id={id} />)}</ul>
      </Secao>
    </SubAbas>
  );
}
