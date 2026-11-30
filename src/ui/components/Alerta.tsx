import type { ReactNode } from 'react';

export function Alerta({ children }: { children: ReactNode }) {
  return <p className="alerta" role="status">{children}</p>;
}
