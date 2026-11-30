import { useEffect, useState } from 'react';
import { careerName } from '../../engine/careers';
import { SEGURO_VIDA_COBERTURA } from '../../config/insurance';
import { formatBRL } from '../../engine/money';
import { netWorth, price } from '../../engine/state';
import type { GameOverReason } from '../../engine/types';
import { addEntry, entryFromGame } from '../../storage/rankings';
import { Card } from '../components/Card';
import { Grafico } from '../components/Grafico';
import { LinhaDoTempo } from '../components/LinhaDoTempo';
import { Numeros } from '../components/Numeros';
import { useGame } from '../GameContext';
import { ExtratoAno } from './ExtratoAno';

const RANKED_KEY = 'lifemoney.ranked';
const START_AGE = 18;
const ACONTECIMENTOS = 10;

const MOTIVO: Record<GameOverReason, string> = {
  morte: 'Faleceu',
  falencia: 'Faliu',
  esgotamento: 'Esgotamento',
};

export function FimDeJogo({ onShowRankings }: { onShowRankings?: () => void }) {
  const { state, abandon } = useGame();
  const [extrato, setExtrato] = useState(false);
  const over = state?.gameOver ?? null;
  const gameId = state && over ? `${state.player.name}|${over.age}|${state.rngState}` : null;

  useEffect(() => {
    if (!state || !gameId) return;
    try {
      if (sessionStorage.getItem(RANKED_KEY) === gameId) return;
      sessionStorage.setItem(RANKED_KEY, gameId);
    } catch {
      // sessionStorage indisponível: grava mesmo assim
    }
    addEntry(entryFromGame(state, new Date()));
  }, [state, gameId]);

  if (!state || !over) return null;
  const pico = Math.max(state.peakNetWorth, netWorth(state));

  const icone = over.reason === 'morte' ? '🕊️' : over.reason === 'falencia' ? '💸' : '😵';
  return (
    <>
      <section className="card fim-topo">
        <span className="fim-icone" aria-hidden="true">{icone}</span>
        <div>
          <h2>Fim de jogo</h2>
          <p className="fim-motivo">{MOTIVO[over.reason]} aos {over.age} anos.</p>
        </div>
      </section>
      <div className="colunas">
        <div>
          <Card title="Sua vida em números">
            <Numeros
              itens={[
                { rotulo: 'Anos vividos', valor: <span className="num">{over.age - START_AGE}</span> },
                { rotulo: 'Patrimônio máximo', valor: <span className="num">{formatBRL(pico)}</span> },
                { rotulo: 'Independência financeira', valor: <span className="num">{state.fiAge === null ? 'Não atingida' : `${state.fiAge} anos`}</span> },
                { rotulo: 'Carreira', valor: careerName(state.career.current ?? 'sem_formacao') },
                { rotulo: 'Família', valor: state.family.partner?.stage === 'casado' ? `Casado com ${state.family.partner.name}` : 'Solteiro(a)' },
                { rotulo: 'Filhos', valor: <span className="num">{`${state.family.children.length} filho(s)`}</span> },
              ]}
            />
            {over.reason === 'morte' && state.insurance.vida && (
              <p className="faixa-clara">{`Legado deixado à família: ${formatBRL(price(SEGURO_VIDA_COBERTURA, state))}`}</p>
            )}
          </Card>
          <Card title="Patrimônio ao longo da vida">
            <Grafico pontos={state.netWorthHistory.map((p) => p.value)} rotulo="Patrimônio ao longo da vida" />
          </Card>
          <div className="acoes-fim">
            <button type="button" className="btn" onClick={abandon}>Novo jogo</button>
            <button type="button" className="btn btn-sec" onClick={() => onShowRankings?.()}>Ver rankings</button>
            {state.lastReport && (
              <button type="button" className="btn btn-sec" onClick={() => setExtrato(true)}>Ver extrato do último ano</button>
            )}
          </div>
        </div>
        <Card title="Principais acontecimentos">
          <LinhaDoTempo itens={state.log.slice(-ACONTECIMENTOS).reverse()} rotulo="Principais acontecimentos" />
        </Card>
      </div>
      {extrato && state.lastReport && <ExtratoAno report={state.lastReport} onClose={() => setExtrato(false)} />}
    </>
  );
}
