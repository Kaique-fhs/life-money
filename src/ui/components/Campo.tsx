import { useId, type ReactNode } from 'react';

// Base de todo campo com rótulo acima (select, input).
export function Campo({ rotulo, children }: { rotulo: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children(id)}
    </div>
  );
}
