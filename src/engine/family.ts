import { MESES_RENDA_CLT } from '../config/economy';
import {
  CHANCE_CONHECER, CONJUGE_CUSTO_MENSAL, DIVORCIO, FESTA, FILHO_CUSTO_MENSAL, FILHO_FAIXAS, IDADE_CONHECER, NAMORO_CUSTO_MENSAL,
  NAMORO_MIN_ANOS, NOMES, PENSAO_FRACAO, PROFISSOES_PARCEIRO, SEPARACAO_CONTRIBUICAO,
} from '../config/family';
import { ESTRESSE_PARCELAS } from '../config/wellbeing';
import { incomeOfYear, pay, type Result } from './bank';
import { annualDebtPayments } from './loans';
import type { Cents } from './money';
import type { Rng } from './rng';
import { childrenAtHome, netWorth, price } from './state';
import type { Child, GameState, LedgerLine, Regime } from './types';

const casadoComunhao = (s: GameState): boolean => s.family.partner?.stage === 'casado' && s.family.partner.regime === 'comunhao';

export function partnerAnnualNet(s: GameState): Cents {
  const p = s.family.partner;
  return p && casadoComunhao(s) ? MESES_RENDA_CLT * price(p.monthlyNet, s) : 0;
}

export function familyIncomeLines(s: GameState): LedgerLine[] {
  const amount = partnerAnnualNet(s);
  return amount > 0 ? [{ label: `Salário do cônjuge (${s.family.partner!.job})`, amount }] : [];
}

function childLine(s: GameState, c: Child): LedgerLine {
  const f = FILHO_FAIXAS;
  let nome: string;
  let mensal: Cents;
  if (c.age <= f.bebeAte) { nome = 'creche'; mensal = FILHO_CUSTO_MENSAL.bebe; }
  else if (c.age <= f.escolaAte) {
    if (c.school === 'particular') { nome = 'escola particular'; mensal = FILHO_CUSTO_MENSAL.escolaParticular; }
    else { nome = 'escola pública'; mensal = FILHO_CUSTO_MENSAL.escolaPublica; }
  } else if (c.college === 'particular') { nome = 'faculdade particular'; mensal = FILHO_CUSTO_MENSAL.faculdadeParticular; }
  else { nome = 'faculdade pública'; mensal = FILHO_CUSTO_MENSAL.faculdadePublica; }
  return { label: `Filho: ${c.name} (${nome})`, amount: -price(mensal * 12, s) };
}

export function familyCostLines(s: GameState, baseLines: LedgerLine[], netIncome: Cents): LedgerLine[] {
  const lines: LedgerLine[] = [];
  const p = s.family.partner;
  if (p?.stage === 'namoro') lines.push({ label: 'Namoro', amount: -price(NAMORO_CUSTO_MENSAL * 12, s) });
  else if (p && casadoComunhao(s)) lines.push({ label: 'Despesas do cônjuge', amount: -price(CONJUGE_CUSTO_MENSAL * 12, s) });
  else if (p?.stage === 'casado') {
    const moradia = baseLines
      .filter((l) => l.label === 'Custo de vida' || l.label === 'Aluguel' || l.label === 'Condomínio e IPTU')
      .reduce((sum, l) => sum + l.amount, 0);
    lines.push({ label: 'Contribuição do cônjuge', amount: Math.round(SEPARACAO_CONTRIBUICAO * -moradia) });
  }
  for (const c of childrenAtHome(s)) lines.push(childLine(s, c));
  if (s.family.alimony && s.family.children.some((c) => c.withEx && c.age < FILHO_FAIXAS.saiDeCasaAos)) {
    lines.push({ label: 'Pensão alimentícia', amount: -Math.round(PENSAO_FRACAO * netIncome) });
  }
  return lines.filter((l) => l.amount !== 0);
}

const fail = (error: string): Result => ({ ok: false, error });
const logEntry = (s: GameState, text: string): GameState => ({ ...s, log: [...s.log, { age: s.age, text }] });

export function acceptDate(s: GameState): Result {
  const offer = s.family.offer;
  if (!offer) return fail('Ninguém novo por enquanto.');
  const partner = { ...offer, stage: 'namoro' as const, yearsTogether: 0, regime: null, netWorthAtMarriage: 0 };
  return { ok: true, state: logEntry({ ...s, family: { ...s.family, partner, offer: null } }, `Começou a namorar ${offer.name}.`) };
}

export function endRelationship(s: GameState): Result {
  const p = s.family.partner;
  if (p?.stage !== 'namoro') return fail('Você não está namorando.');
  return { ok: true, state: logEntry({ ...s, family: { ...s.family, partner: null } }, `Terminou o namoro com ${p.name}.`) };
}

export function propose(s: GameState, party: keyof typeof FESTA, regime: Regime): Result {
  const p = s.family.partner;
  if (p?.stage !== 'namoro') return fail('Você não está namorando.');
  if (p.yearsTogether < NAMORO_MIN_ANOS) return fail(`Espere pelo menos ${NAMORO_MIN_ANOS} ${NAMORO_MIN_ANOS === 1 ? 'ano' : 'anos'} de namoro.`);
  const married = { ...p, stage: 'casado' as const, regime, netWorthAtMarriage: netWorth(s) };
  const patch: Partial<GameState> = { family: { ...s.family, partner: married, marriedThisYear: true } };
  const cost = price(FESTA[party], s);
  let r: Result;
  if (cost > 0) r = pay(s, 'Festa de casamento', cost, 'conta', patch);
  else r = { ok: true, state: { ...s, ...patch } };
  if (!r.ok) return r;
  const nome = regime === 'comunhao' ? 'comunhão parcial' : 'separação de bens';
  return { ok: true, state: logEntry(r.state, `Casou com ${p.name} (${nome}).`) };
}

// Divórcio sem mexer em currentYear: quem chama decide onde a linha da partilha vai (extrato do ano ou fechamento).
function divorceCore(s: GameState): { state: GameState; lines: LedgerLine[]; note: string } {
  const p = s.family.partner!;
  const lines: LedgerLine[] = [];
  let cash = s.cash;
  if (p.regime === 'comunhao') {
    const share = Math.round(Math.max(0, netWorth(s) - p.netWorthAtMarriage) / 2);
    if (share > 0) { lines.push({ label: 'Partilha do divórcio', amount: -share }); cash -= share; }
  }
  const children = s.family.children.map((c) => (childrenAtHome(s).includes(c) ? { ...c, withEx: true } : c));
  const family = {
    ...s.family, partner: null, tryingChild: false, divorcedThisYear: true, children,
    alimony: children.some((c) => c.age < FILHO_FAIXAS.saiDeCasaAos),
  };
  return { state: { ...s, cash, family }, lines, note: `Divórcio de ${p.name}.` };
}

export function divorce(s: GameState, _reason: 'escolha' | 'sorteio'): GameState {
  const d = divorceCore(s);
  return logEntry({ ...d.state, currentYear: [...d.state.currentYear, ...d.lines] }, d.note);
}

export function divorceAction(s: GameState): Result {
  if (s.family.partner?.stage !== 'casado') return fail('Você não está casado.');
  return { ok: true, state: divorce(s, 'escolha') };
}

export function divorceChance(s: GameState): number {
  const stress = s.cash < 0 || s.bank.revolving > 0 || annualDebtPayments(s) > ESTRESSE_PARCELAS.fracao * incomeOfYear(s);
  return DIVORCIO.base + (stress ? DIVORCIO.estresse : 0) + (s.happiness < DIVORCIO.felicidadeAbaixo ? DIVORCIO.infeliz : 0);
}

// Filhos: reservado para a Task 3.
function childStep(s: GameState, _rng: Rng): GameState {
  return s;
}

// Sorteios de família no fechamento do ano, depois de todos os outros do rng principal.
export function familyEvents(s: GameState, rng: Rng): { state: GameState; notes: string[]; lines: LedgerLine[] } {
  let st: GameState = { ...s, family: { ...s.family, offer: null } }; // oferta não aceita expira
  const notes: string[] = [];
  const lines: LedgerLine[] = [];
  if (st.family.partner) {
    const p = st.family.partner;
    st = { ...st, family: { ...st.family, partner: { ...p, yearsTogether: p.yearsTogether + 1 } } };
  }

  // 1. Encontro
  if (!st.family.partner && st.age >= IDADE_CONHECER[0] && st.age <= IDADE_CONHECER[1] && rng.chance(CHANCE_CONHECER)) {
    const name = NOMES[rng.int(0, NOMES.length - 1)];
    const job = PROFISSOES_PARCEIRO[rng.int(0, PROFISSOES_PARCEIRO.length - 1)];
    st = { ...st, family: { ...st.family, offer: { name, job: job.nome, monthlyNet: job.mensal } } };
    notes.push(`Você conheceu ${name}, ${job.nome}.`);
  }

  // 2. Filhos
  st = childStep(st, rng);

  // 3. Divórcio
  if (st.family.partner?.stage === 'casado' && rng.chance(divorceChance(st))) {
    const d = divorceCore(st);
    st = d.state;
    lines.push(...d.lines);
    notes.push(d.note);
  }

  // 4. Velhice: Task 3.
  return { state: st, notes, lines };
}
