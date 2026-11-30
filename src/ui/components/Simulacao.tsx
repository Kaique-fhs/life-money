import { formatBRL } from '../../engine/money';

type Linha = { rotulo: string; valor: number | null; destaque?: boolean };

function percentual(usado: number, disponivel: number): number {
  if (!(disponivel > 0) || !Number.isFinite(usado) || usado < 0) return 0;
  return Math.min(100, Math.max(0, Math.round((100 * usado) / disponivel)));
}

export function Simulacao({ linhas, limite }: { linhas: Linha[]; limite?: { usado: number; disponivel: number } }) {
  const pct = limite ? percentual(limite.usado, limite.disponivel) : 0;
  return (
    <div className="simulacao">
      {linhas.map((l) => (
        <p key={l.rotulo} className="simulacao-linha">
          <span>{l.rotulo}</span>
          {l.destaque ? <strong>{l.valor === null ? '—' : formatBRL(l.valor)}</strong> : <span>{l.valor === null ? '—' : formatBRL(l.valor)}</span>}
        </p>
      ))}
      {limite && (
        <>
          <div className="simulacao-barra" role="progressbar" aria-label="Uso do limite" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="simulacao-limite">
            {limite.disponivel > 0 ? `Usando ${pct}% do limite · ${formatBRL(limite.disponivel)} disponível` : 'Sem limite disponível'}
          </p>
        </>
      )}
    </div>
  );
}
