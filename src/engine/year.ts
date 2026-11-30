import { DEMANDA_MAX, DEMANDA_MIN, FIES_ANOS, FIES_JUROS } from '../config/careers';
import { bankClose, bankEvents, creditLimit, forcedSale, incomeOfYear } from './bank';
import { resolveEnem } from './enem';
import { advanceEconomy } from './economy';
import { openYearEvents } from './events';
import { familyEvents, familyIncomeLines } from './family';
import { marketClose } from './invest';
import { collectiblesClose } from './opportunities';
import {
  advanceCareer, advanceStudy, annualNetIncome, tuitionThisYear,
} from './careers';
import { FELICIDADE_MINIMA_ANO, IDADE_MAIORIDADE } from '../config/wellbeing';
import { annualCostLines, depreciateCar, subscriptionCostLines } from './lifestyle';
import { annualDebtPayments, paymentDue } from './loans';
import { annuityPayment, type Cents } from './money';
import { IDADE_INSS, META_INDEPENDENCIA } from '../config/retirement';
import { MESES_RENDA_CLT } from '../config/economy';
import { inssBenefitMonthly, reachedFi, recordContribution } from './retirement';
import { retrato, marcosDoAno } from './report';
import { rngFrom } from './rng';
import { netWorth, newGame } from './state';
import { timeBudget } from './tempo';
import { TEMPO } from '../config/tempo';
import type { Debt, GameOverReason, GameState, LedgerLine, LogEntry } from './types';
import {
  clampHappiness, clampHealth, happinessLines, healthLines, naturalDeathChance, nextStreaks,
} from './wellbeing';

export { creditLimit, incomeOfYear } from './bank';
export { annualDebtPayments } from './loans';

const sumAmount = (lines: { amount: Cents }[]): Cents => lines.reduce((acc, l) => acc + l.amount, 0);
const sumDelta = (lines: { delta: number }[]): number => lines.reduce((acc, l) => acc + l.delta, 0);

export function startGame(name: string, avatar: string, seed: number): GameState {
  return openYear(newGame(name, avatar, seed));
}

export function openYear(s: GameState): GameState {
  const rng = rngFrom(s.rngState);
  const st: GameState = { ...s };
  if (st.year > 1) st.priceIndex = st.priceIndex * (1 + st.economy.current.ipca);
  st.demand = rng.uniform(DEMANDA_MIN, DEMANDA_MAX);

  const lines: LedgerLine[] = [];
  const income = annualNetIncome(st, rng);
  if (income.amount > 0) lines.push({ label: income.label, amount: income.amount });
  const contributed = recordContribution(st, income.contributionBase);
  st.inss = contributed.inss;
  if (st.age >= IDADE_INSS) {
    const benefit = MESES_RENDA_CLT * inssBenefitMonthly(st);
    // O rótulo não começa com 'Salário líquido'/'Receita líquida': incomeOfYear depende desse prefixo para não contar o INSS como renda de trabalho.
    if (benefit > 0) lines.push({ label: 'Aposentadoria do INSS', amount: benefit });
  }
  lines.push(...familyIncomeLines(st));
  lines.push(...annualCostLines(st, income.amount, st.retired, { assinaturas: false }));

  // Parcelas: o juros do ano sai da parcela, o restante abate o principal.
  const debts: Debt[] = [];
  for (const d of st.debts) {
    if (d.carencia) { debts.push(d); continue; }
    const parcela = paymentDue(d);
    lines.push({ label: `Parcela: ${d.label}`, amount: -parcela });
    const juros = Math.round(d.principal * d.annualRate);
    const principal = d.principal - (parcela - juros);
    const yearsLeft = d.yearsLeft - 1;
    if (yearsLeft > 0 && principal > 0) debts.push({ ...d, principal, yearsLeft });
  }

  // FIES: a mensalidade do ano vira dívida em carência em vez de sair da conta.
  const study = st.career.study;
  if (study && study.mode === 'particular' && study.fies) {
    const tuition = tuitionThisYear(st);
    const i = debts.findIndex((d) => d.kind === 'fies');
    if (i >= 0) debts[i] = { ...debts[i], principal: debts[i].principal + tuition };
    else {
      debts.push({
        id: 'fies', kind: 'fies', label: 'FIES', principal: tuition, annualRate: FIES_JUROS,
        yearsLeft: FIES_ANOS, annualPayment: 0, carencia: true, system: 'price',
      });
    }
  }

  const log: LogEntry[] = st.year > 1 ? [...st.log, { age: st.age, text: `Ano ${st.year}: ${st.age} anos.` }] : st.log;
  // Imprevistos entram no fim, depois de renda, custos e parcelas (o ano 1 não sorteia).
  return openYearEvents({
    ...st,
    aberturaAno: { career: st.career, family: st.family },
    debts,
    log,
    leisureThisYear: [],
    currentYear: lines,
    cash: st.cash + sumAmount(lines),
    rngState: rng.state(),
  });
}

const MOTIVO: Record<GameOverReason, string> = { morte: 'morte', falencia: 'falência', esgotamento: 'esgotamento' };

export function endYear(s: GameState): GameState {
  if (s.gameOver) return s;
  const rng = rngFrom(s.rngState);
  const logStart = s.log.length;
  let st: GameState = { ...s };
  const closing: LedgerLine[] = [];
  const addLog = (text: string): void => { st = { ...st, log: [...st.log, { age: s.age, text }] }; };
  const post = (label: string, amount: Cents): void => {
    closing.push({ label, amount });
    st = { ...st, cash: st.cash + amount };
  };
  let over: GameOverReason | null = null;
  const inicio = retrato(s);
  let notaEnem: number | null = null;
  let esgotamento = false;

  // 1. Saúde
  const health = healthLines(st, rng);
  if (health.medicalCost > 0) post('Gastos médicos', -health.medicalCost);
  st.health = clampHealth(st.health + sumDelta(health.lines));

  // 1b. Mercado do ano que acaba (fluxo de rng da economia; não consome o rng principal)
  const market = marketClose(st);
  st = market.state;
  closing.push(...market.lines);
  const investimentos = market.resultados;
  market.notes.forEach(addLog);

  // 1c. Colecionáveis que vencem (fluxo de rng dos eventos)
  const col = collectiblesClose(st);
  st = col.state;
  closing.push(...col.lines);
  col.notes.forEach(addLog);

  // 1d. Assinaturas provisionadas: o ano inteiro das que estão ligadas agora (ADR-003)
  for (const l of subscriptionCostLines(st)) post(l.label, l.amount);

  // 2. Fechamento bancário: fatura, rotativo, juros do cheque e cartão estourado
  const closeBank = bankClose(st);
  st = closeBank.state;
  closing.push(...closeBank.lines);
  closeBank.notes.forEach(addLog);

  // 3. Venda forçada até o limite do cheque especial; falência se não bastar
  const sale = forcedSale(st, creditLimit(s));
  st = sale.state;
  closing.push(...sale.lines);
  if (sale.bankrupt) over = 'falencia';

  // 3b. Independência financeira (depois do banco e da venda forçada)
  if (st.fiAge === null && reachedFi(st)) {
    st.fiAge = s.age;
    addLog(`Independência financeira aos ${s.age} anos: seus investimentos pagam ${META_INDEPENDENCIA} anos de despesas.`);
  }

  // 4. Felicidade (depois do banco; a renda do ano é a lançada na abertura)
  const renda = incomeOfYear(s);
  const happiness = happinessLines(st, annualDebtPayments(st), renda);
  st.happiness = clampHappiness(st.happiness + sumDelta(happiness));
  // Os pendentes dos imprevistos já foram lidos por saúde e felicidade.
  st.events = { ...st.events, pendingHealth: [], pendingHappiness: [] };
  // Os flags do ano já foram lidos pela felicidade.
  st.family = { ...st.family, marriedThisYear: false, bornThisYear: 0, divorcedThisYear: false };

  // 5. Fim por saúde
  if (!over && st.health <= 0) over = 'morte';

  // 6. Esgotamento
  if (!over) {
    if (st.happiness < FELICIDADE_MINIMA_ANO) {
      st.burnoutStreak += 1;
      if (st.burnoutStreak >= 2) over = 'esgotamento';
      else {
        st.burnoutPenalty = true;
        esgotamento = true;
        addLog('Esgotamento: afastado do trabalho, salário −30% no próximo ano.');
      }
    } else {
      st.burnoutStreak = 0;
      st.burnoutPenalty = false;
    }
  }

  if (!over) {
    // 7. Carreira e estudo
    const enem = resolveEnem(st, rng);
    st = { ...enem.state, career: { ...enem.state.career, enem: { ...enem.state.career.enem, sisuNoAno: false } } };
    notaEnem = enem.nota;
    if (enem.nota !== null) addLog(`Sua nota no ENEM: ${enem.nota}.`);
    const old = st.career.study;
    const graduatingWithFies = old !== null && old.mode === 'particular' && old.fies && old.yearsDone + 1 >= old.yearsTotal;
    st = advanceStudy(st);
    if (graduatingWithFies) {
      st = {
        ...st,
        debts: st.debts.map((d) => (d.kind === 'fies' && d.carencia
          ? { ...d, carencia: false, annualPayment: annuityPayment(d.principal, FIES_JUROS, FIES_ANOS), yearsLeft: FIES_ANOS }
          : d)),
      };
    }
    st = advanceCareer(st, rng);

    // 8. Carro e streaks
    st = depreciateCar(st);
    st.streaks = nextStreaks(st);

    // 9. Morte natural
    if (rng.chance(naturalDeathChance(s.age, st.health))) over = 'morte';

    // 10. Eventos do banco (só se o jogo continua)
    if (!over) {
      const ev = bankEvents(st, rng);
      st = ev.state;
      ev.notes.forEach(addLog);
      // 10b. Família (depois de todos os sorteios que já existiam)
      const fam = familyEvents(st, rng);
      st = fam.state;
      closing.push(...fam.lines);
      fam.notes.forEach(addLog);
      // 11. Economia do próximo ano (fluxo de rng próprio)
      const eco = advanceEconomy(st);
      st = eco.state;
      addLog(eco.note);
    }
  }

  // Visão do ano que começa: um ano mais velho (ensino médio sai aos 18) e sem o lazer já feito.
  const proximoAno = (x: GameState): GameState => ({ ...x, age: s.age + 1, leisureThisYear: [] });

  // Promoção aos 18: antes do relatório, para o aviso entrar no extrato do ano (registro com a idade nova).
  // ADR-004: só passa a integral se couber nas horas.
  if (!over && s.age + 1 === IDADE_MAIORIDADE && st.career.job === 'part' && !st.career.study?.partTime) {
    if (timeBudget(proximoAno(st)).livre - (TEMPO.empregoIntegral - TEMPO.empregoMeio) >= 0) {
      st = { ...st, career: { ...st.career, job: 'full' }, log: [...st.log, { age: IDADE_MAIORIDADE, text: 'Você fez 18 anos: seu emprego passou a tempo integral.' }] };
    } else {
      st = { ...st, log: [...st.log, { age: IDADE_MAIORIDADE, text: 'Você fez 18 anos, mas não tem tempo para o emprego em tempo integral.' }] };
    }
  }

  // ADR-004: ajuste automático do tempo (filho que nasceu, etc.). As assinaturas já foram cobradas no passo 1d,
  // então desligar aqui só vale para o ano seguinte, sem devolução.
  if (!over) {
    const cortes: { quando: (x: GameState) => boolean; aplica: (x: GameState) => GameState; texto: string }[] = [
      { quando: (x) => x.subscriptions.clube, aplica: (x) => ({ ...x, subscriptions: { ...x.subscriptions, clube: false } }), texto: 'Sem tempo: o clube foi cancelado.' },
      { quando: (x) => x.subscriptions.academia, aplica: (x) => ({ ...x, subscriptions: { ...x.subscriptions, academia: false } }), texto: 'Sem tempo: a academia foi cancelada.' },
      { quando: (x) => x.family.tryingChild, aplica: (x) => ({ ...x, family: { ...x.family, tryingChild: false } }), texto: 'Sem tempo: você parou de tentar ter filho.' },
      { quando: (x) => x.career.job === 'full', aplica: (x) => ({ ...x, career: { ...x.career, job: 'part' } }), texto: 'Sem tempo: o emprego passou a meio período.' },
      { quando: (x) => x.career.job !== 'none', aplica: (x) => ({ ...x, career: { ...x.career, job: 'none' } }), texto: 'Sem tempo: você deixou o emprego.' },
    ];
    for (const c of cortes) {
      if (timeBudget(proximoAno(st)).livre >= 0) break;
      if (!c.quando(st)) continue;
      st = c.aplica(st);
      addLog(c.texto);
    }
  }

  // 11. Relatório
  const money = [...s.currentYear, ...closing];
  st.lastReport = {
    age: s.age, money, happiness, health: health.lines, events: st.log.slice(logStart).map((l) => l.text),
    inicio, fim: retrato(st), investimentos,
    marcos: marcosDoAno(s.aberturaAno ? { ...s, ...s.aberturaAno } : s, st, { notaEnem, esgotamento, independencia: s.fiAge === null && st.fiAge !== null }),
  };
  st.currentYear = money;
  st.peakNetWorth = Math.max(st.peakNetWorth, netWorth(st));
  st.netWorthHistory = [...st.netWorthHistory, { age: s.age, value: netWorth(st) }];
  st.rngState = rng.state();

  // 12. Próximo ano ou fim
  if (over) {
    st.gameOver = { reason: over, age: s.age };
    addLog(`Fim: ${MOTIVO[over]} aos ${s.age} anos.`);
    return st;
  }
  st.age = s.age + 1;
  st.year = s.year + 1;
  return openYear(st);
}
