import type { ButtonHTMLAttributes } from 'react';

export function Botao({ variante = 'principal', className, ...props }: { variante?: 'principal' | 'secundario' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = [variante === 'secundario' ? 'btn btn-sec' : 'btn', className].filter(Boolean).join(' ');
  return <button type="button" {...props} className={classes} />;
}
