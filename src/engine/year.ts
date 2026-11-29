import { DEMANDA_MAX, DEMANDA_MIN, FIES_ANOS, FIES_JUROS } from '../config/careers';
import { CHEQUE_ESPECIAL_JUROS_MES, CHEQUE_ESPECIAL_LIMITE_FRACAO } from '../config/bank';
import { IPCA_FIXO, VENDA_FORCADA_DESCONTO_IMOVEL } from '../config/economy';
import {
  advanceCareer, advanceStudy, annualNetIncome, courseName, resolveVestibular, tuitionThisYear,
} from './careers';
import { FELICIDADE_MINIMA_ANO } from '../config/wellbeing';
import { annualCostLines, depreciateCar } from './lifestyle';
import { annuityPayment, compound, type Cents } from './money';
import { rngFrom } from './rng';
import { netWorth, newGame } from './state';
import type { Debt, GameOverReason, GameState, LedgerLine, LogEntry } from './types';
import {
  clampHappiness, clampHealth, happinessLines, healthLines, naturalDeathChance, nextStreaks,
} from './wellbeing';

const sumAmount = (lines: { amount: Cents }[]): Cents => lines.reduce((acc, l) => acc + l.amount, 0);
const sumDelta = (lines: { delta: number }[]): number => lines.reduce((acc, l) => acc + l.delta, 0);

// Soma das parcelas anuais das dívidas fora da carência (usada também pela prévia da UI).
export function annualDebtPayments(s: GameState): Cents {
  return s.debts.filter((d) => !d.carencia).reduce((acc, d) => acc + d.annualPayment, 0);
}

// Renda líquida de trabalho lançada na abertura do ano (0 se não houver).
// Não recalcula annualNetIncome: isso consumiria o rng do influenciador de novo.
export function incomeOfYear(s: GameState): Cents {
  const line = s.currentYear.find(
    (l) => l.amount > 0 && (l.label.startsWith('Salário líquido') || l.label.startsWith('Receita líquida')),
  );
  return line ? line.amount : 0;
}

// Limite do cheque especial: fração da renda líquida mensal do ano (0 sem renda). Usado no fechamento e na UI.
export function creditLimit(s: GameState): Cents {
  return Math.round((CHEQUE_ESPECIAL_LIMITE_FRACAO * incomeOfYear(s)) / 12);
}

export function startGame(name: string, avatar: string, seed: number): GameState {
  return openYear(newGame(name, avatar, seed));
}

export function openYear(s: GameState): GameState {
  const rng = rngFrom(s.rngState);
  const st: GameState = { ...s };
  if (st.year > 1) st.priceIndex = st.priceIndex * (1 + IPCA_FIXO);
  st.demand = rng.uniform(DEMANDA_MIN, DEMANDA_MAX);

  const lines: LedgerLine[] = [];
  const income = annualNetIncome(st, rng);
  if (income.amount > 0) lines.push({ label: income.label, amount: income.amount });
  lines.push(...annualCostLines(st, income.amount));

  // Parcelas: o juros do ano sai da parcela, o restante abate o principal.
  const debts: Debt[] = [];
  for (const d of st.debts) {
    if (d.carencia) { debts.push(d); continue; }
    lines.push({ label: `Parcela: ${d.label}`, amount: -d.annualPayment });
    const juros = Math.round(d.principal * d.annualRate);
    const principal = d.principal - (d.annualPayment - juros);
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
  return {
    ...st,
    debts,
    log,
    leisureThisYear: [],
    currentYear: lines,
    cash: st.cash + sumAmount(lines),
    rngState: rng.state(),
  };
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

  // 1. Saúde
  const health = healthLines(st, rng);
  if (health.medicalCost > 0) post('Gastos médicos', -health.medicalCost);
  st.health = clampHealth(st.health + sumDelta(health.lines));

  // 2. Felicidade (a renda do ano é a lançada na abertura)
  const renda = incomeOfYear(s);
  const happiness = happinessLines(st, annualDebtPayments(st), renda);
  st.happiness = clampHappiness(st.happiness + sumDelta(happiness));

  // 3. Juros da conta negativa
  if (st.cash < 0) post('Juros do cheque especial', -Math.round(-st.cash * compound(CHEQUE_ESPECIAL_JUROS_MES, 12)));

  // 4. Limite e venda forçada
  const limite = creditLimit(s);
  if (st.cash < -limite && st.car) {
    post('Venda forçada: carro', st.car.value);
    st.car = null;
  }
  if (st.cash < -limite && st.housing.kind === 'propria') {
    post('Venda forçada: casa', Math.round(st.housing.value * (1 - VENDA_FORCADA_DESCONTO_IMOVEL)));
    st.housing = { kind: 'aluguel', tier: 'economica' };
  }
  if (st.cash < -limite) over = 'falencia';

  // 5. Fim por saúde
  if (!over && st.health <= 0) over = 'morte';

  // 6. Esgotamento
  if (!over) {
    if (st.happiness < FELICIDADE_MINIMA_ANO) {
      st.burnoutStreak += 1;
      if (st.burnoutStreak >= 2) over = 'esgotamento';
      else {
        st.burnoutPenalty = true;
        addLog('Esgotamento: afastado do trabalho, salário −30% no próximo ano.');
      }
    } else {
      st.burnoutStreak = 0;
      st.burnoutPenalty = false;
    }
  }

  if (!over) {
    // 7. Carreira e estudo
    if (st.career.pendingVestibular) {
      const nome = courseName(st.career.pendingVestibular.courseId);
      const r = resolveVestibular(st, rng);
      st = r.state;
      addLog(r.passed ? `Passou no vestibular de ${nome}.` : `Não passou no vestibular de ${nome}.`);
    }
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
  }

  // 10. Relatório
  const money = [...s.currentYear, ...closing];
  st.lastReport = {
    age: s.age, money, happiness, health: health.lines, events: st.log.slice(logStart).map((l) => l.text),
  };
  st.currentYear = money;
  st.peakNetWorth = Math.max(st.peakNetWorth, netWorth(st));
  st.rngState = rng.state();

  // 11. Próximo ano ou fim
  if (over) {
    st.gameOver = { reason: over, age: s.age };
    addLog(`Fim: ${MOTIVO[over]} aos ${s.age} anos.`);
    return st;
  }
  st.age = s.age + 1;
  st.year = s.year + 1;
  return openYear(st);
}
