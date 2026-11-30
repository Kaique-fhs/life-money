import { useId, useRef, type KeyboardEvent } from 'react';

export function SeletorPrazo({ rotulo, opcoes, valor, onChange }: { rotulo: string; opcoes: number[]; valor: number; onChange: (anos: number) => void }) {
  const rotuloId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function aoTeclar(e: KeyboardEvent, i: number) {
    let passo = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') passo = 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') passo = -1;
    if (!passo) return;
    e.preventDefault();
    const j = (i + passo + opcoes.length) % opcoes.length;
    onChange(opcoes[j]);
    refs.current[j]?.focus();
  }

  return (
    <div className="campo">
    <span className="campo-rotulo" id={rotuloId}>{rotulo}</span>
    <div className="seletor" role="radiogroup" aria-labelledby={rotuloId}>
      {opcoes.map((anos, i) => (
        <button
          key={anos}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role="radio"
          aria-checked={anos === valor}
          tabIndex={anos === valor ? 0 : -1}
          onClick={() => onChange(anos)}
          onKeyDown={(e) => aoTeclar(e, i)}
        >
          {anos === 1 ? '1 ano' : `${anos} anos`}
        </button>
      ))}
    </div>
    </div>
  );
}
