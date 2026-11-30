import { useState } from 'react';
import { Modal } from '../components/Modal';
import { useGame } from '../GameContext';

export function Menu({ onClose, onRankings, onImprevistos, onComoJogar, onConfig }: { onClose(): void; onRankings(): void; onImprevistos(): void; onComoJogar(): void; onConfig(): void }) {
  const { abandon } = useGame();
  const [confirmando, setConfirmando] = useState(false);

  return (
    <Modal title="Menu" onClose={onClose}>
      {confirmando ? (
        <p>
          Tem certeza? O jogo atual será perdido.<br />
          <button type="button" className="btn" onClick={() => { abandon(); onClose(); }}>Confirmar</button>{' '}
          <button type="button" className="btn" onClick={() => setConfirmando(false)}>Cancelar</button>
        </p>
      ) : (
        <p>
          <button type="button" className="btn" onClick={() => setConfirmando(true)}>Novo jogo</button>{' '}
          <button type="button" className="btn" onClick={onRankings}>Rankings</button>{' '}
          <button type="button" className="btn" onClick={onImprevistos}>Imprevistos possíveis</button>{' '}
          <button type="button" className="btn" onClick={onComoJogar}>Como jogar</button>{' '}
          <button type="button" className="btn" onClick={onConfig}>Configurações</button>
        </p>
      )}
    </Modal>
  );
}
