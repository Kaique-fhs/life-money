import { Campo } from './Campo';

export function CampoDinheiro({ rotulo, valor, onChange }: { rotulo: string; valor: string; onChange: (v: string) => void }) {
  return (
    <Campo rotulo={rotulo}>
      {(id) => (
        <span className="campo-moldura">
          <span className="campo-prefixo" aria-hidden="true">R$</span>
          <input id={id} type="number" min={0} step="any" inputMode="decimal" value={valor} onChange={(e) => onChange(e.target.value)} />
        </span>
      )}
    </Campo>
  );
}
