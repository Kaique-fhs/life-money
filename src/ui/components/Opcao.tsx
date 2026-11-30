import type { ReactNode } from 'react';

// Uma opção escolhível: nome em destaque, números em etiquetas curtas e a ação ao lado.
export function Opcao({ titulo, fatos, nota, children }: {
  titulo: string;
  fatos: string[];
  nota?: string;
  children?: ReactNode; // botões ou campos da opção
}) {
  return (
    <li className="opcao" role="group" aria-label={titulo}>
      <div className="opcao-texto">
        <strong>{titulo}</strong>
        <div className="fatos">
          {fatos.map((f) => <span key={f} className="fato">{f}</span>)}
        </div>
        {nota && <small className="nota">{nota}</small>}
      </div>
      {children && <div className="opcao-acao">{children}</div>}
    </li>
  );
}
