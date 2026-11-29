import { useEffect, useState } from 'react';
import { careerName } from '../../engine/careers';
import { formatBRL } from '../../engine/money';
import { netWorth } from '../../engine/state';
import type { GameOverReason } from '../../engine/types';
import { addEntry, entryFromGame } from '../../storage/rankings';
import { Card } from '../components/Card';
import { useGame } from '../GameContext';
import { ExtratoAno } from './ExtratoAno';

const RANKED_KEY = 'lifemoney.ranked';
const START_AGE = 18;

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

  return (
    <Card title="Fim de jogo">
      <p>{MOTIVO[over.reason]} aos {over.age} anos.</p>
      <ul className="lista">
        <li><span>Anos vividos</span><span className="num">{over.age - START_AGE}</span></li>
        <li><span>Patrimônio máximo</span><span className="num">{formatBRL(pico)}</span></li>
        <li><span>Carreira</span><span>{careerName(state.career.current ?? 'sem_formacao')}</span></li>
      </ul>
      {state.lastReport && (
        <>
          <button type="button" className="btn" onClick={() => setExtrato(true)}>Ver extrato do último ano</button>{' '}
        </>
      )}
      <button type="button" className="btn" onClick={() => onShowRankings?.()}>Ver rankings</button>{' '}
      <button type="button" className="btn" onClick={abandon}>Novo jogo</button>
      {extrato && state.lastReport && <ExtratoAno report={state.lastReport} onClose={() => setExtrato(false)} />}
    </Card>
  );
}
