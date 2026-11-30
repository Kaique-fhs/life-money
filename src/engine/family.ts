import { MESES_RENDA_CLT } from '../config/economy';
import { CONJUGE_CUSTO_MENSAL, FILHO_CUSTO_MENSAL, FILHO_FAIXAS, NAMORO_CUSTO_MENSAL, PENSAO_FRACAO, SEPARACAO_CONTRIBUICAO } from '../config/family';
import type { Cents } from './money';
import { childrenAtHome, price } from './state';
import type { Child, GameState, LedgerLine } from './types';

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
