import { useState } from 'react';
import { formatBRL } from '../../engine/money';
import { netWorth } from '../../engine/state';
import type { GameState, LedgerLine } from '../../engine/types';
import { NOME_IMOVEL } from '../../config/lifestyle';
import { useGame } from '../GameContext';
import { yearSummary } from '../summary';
import { Modal } from './Modal';
import { Money } from './Money';
import { horasTexto } from '../horas';
import { TempoDetalhe } from './Tempo';
import { timeBudget } from '../../engine/tempo';

type Detalhe = 'renda' | 'despesas' | 'patrimonio' | 'conta' | 'felicidade' | 'saude';

function patrimonio(s: GameState): LedgerLine[] {
  const linhas: LedgerLine[] = [{ label: 'Conta', amount: s.cash }];
  if (s.housing.kind === 'propria') linhas.push({ label: 'Casa própria', amount: s.housing.value });
  if (s.car) linhas.push({ label: 'Carro', amount: s.car.value });
  const investido = Object.values(s.investments).reduce((soma, h) => soma + (h?.value ?? 0), 0);
  if (investido > 0) linhas.push({ label: 'Investimentos', amount: investido });
  for (const r of s.rentals) linhas.push({ label: `Imóvel ${NOME_IMOVEL[r.tier]} alugado`, amount: r.value });
  for (const d of s.debts) linhas.push({ label: `Dívida: ${d.label}`, amount: -d.principal });
  if (s.bank.cardInvoice > 0) linhas.push({ label: 'Fatura do cartão', amount: -s.bank.cardInvoice });
  if (s.bank.revolving > 0) linhas.push({ label: 'Rotativo do cartão', amount: -s.bank.revolving });
  return linhas;
}

function linhasDe(d: Detalhe, s: GameState): LedgerLine[] {
  switch (d) {
    case 'renda': return s.currentYear.filter(l => l.amount > 0);
    case 'despesas': return s.currentYear.filter(l => l.amount < 0);
    case 'patrimonio': return patrimonio(s);
    case 'conta': return s.currentYear;
    default: return [];
  }
}

const TITULOS: Record<Detalhe, string> = {
  renda: 'Renda do ano',
  despesas: 'Despesas do ano',
  patrimonio: 'Patrimônio',
  conta: 'Conta',
  felicidade: 'Felicidade',
  saude: 'Saúde',
};

export function Painel({ onMenu }: { onMenu?: () => void }) {
  const { state: s } = useGame();
  const [aberto, setAberto] = useState<Detalhe | null>(null);
  const [tempoAberto, setTempoAberto] = useState(false);
  if (!s) return null;

  const r = yearSummary(s);
  const linhas = aberto ? linhasDe(aberto, s) : [];
  const relatorio = s.lastReport;
  const pontos = aberto === 'felicidade' ? relatorio?.happiness : aberto === 'saude' ? relatorio?.health : undefined;

  return (
    <header className="painel">
      <div className="painel-dentro">
      <div className="painel-topo">
        <div className="painel-ano">{`Ano ${s.year} · ${s.age} anos`}</div>
        <button type="button" className="menu-btn" aria-label="Menu" onClick={() => onMenu?.()}>☰</button>
      </div>
      <div className="painel-grade">
        <button type="button" className="painel-item" onClick={() => setAberto('patrimonio')}>
          <span className="rotulo">Patrimônio</span>
          <Money value={netWorth(s)} />
        </button>
        <button type="button" className="painel-item" onClick={() => setAberto('conta')}>
          <span className="rotulo">Conta</span>
          <Money value={s.cash} />
        </button>
        <button type="button" className="painel-item" onClick={() => setAberto('felicidade')}>
          <span className="rotulo">😊 Felicidade</span>
          <span className="num">{s.happiness}</span>
        </button>
        <button type="button" className="painel-item" onClick={() => setAberto('saude')}>
          <span className="rotulo">❤️ Saúde</span>
          <span className="num">{s.health}</span>
        </button>
      </div>
      <div className="painel-linha">
        <button type="button" className="chip" onClick={() => setAberto('renda')}>
          {`Renda ${formatBRL(r.monthlyNet)}/mês`}
        </button>
        <button type="button" className="chip" onClick={() => setAberto('despesas')}>
          {`Despesas ${formatBRL(r.monthlyExpenses)}/mês`}
        </button>
        <button type="button" className="chip" onClick={() => setTempoAberto(true)}>
          {`⏳ Livre ${horasTexto(Math.max(0, timeBudget(s).livre))}/sem`}
        </button>
        <span className="chip chip-sobra">
          <span>Sobra do ano:</span> <Money value={r.surplusYear} />
        </span>
      </div>
      </div>

      {tempoAberto && <TempoDetalhe onClose={() => setTempoAberto(false)} />}
      {aberto && (
        <Modal title={TITULOS[aberto]} onClose={() => setAberto(null)}>
          {pontos ? (
            <ul className="lista">
              {pontos.map((p, i) => <li key={i}><span>{p.label}</span><span>{p.delta > 0 ? `+${p.delta}` : p.delta}</span></li>)}
            </ul>
          ) : linhas.length === 0 ? (
            <p>Nada para mostrar ainda.</p>
          ) : (
            <ul className="lista">
              {linhas.map((l, i) => <li key={i}><span>{l.label}</span><Money value={l.amount} /></li>)}
            </ul>
          )}
        </Modal>
      )}
    </header>
  );
}
