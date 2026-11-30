import { formatBRL, formatPct, type Cents } from '../../engine/money';
import type { GameState, GrupoMarco, LedgerLine, Marco, ScoreLine, YearReport } from '../../engine/types';
import { Alerta } from '../components/Alerta';
import { Botao } from '../components/Botao';
import { Modal } from '../components/Modal';
import { Money } from '../components/Money';
import { Numeros } from '../components/Numeros';
import { Topico } from '../components/Topico';
import { destaques, iconeAtivo, proximoAno } from '../virada';

const MENOS = '−';
const sinalBRL = (c: Cents): string => `${c < 0 ? MENOS : '+'}${formatBRL(Math.abs(c))}`;
const sinalNum = (n: number): string => (n < 0 ? `${MENOS}${Math.abs(n)}` : n > 0 ? `+${n}` : '0');
const soma = (l: ScoreLine[]): number => l.reduce((a, x) => a + x.delta, 0);

function Pontos({ linhas }: { linhas: ScoreLine[] }) {
  return (
    <ul className="lista">
      {linhas.map((l, i) => (
        <li key={i}><span>{l.label}</span><span className={`num ${l.delta < 0 ? 'neg' : 'pos'}`}>{sinalNum(l.delta)}</span></li>
      ))}
    </ul>
  );
}

function Linhas({ titulo, linhas }: { titulo: string; linhas: LedgerLine[] }) {
  if (linhas.length === 0) return null;
  return (
    <>
      <h4 className="topico-sub">{titulo}</h4>
      <ul className="lista">
        {linhas.map((l, i) => <li key={i}><span>{l.label}</span><Money value={l.amount} /></li>)}
      </ul>
    </>
  );
}

function ListaMarcos({ marcos }: { marcos: Marco[] }) {
  return (
    <ul className="lista">
      {marcos.map((m, i) => (
        <li key={i}><span><span aria-hidden="true">{m.icone}</span> {m.texto}</span></li>
      ))}
    </ul>
  );
}

function Investimentos({ lista }: { lista: NonNullable<YearReport['investimentos']> }) {
  const total = lista.reduce((a, x) => a + (x.depois - x.antes), 0);
  const resumo = lista.length === 0 ? 'Sem investimentos' : `no total ${sinalBRL(total)}`;
  return (
    <Topico icone="📈" titulo="Investimentos" resumo={resumo} abertoInicial>
      {lista.length === 0 ? (
        <p>Você não tinha investimentos</p>
      ) : (
        <ul className="lista">
          {lista.map((a) => (
            <li key={a.id}>
              <span className="ativo-nome">
                <strong><span aria-hidden="true">{iconeAtivo(a.id)}</span> {a.nome}</strong>
                <span className="rotulo">{`${formatBRL(a.antes)} → ${formatBRL(a.depois)}`}</span>
              </span>
              <span className={`selo ${a.retorno < 0 ? 'selo-ruim' : 'selo-bom'}`}>
                {`${a.retorno < 0 ? MENOS : '+'}${formatPct(Math.abs(a.retorno))}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Topico>
  );
}

export function ViradaDoAno({ report, state, onClose }: { report: YearReport; state: GameState; onClose(): void }) {
  const manchetes = destaques(report);
  const marcosDe = (g: GrupoMarco): Marco[] => (report.marcos ?? []).filter((m) => m.grupo === g);
  const carreira = marcosDe('carreira');
  const familia = marcosDe('familia');
  const entrou = report.money.filter((l) => l.amount > 0);
  const saiu = report.money.filter((l) => l.amount < 0);
  const saldoAno = report.money.reduce((a, l) => a + l.amount, 0);
  const dFelic = report.inicio && report.fim ? report.fim.happiness - report.inicio.happiness : soma(report.happiness);
  const dSaude = report.inicio && report.fim ? report.fim.health - report.inicio.health : soma(report.health);
  const prox = proximoAno(state);
  const idade = report.age + 1;

  return (
    <Modal title={`🎉 Você fez ${idade} anos`} onClose={onClose} semFechar larga>
      {manchetes.length > 0 && (
        <section aria-label="Destaques do ano">
          <ul className="destaques">
            {manchetes.map((d, i) => <li key={i} className={`manchete manchete-${d.tom}`}>{d.texto}</li>)}
          </ul>
        </section>
      )}

      <h3 className="virada-grupo">{`📜 O que você fez nos ${report.age} anos`}</h3>
      {report.investimentos && <Investimentos lista={report.investimentos} />}
      <Topico icone="💰" titulo="Dinheiro" resumo={`Saldo do ano ${sinalBRL(saldoAno)}`}>
        {report.fim && <p className="rotulo">{`Conta: ${formatBRL(report.fim.cash - saldoAno)} → ${formatBRL(report.fim.cash)}`}</p>}
        <Linhas titulo="Entrou" linhas={entrou} />
        <Linhas titulo="Saiu" linhas={saiu} />
      </Topico>
      {carreira.length > 0 && (
        <Topico icone="🎓" titulo="Carreira e estudo" resumo={`${carreira.length} ${carreira.length === 1 ? 'novidade' : 'novidades'}`}>
          <ListaMarcos marcos={carreira} />
        </Topico>
      )}
      {familia.length > 0 && (
        <Topico icone="👪" titulo="Família" resumo={`${familia.length} ${familia.length === 1 ? 'novidade' : 'novidades'}`}>
          <ListaMarcos marcos={familia} />
        </Topico>
      )}
      <Topico icone="😊" titulo="Felicidade e saúde" resumo={`Felicidade ${sinalNum(dFelic)} · Saúde ${sinalNum(dSaude)}`}>
        <h4 className="topico-sub">Felicidade</h4>
        <Pontos linhas={report.happiness} />
        <h4 className="topico-sub">Saúde</h4>
        <Pontos linhas={report.health} />
      </Topico>

      <h3 className="virada-grupo">{`⏭ Nos ${idade} anos`}</h3>
      <div role="group" aria-label="Próximo ano">
        <Numeros
          itens={[
            { rotulo: 'Economia', valor: <span className="num-pequeno">{prox.economia}</span> },
            { rotulo: 'Curso', valor: <span className="num-pequeno">{prox.curso}</span> },
            { rotulo: 'Parcelas no ano', valor: <Money value={-prox.parcelas} /> },
            { rotulo: 'Salário por mês', valor: <Money value={prox.salarioMes} /> },
          ]}
        />
      </div>
      <h4 className="topico-sub">{`Já na abertura dos ${idade} anos`}</h4>
      <Topico icone="🧾" titulo="Abertura do ano" resumo={sinalBRL(prox.abertura.total)}>
        <Linhas titulo="Entrou" linhas={prox.abertura.entradas} />
        <Linhas titulo="Saiu" linhas={prox.abertura.linhas} />
      </Topico>
      <Numeros itens={[{ rotulo: 'Conta agora', valor: <Money value={prox.contaAgora} /> }]} />
      {prox.avisos.map((a) => <Alerta key={a}>{a}</Alerta>)}
      <Botao className="btn-grande" onClick={onClose}>{`Começar os ${idade} anos`}</Botao>
    </Modal>
  );
}
