import { useState, type ReactNode } from 'react';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';

// Seção com título, uma linha de explicação com números e o botão (?) com a regra completa.
export function Secao({ titulo, resumo, regra, children }: { titulo: string; resumo: string; regra?: string; children?: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  return (
    <Card title={titulo}>
      <p className="secao-resumo">
        <span>{resumo}</span>
        {regra && <button type="button" className="ajuda" aria-label={`Regra: ${titulo}`} onClick={() => setAberta(true)}>?</button>}
      </p>
      {children}
      {aberta && <Modal title={`Regra: ${titulo}`} onClose={() => setAberta(false)}><p>{regra}</p></Modal>}
    </Card>
  );
}
