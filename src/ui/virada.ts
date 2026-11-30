import { ATIVOS } from '../config/investments';
import { NOMES_CURSO } from '../config/careers';
import { FELICIDADE_MINIMA_ANO } from '../config/wellbeing';
import { formatPct, type Cents } from '../engine/money';
import type { AssetId, GameState, LedgerLine, TomMarco, YearReport } from '../engine/types';
import { annualDebtPayments, incomeOfYear } from '../engine/year';
import { FASE } from './screens/investir/fases';

const ICONE_CLASSE = { renda_fixa: '🏦', acao: '📈', fii: '🏢', cripto: '🪙', ouro: '🥇' } as const;
export const iconeAtivo = (id: AssetId): string => ICONE_CLASSE[ATIVOS[id].classe];

export type Destaque = { texto: string; tom: TomMarco };

const MAX_DESTAQUES = 4;
const VARIACAO_FORTE = 5;

// Manchetes do topo da virada: maior ganho, maior perda, marcos bons/ruins, mudança forte de felicidade/saúde.
export function destaques(r: YearReport): Destaque[] {
  const out: Destaque[] = [];
  const invest = (r.investimentos ?? []).map((a) => ({ a, delta: a.depois - a.antes }));
  const ganho = invest.filter((x) => x.delta > 0).sort((x, y) => y.delta - x.delta)[0];
  if (ganho) out.push({ texto: `${iconeAtivo(ganho.a.id)} ${ganho.a.nome} rendeu +${formatPct(ganho.a.retorno)} — deu certo!`, tom: 'bom' });
  const perda = invest.filter((x) => x.delta < 0).sort((x, y) => x.delta - y.delta)[0];
  if (perda) out.push({ texto: `${iconeAtivo(perda.a.id)} ${perda.a.nome} caiu ${formatPct(Math.abs(perda.a.retorno))} — deu errado.`, tom: 'ruim' });
  for (const m of r.marcos ?? []) if (m.tom !== 'neutro') out.push({ texto: m.texto, tom: m.tom });
  if (r.inicio && r.fim) {
    const variacoes: [string, number][] = [
      ['😊 Felicidade', r.fim.happiness - r.inicio.happiness],
      ['❤️ Saúde', r.fim.health - r.inicio.health],
    ];
    for (const [nome, d] of variacoes) {
      if (Math.abs(d) >= VARIACAO_FORTE) out.push({ texto: `${nome} ${d < 0 ? 'caiu' : 'subiu'} ${Math.abs(d)}.`, tom: d < 0 ? 'ruim' : 'bom' });
    }
  }
  return out.slice(0, MAX_DESTAQUES);
}

const MAX_LINHAS_ABERTURA = 5;

export interface ProximoAno {
  economia: string; curso: string; parcelas: Cents; salarioMes: Cents; avisos: string[];
  abertura: { total: Cents; linhas: LedgerLine[]; entradas: LedgerLine[] }; contaAgora: Cents;
}

// Resumo do ano que começa, calculado do estado já fechado.
export function proximoAno(s: GameState): ProximoAno {
  const { ipca, selic, phase } = s.economy.current;
  const st = s.career.study;
  const parcelas = annualDebtPayments(s);
  const avisos: string[] = [];
  if (parcelas > 0) avisos.push('As parcelas saem da conta na abertura do ano.');
  if (s.cash < 0) avisos.push('Sua conta está negativa: haverá juros do cheque especial.');
  if (s.happiness < FELICIDADE_MINIMA_ANO + 10) avisos.push('Felicidade perto do esgotamento: faça lazer.');
  return {
    economia: `IPCA ${formatPct(ipca)} · Selic ${formatPct(selic)} · ${FASE[phase]}`,
    curso: st ? `${NOMES_CURSO[st.courseId]} ${st.yearsDone}/${st.yearsTotal}` : 'Sem curso',
    parcelas,
    salarioMes: Math.round(incomeOfYear(s) / 12),
    avisos,
    abertura: {
      total: s.currentYear.reduce((a, l) => a + l.amount, 0),
      linhas: s.currentYear.filter((l) => l.amount < 0).sort((a, b) => a.amount - b.amount).slice(0, MAX_LINHAS_ABERTURA),
      entradas: s.currentYear.filter((l) => l.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, MAX_LINHAS_ABERTURA),
    },
    contaAgora: s.cash,
  };
}
