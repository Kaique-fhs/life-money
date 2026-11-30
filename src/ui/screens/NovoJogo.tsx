import { useState } from 'react';
import { IDADE_INICIAL } from '../../config/wellbeing';
import { Card } from '../components/Card';
import { useGame } from '../GameContext';

const AVATARES = ['👩', '👨', '🧑', '👩🏽', '👨🏿', '🧑🏻', '👩🏼‍🦱', '👨🏽‍🦱'];
const NOME_MAX = 20;

export function NovoJogo({ onShowRankings }: { onShowRankings?: () => void }) {
  const { startNewGame } = useGame();
  const [nome, setNome] = useState('');
  const [avatar, setAvatar] = useState(AVATARES[0]);
  const nomeLimpo = nome.trim();

  return (
    <main className="conteudo">
      <h1>Life Money</h1>
      <Card title="Novo personagem">
        <form
          onSubmit={e => {
            e.preventDefault();
            if (nomeLimpo) startNewGame(nomeLimpo, avatar);
          }}
        >
          <p>
            <label>
              <span className="rotulo">Nome</span><br />
              <input
                type="text"
                value={nome}
                maxLength={NOME_MAX}
                required
                onChange={e => setNome(e.target.value)}
              />
            </label>
          </p>
          <div role="radiogroup" aria-label="Avatar" className="avatares">
            {AVATARES.map(a => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={avatar === a}
                aria-label={a}
                className={`avatar${avatar === a ? ' sel' : ''}`}
                onClick={() => setAvatar(a)}
              >
                {a}
              </button>
            ))}
          </div>
          <p>Você começa com {IDADE_INICIAL} anos, no 3º ano do ensino médio, sem dinheiro, sem dívida e morando com os pais.</p>
          <button type="submit" className="btn btn-grande" disabled={!nomeLimpo}>Começar</button>
        </form>
        <button type="button" className="link" onClick={() => onShowRankings?.()}>Ver rankings</button>
      </Card>
    </main>
  );
}
