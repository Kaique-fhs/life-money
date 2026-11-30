import { useEffect, useRef, type ReactNode } from 'react';

export type ItemMenu<Id extends string> = {
  id: Id;
  icone: string;
  titulo: string;
  status?: string; // uma linha curta com a situação atual, mostrada no atalho
};

// Grade de atalhos: mostra todos os assuntos de uma vez; tocar abre só aquele assunto, com "Voltar".
export function Grade<Id extends string>({ rotulo, itens, aberto, onAbrir, children }: {
  rotulo: string;
  itens: ItemMenu<NoInfer<Id>>[];
  aberto: Id | null;
  onAbrir(id: NoInfer<Id> | null): void;
  children: ReactNode; // conteúdo do assunto aberto
}) {
  const voltar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (aberto) voltar.current?.focus();
  }, [aberto]);

  if (aberto) {
    const item = itens.find((i) => i.id === aberto);
    return (
      <div className="assunto">
        <div className="assunto-topo">
          <button ref={voltar} type="button" className="voltar" onClick={() => onAbrir(null)}>{`← ${rotulo}`}</button>
          <h2 className="assunto-titulo">{item ? `${item.icone} ${item.titulo}` : ''}</h2>
        </div>
        {children}
      </div>
    );
  }
  return (
    <nav className="grade" aria-label={rotulo}>
      {itens.map((i) => (
        <button key={i.id} type="button" className="atalho" onClick={() => onAbrir(i.id)}>
          <span className="atalho-icone" aria-hidden="true">{i.icone}</span>
          <span className="atalho-titulo">{i.titulo}</span>
          {i.status && <span className="atalho-status">{i.status}</span>}
        </button>
      ))}
    </nav>
  );
}

// Sub-abas: uma fileira de botões no topo; só o assunto escolhido aparece embaixo.
export function SubAbas<Id extends string>({ rotulo, itens, ativo, onChange, children }: {
  rotulo: string;
  itens: { id: NoInfer<Id>; titulo: string }[];
  ativo: Id;
  onChange(id: NoInfer<Id>): void;
  children: ReactNode;
}) {
  return (
    <>
      <div className="abas subabas" role="tablist" aria-label={rotulo}>
        {itens.map((i) => (
          <button
            key={i.id}
            type="button"
            role="tab"
            aria-selected={i.id === ativo}
            onClick={() => onChange(i.id)}
          >
            {i.titulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={itens.find((i) => i.id === ativo)?.titulo}>{children}</div>
    </>
  );
}
