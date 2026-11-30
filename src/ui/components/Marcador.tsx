import type { ReactNode } from 'react';

// Checkbox (ou switch) com o rótulo ao lado; o label inteiro é o alvo de toque.
export function Marcador({ rotulo, marcado, onChange, papel, desabilitado }: {
  rotulo: ReactNode;
  marcado: boolean;
  onChange: (marcado: boolean) => void;
  papel?: 'switch';
  desabilitado?: boolean;
}) {
  return (
    <label className="marcador">
      <input type="checkbox" role={papel} checked={marcado} disabled={desabilitado} onChange={(e) => onChange(e.target.checked)} />
      <span>{rotulo}</span>
    </label>
  );
}
