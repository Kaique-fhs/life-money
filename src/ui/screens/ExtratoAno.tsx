import { formatBRL } from '../../engine/money';
import type { ScoreLine, YearReport } from '../../engine/types';
import { Modal } from '../components/Modal';
import { Money } from '../components/Money';

const sinal = (n: number): string => (n > 0 ? `+${n}` : `${n}`);

function Pontos({ titulo, linhas }: { titulo: string; linhas: ScoreLine[] }) {
  const total = linhas.reduce((acc, l) => acc + l.delta, 0);
  return (
    <section aria-label={titulo}>
      <h3>{titulo}</h3>
      <ul className="lista">
        {linhas.map((l, i) => (
          <li key={i}>
            <span>{l.label}</span>
            <span className={`num ${l.delta < 0 ? 'neg' : 'pos'}`}>{sinal(l.delta)}</span>
          </li>
        ))}
        <li><strong>Total</strong><strong className={`num ${total < 0 ? 'neg' : 'pos'}`}>{sinal(total)}</strong></li>
      </ul>
    </section>
  );
}

export function ExtratoAno({ report, onClose }: { report: YearReport; onClose(): void }) {
  const totalDinheiro = report.money.reduce((acc, l) => acc + l.amount, 0);
  return (
    <Modal title={`Extrato dos ${report.age} anos`} onClose={onClose}>
      <section aria-label="Dinheiro">
        <h3>Dinheiro</h3>
        <ul className="lista">
          {report.money.map((l, i) => (
            <li key={i}><span>{l.label}</span><Money value={l.amount} /></li>
          ))}
          <li><strong>Total</strong><Money value={totalDinheiro} /></li>
        </ul>
      </section>
      <Pontos titulo="Felicidade" linhas={report.happiness} />
      <Pontos titulo="Saúde" linhas={report.health} />
      {report.events.length > 0 && (
        <section aria-label="Acontecimentos">
          <h3>Acontecimentos</h3>
          <ul className="lista">
            {report.events.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </section>
      )}
      <p className="rotulo">Saldo do ano: {formatBRL(totalDinheiro)}</p>
    </Modal>
  );
}
