import { useEffect, useRef, type ReactNode } from 'react';

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ title, onClose, children, semFechar = false, larga = false }: {
  title: string; onClose(): void; children: ReactNode; semFechar?: boolean; larga?: boolean;
}) {
  const fechar = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  // onClose fica numa ref: o efeito roda só ao montar, então um rerender não refoca o botão Fechar.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const quemAbriu = document.activeElement as HTMLElement | null;
    (fechar.current ?? caixa.current?.querySelector<HTMLElement>(FOCAVEIS))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !caixa.current) return;
      const itens = Array.from(caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS));
      if (itens.length === 0) return;
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      const ativo = document.activeElement;
      if (!caixa.current.contains(ativo)) {
        e.preventDefault();
        primeiro.focus();
      } else if (e.shiftKey && ativo === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && ativo === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      quemAbriu?.focus?.();
    };
  }, []);

  return (
    <div className="modal-fundo">
      <div ref={caixa} className={`modal card${larga ? ' modal-largo' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
        {!semFechar && <button ref={fechar} type="button" className="btn" onClick={onClose}>Fechar</button>}
      </div>
    </div>
  );
}
