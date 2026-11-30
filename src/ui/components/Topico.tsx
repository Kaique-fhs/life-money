import { useId, useState, type ReactNode } from 'react';

// Tópico recolhível: o cabeçalho mostra o resultado numa linha; o detalhe abre ao tocar.
export function Topico({ icone, titulo, resumo, abertoInicial = false, children }: {
  icone: string; titulo: string; resumo: ReactNode; abertoInicial?: boolean; children: ReactNode;
}) {
  const [aberto, setAberto] = useState(abertoInicial);
  const id = useId();
  return (
    <section className="topico">
      <button type="button" className="topico-cab" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)}>
        <span className="topico-icone" aria-hidden="true">{icone}</span>
        <span className="topico-titulo">{titulo}</span>
        <span className="topico-resumo">{resumo}</span>
        <span className="topico-seta" aria-hidden="true">{aberto ? '▾' : '▸'}</span>
      </button>
      <div id={id} className="topico-corpo" hidden={!aberto}>{aberto && children}</div>
    </section>
  );
}
