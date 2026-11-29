import { useState } from 'react';
import { Painel } from './components/Painel';
import { TabBar, type Tab } from './components/TabBar';
import { GameProvider, useGame } from './GameContext';
import { FimDeJogo } from './screens/FimDeJogo';
import { Resumo } from './screens/Resumo';
import { Vida } from './screens/Vida';
import './styles.css';

function Jogo() {
  const { state } = useGame();
  const [tab, setTab] = useState<Tab>('resumo');
  if (!state) return <h1>Life Money</h1>;
  return (
    <>
      <Painel />
      <main className="conteudo">
        {state.gameOver ? <FimDeJogo /> : tab === 'resumo' ? <Resumo /> : <Vida />}
      </main>
      <TabBar tab={tab} onChange={setTab} />
    </>
  );
}

export default function App() {
  return (
    <GameProvider>
      <Jogo />
    </GameProvider>
  );
}
