import type { ReactNode } from 'react';

export type Numero = { rotulo: string; valor: ReactNode; destaque?: boolean };

// Blocos de número: rótulo pequeno em cima, valor grande embaixo. Substitui listas "rótulo: valor".
export function Numeros({ itens, rotulo }: { itens: Numero[]; rotulo?: string }) {
  return (
    <dl className="numeros" aria-label={rotulo}>
      {itens.map((n) => (
        <div key={n.rotulo} className={n.destaque ? 'numero destaque' : 'numero'}>
          <dt>{n.rotulo}</dt>
          <dd>{n.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
