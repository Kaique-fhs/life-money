import { useMemo, useState, type ReactNode } from 'react';
import { NOMES_CARREIRA } from '../../config/careers';
import { careerName } from '../../engine/careers';
import { formatBRL } from '../../engine/money';
import type { CareerId } from '../../engine/types';
import { history, loadEntries, rankByCareer, rankByFi, rankByPeak, type RankingEntry } from '../../storage/rankings';
import { Modal } from '../components/Modal';

type Aba = 'carreira' | 'patrimonio' | 'fi';

const ABAS: { id: Aba; texto: string }[] = [
  { id: 'carreira', texto: 'Por profissão' },
  { id: 'patrimonio', texto: 'Maior patrimônio' },
  { id: 'fi', texto: 'Independência' },
];

const CARREIRAS = Object.keys(NOMES_CARREIRA) as CareerId[];

function Nome({ e }: { e: RankingEntry }) {
  return <span>{`${e.avatar} `}<span>{e.name}</span></span>;
}

function Tabela({ cabecalho, linhas, vazio }: { cabecalho: string[]; linhas: ReactNode[][]; vazio: string }) {
  if (linhas.length === 0) return <p>{vazio}</p>;
  return (
    <table className="tabela">
      <thead><tr>{cabecalho.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>
        {linhas.map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
      </tbody>
    </table>
  );
}

export function Rankings({ onClose }: { onClose(): void }) {
  const [aba, setAba] = useState<Aba>('carreira');
  const [carreira, setCarreira] = useState<CareerId>(CARREIRAS[0]);
  const entradas = useMemo(() => loadEntries(), []);

  return (
    <Modal title="Rankings" onClose={onClose}>
      <div role="tablist" aria-label="Tipo de ranking" className="abas">
        {ABAS.map(a => (
          <button
            key={a.id}
            id={`aba-ranking-${a.id}`}
            type="button"
            role="tab"
            aria-controls="painel-ranking"
            aria-selected={aba === a.id}
            className="btn"
            onClick={() => setAba(a.id)}
          >
            {a.texto}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="painel-ranking" aria-labelledby={`aba-ranking-${aba}`}>
        {aba === 'carreira' && (
          <>
            <label>
              <span className="rotulo">Profissão</span>{' '}
              <select value={carreira} onChange={e => setCarreira(e.target.value as CareerId)}>
                {CARREIRAS.map(c => <option key={c} value={c}>{careerName(c)}</option>)}
              </select>
            </label>
            <Tabela
              cabecalho={['#', 'Jogador', 'Anos vividos', 'Idade final']}
              linhas={rankByCareer(entradas, carreira).map((e, i) => [i + 1, <Nome key={e.id} e={e} />, e.yearsLived, e.finalAge])}
              vazio="Nenhuma partida registrada nesta profissão."
            />
          </>
        )}
        {aba === 'patrimonio' && (
          <Tabela
            cabecalho={['#', 'Jogador', 'Profissão', 'Patrimônio máximo']}
            linhas={rankByPeak(entradas).map((e, i) => [i + 1, <Nome key={e.id} e={e} />, careerName(e.career), formatBRL(e.peakNetWorth)])}
            vazio="Nenhuma partida registrada ainda."
          />
        )}
        {aba === 'fi' && (
          <Tabela
            cabecalho={['#', 'Jogador', 'Idade']}
            linhas={rankByFi(entradas).map((e, i) => [i + 1, <Nome key={e.id} e={e} />, e.fiAge])}
            vazio="Ninguém atingiu a independência financeira ainda."
          />
        )}
      </div>
      <h3>Últimas partidas</h3>
      {entradas.length === 0 ? (
        <p>Nenhuma partida ainda.</p>
      ) : (
        <ul className="lista">
          {history(entradas).map(e => (
            <li key={e.id}><Nome e={e} /><span>{`${careerName(e.career)}, aos ${e.finalAge} anos`}</span></li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
