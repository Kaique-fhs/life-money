import { formatBRL, type Cents } from '../../engine/money';

export function Money({ value }: { value: Cents }) {
  return <span className={`money ${value < 0 ? 'neg' : 'pos'}`}>{formatBRL(value)}</span>;
}
