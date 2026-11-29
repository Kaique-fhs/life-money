import { useState } from 'react';
import { Painel } from './components/Painel';
import { TabBar, type Tab } from './components/TabBar';
import { GameProvider, useGame } from './GameContext';
import './styles.css';

function Jogo() {
  const { state } = useGame();
  const [tab, setTab] = useState<Tab>('resumo');
  if (!state) return <h1>Life Money</h1>;
  return (
    <>
      <Painel />
      <main className="conteudo">
        {tab === 'resumo' ? <p>Resumo do ano (em construção).</p> : <p>Vida (em construção).</p>}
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
