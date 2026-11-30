import { MESES_RENDA_CLT } from '../config/economy';
import {
  CHANCE_CONHECER, CHANCE_FILHO_SURPRESA, CHANCE_FILHO_TENTANDO, CONJUGE_CUSTO_MENSAL, DIVORCIO, FESTA, FILHO_CUSTO_MENSAL, FILHO_FAIXAS, IDADE_CONHECER, IDADE_MAX_FILHO,
  NAMORO_CUSTO_MENSAL, NAMORO_MIN_ANOS, NOMES, PENSAO_FRACAO, PROFISSOES_PARCEIRO, SEPARACAO_CONTRIBUICAO, VELHICE,
} from '../config/family';
import { ESTRESSE_PARCELAS } from '../config/wellbeing';
import { forcedSale, incomeOfYear, pay, type Result } from './bank';
import { annualDebtPayments } from './loans';
import { formatBRL, type Cents } from './money';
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

function childBase(c: Child): { faixa: string; base: Cents } {
  const f = FILHO_FAIXAS;
  if (c.age <= f.bebeAte) return { faixa: 'creche', base: FILHO_CUSTO_MENSAL.bebe };
  if (c.age <= f.escolaAte) {
    return c.school === 'particular'
      ? { faixa: 'escola particular', base: FILHO_CUSTO_MENSAL.escolaParticular }
      : { faixa: 'escola pública', base: FILHO_CUSTO_MENSAL.escolaPublica };
  }
  return c.college === 'particular'
    ? { faixa: 'faculdade particular', base: FILHO_CUSTO_MENSAL.faculdadeParticular }
    : { faixa: 'faculdade pública', base: FILHO_CUSTO_MENSAL.faculdadePublica };
}

// Faixa e custo mensal (em centavos de hoje) de um filho: a UI e o extrato usam a mesma escolha.
export function childMonthlyCost(s: GameState, c: Child): { faixa: string; mensal: Cents } {
  const { faixa, base } = childBase(c);
  return { faixa, mensal: price(base, s) };
}

function childLine(s: GameState, c: Child): LedgerLine {
  const { faixa, base } = childBase(c);
  return { label: `Filho: ${c.name} (${faixa})`, amount: -price(base * 12, s) };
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

// Partilha na comunhão: metade do que o patrimônio cresceu acima de 0 desde o casamento, nunca mais que metade do patrimônio atual.
export function divorceSettlement(s: GameState): Cents {
  const p = s.family.partner;
  if (p?.stage !== 'casado' || p.regime !== 'comunhao') return 0;
  const nw = netWorth(s);
  const share = Math.round(Math.max(0, nw - Math.max(0, p.netWorthAtMarriage)) / 2);
  return Math.min(share, Math.floor(Math.max(0, nw) / 2));
}

// Divórcio sem mexer em currentYear: quem chama decide onde as linhas vão (extrato do ano ou fechamento).
// A partilha nunca vira cheque especial: se a conta ficar negativa, vende o que a venda forçada vende, na ordem da spec.
function divorceCore(s: GameState): { state: GameState; lines: LedgerLine[]; note: string } {
  const p = s.family.partner!;
  const lines: LedgerLine[] = [];
  let st: GameState = s;
  const share = divorceSettlement(s);
  if (share > 0) {
    lines.push({ label: 'Partilha do divórcio', amount: -share });
    st = { ...st, cash: st.cash - share };
    if (st.cash < 0) {
      const sold = forcedSale(st, 0);
      st = sold.state;
      lines.push(...sold.lines);
    }
  }
  const children = st.family.children.map((c) => (childrenAtHome(s).includes(c) ? { ...c, withEx: true } : c));
  const family = {
    ...st.family, partner: null, tryingChild: false, divorcedThisYear: true, children,
    alimony: children.some((c) => c.age < FILHO_FAIXAS.saiDeCasaAos),
  };
  return { state: { ...st, family }, lines, note: `Divórcio de ${p.name}.` };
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

export function tryChild(s: GameState, on: boolean): Result {
  if (s.family.partner?.stage !== 'casado') return fail('Você precisa estar casado.');
  if (on && s.age > IDADE_MAX_FILHO) return fail(`Depois dos ${IDADE_MAX_FILHO} anos o jogo não sorteia mais filhos.`);
  return { ok: true, state: { ...s, family: { ...s.family, tryingChild: on } } };
}

export function setSchool(s: GameState, index: number, school?: Child['school'], college?: Child['college']): Result {
  const c = s.family.children[index];
  if (!c) return fail('Filho não encontrado.');
  const children = s.family.children.map((x, i) => (i === index ? { ...x, school: school ?? x.school, college: college ?? x.college } : x));
  return { ok: true, state: { ...s, family: { ...s.family, children } } };
}

// Filhos: todos fazem um ano; depois, se casado e com idade, sorteia o nascimento.
function childStep(s: GameState, rng: Rng): GameState {
  let st = s;
  const sairam: string[] = [];
  const children = st.family.children.map((c) => {
    const next = { ...c, age: c.age + 1 };
    if (next.age === FILHO_FAIXAS.saiDeCasaAos && !c.withEx) sairam.push(c.name);
    return next;
  });
  st = { ...st, family: { ...st.family, children } };
  sairam.forEach((n) => { st = logEntry(st, `${n} saiu de casa.`); });
  if (st.family.alimony && !children.some((c) => c.withEx && c.age < FILHO_FAIXAS.saiDeCasaAos)) {
    st = { ...st, family: { ...st.family, alimony: false } };
  }
  if (st.family.partner?.stage === 'casado' && st.age <= IDADE_MAX_FILHO
    && rng.chance(st.family.tryingChild ? CHANCE_FILHO_TENTANDO : CHANCE_FILHO_SURPRESA)) {
    const name = NOMES[rng.int(0, NOMES.length - 1)];
    const baby: Child = { name, age: 0, school: 'publica', college: 'publica', withEx: false };
    st = logEntry({ ...st, family: { ...st.family, children: [...st.family.children, baby], bornThisYear: st.family.bornThisYear + 1 } }, `Nasceu ${name}!`);
  }
  return st;
}

// Velhice: um filho adulto ajuda quem tem pouco ou pede ajuda a quem tem muito.
function oldAgeStep(s: GameState, rng: Rng): { state: GameState; lines: LedgerLine[] } {
  if (s.age < VELHICE.idade || !s.family.children.some((c) => c.age >= FILHO_FAIXAS.saiDeCasaAos) || !rng.chance(VELHICE.chance)) {
    return { state: s, lines: [] };
  }
  const poor = s.cash < price(VELHICE.pobreAbaixo, s);
  if (!poor && !(netWorth(s) > price(VELHICE.ricoAcima, s))) return { state: s, lines: [] };
  const value = price(Math.round(rng.uniform(VELHICE.ajuda[0], VELHICE.ajuda[1])), s);
  const line: LedgerLine = poor ? { label: 'Ajuda de um filho', amount: value } : { label: 'Ajuda a um filho', amount: -value };
  return { state: logEntry({ ...s, cash: s.cash + line.amount }, `${line.label}: ${line.amount > 0 ? '+' : '-'}${formatBRL(value)}.`), lines: [line] };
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

  // 4. Velhice
  const old = oldAgeStep(st, rng);
  st = old.state;
  lines.push(...old.lines);
  return { state: st, notes, lines };
}
