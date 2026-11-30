import { useState } from 'react';
import { Painel } from './components/Painel';
import { TabBar, type Tab } from './components/TabBar';
import { GameProvider, useGame } from './GameContext';
import { FimDeJogo } from './screens/FimDeJogo';
import { Eventos } from './screens/Eventos';
import { ImprevistosPossiveis } from './screens/ImprevistosPossiveis';
import { Banco } from './screens/Banco';
import { Investir } from './screens/Investir';
import { Menu } from './screens/Menu';
import { NovoJogo } from './screens/NovoJogo';
import { Rankings } from './screens/Rankings';
import { Resumo } from './screens/Resumo';
import { Vida } from './screens/Vida';
import './styles.css';

type Sobreposicao = 'menu' | 'rankings' | 'imprevistos' | null;

function Jogo() {
  const { state } = useGame();
  const [tab, setTab] = useState<Tab>('resumo');
  const [sobre, setSobre] = useState<Sobreposicao>(null);
  const fechar = () => setSobre(null);

  const overlay = sobre === 'rankings'
    ? <Rankings onClose={fechar} />
    : sobre === 'imprevistos'
      ? <ImprevistosPossiveis onClose={fechar} />
      : sobre === 'menu'
        ? <Menu onClose={fechar} onRankings={() => setSobre('rankings')} onImprevistos={() => setSobre('imprevistos')} />
        : null;

  if (!state) {
    return (
      <>
        <NovoJogo onShowRankings={() => setSobre('rankings')} />
        {overlay}
      </>
    );
  }
  return (
    <>
      <Painel onMenu={() => setSobre('menu')} />
      <main className="conteudo">
        {state.gameOver
          ? <FimDeJogo onShowRankings={() => setSobre('rankings')} />
          : tab === 'resumo' ? <Resumo /> : tab === 'vida' ? <Vida /> : tab === 'banco' ? <Banco /> : tab === 'investir' ? <Investir /> : <Eventos onCatalogo={() => setSobre('imprevistos')} />}
      </main>
      <TabBar tab={tab} onChange={setTab} />
      {overlay}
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
