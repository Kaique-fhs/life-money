import { useState } from 'react';
import { loadPrefs, savePrefs } from '../storage/prefs';
import { Painel } from './components/Painel';
import { TabBar, type Tab } from './components/TabBar';
import { GameProvider, useGame } from './GameContext';
import { ComoJogar } from './screens/ComoJogar';
import { Configuracoes } from './screens/Configuracoes';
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

type Sobreposicao = 'menu' | 'rankings' | 'imprevistos' | 'tutorial' | 'config' | null;

function Jogo() {
  const { state, jogoNovo, limparJogoNovo } = useGame();
  const [tutorialVisto, setTutorialVisto] = useState(() => loadPrefs().tutorialVisto);
  const [tab, setTab] = useState<Tab>('resumo');
  const [sobre, setSobre] = useState<Sobreposicao>(null);
  const fechar = () => setSobre(null);
  const primeiroTutorial = jogoNovo && !tutorialVisto;
  const fecharTutorial = () => {
    if (primeiroTutorial) {
      savePrefs({ tutorialVisto: true });
      setTutorialVisto(true);
      limparJogoNovo();
    }
    setSobre(null);
  };

  const overlay = primeiroTutorial || sobre === 'tutorial'
    ? <ComoJogar onClose={fecharTutorial} />
    : sobre === 'config'
      ? <Configuracoes onClose={fechar} onTutorial={() => setSobre('tutorial')} />
      : sobre === 'rankings'
        ? <Rankings onClose={fechar} />
        : sobre === 'imprevistos'
          ? <ImprevistosPossiveis onClose={fechar} />
          : sobre === 'menu'
            ? <Menu onClose={fechar} onRankings={() => setSobre('rankings')} onImprevistos={() => setSobre('imprevistos')} onComoJogar={() => setSobre('tutorial')} onConfig={() => setSobre('config')} />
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
