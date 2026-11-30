import { useState } from 'react';
import { clearRankings } from '../../storage/rankings';
import { Modal } from '../components/Modal';

// versão do formato do save (a mesma de engine/state.ts).
const VERSAO_SAVE = 5;

export function Configuracoes({ onClose, onTutorial }: { onClose(): void; onTutorial(): void }) {
  const [confirmando, setConfirmando] = useState(false);
  const [apagado, setApagado] = useState(false);

  return (
    <Modal title="Configurações" onClose={onClose}>
      {confirmando ? (
        <p>
          Tem certeza? Todos os rankings serão apagados.<br />
          <button type="button" className="btn" onClick={() => { clearRankings(); setConfirmando(false); setApagado(true); }}>Confirmar</button>{' '}
          <button type="button" className="btn" onClick={() => setConfirmando(false)}>Cancelar</button>
        </p>
      ) : (
        <p>
          <button type="button" className="btn" onClick={onTutorial}>Rever tutorial</button>{' '}
          <button type="button" className="btn" onClick={() => { setApagado(false); setConfirmando(true); }}>Apagar rankings</button>
        </p>
      )}
      {apagado && <p role="status">Rankings apagados.</p>}
      <p>{`Versão do save: ${VERSAO_SAVE}`}</p>
    </Modal>
  );
}
