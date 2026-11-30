import {
  ATIVOS, CDB_PERCENTUAL_CDI, CORRETAGEM_IMOVEL, CRIPTO, FII_PRECO, IMOVEL_ALUGUEL, IMOVEL_CRISE, IMOVEL_EUFORIA,
  IMOVEL_VALORIZACAO, IPCA_MAIS_JURO, IPCA_MAIS_MARCACAO, IR_ALUGUEL, MERCADO_ACOES, OURO,
} from '../config/investments';
import { CASA_PRECO, NOME_IMOVEL } from '../config/lifestyle';
import { pay, type Result } from './bank';
import type { Cents } from './money';
import { rngFrom, type Rng } from './rng';
import { saleBreakdown } from './sale';
import { investedWealth, price } from './state';
import { ASSET_IDS, type AssetId, type EconomyYear, type GameState, type LedgerLine, type ResultadoAtivo, type Tier4 } from './types';

export { investedWealth };

const fail = (error: string): Result => ({ ok: false, error });
const valido = (n: number): boolean => Number.isInteger(n) && n > 0;

export function buyAsset(s: GameState, id: AssetId, amount: Cents): Result {
  if (!valido(amount)) return fail('Valor inválido.');
  const atual = s.investments[id];
  const holding = {
    value: (atual?.value ?? 0) + amount,
    cost: (atual?.cost ?? 0) + amount,
    pledged: atual?.pledged ?? false,
  };
  return pay(s, `Investimento: ${ATIVOS[id].nome}`, amount, 'conta', { investments: { ...s.investments, [id]: holding } });
}

export function sellAsset(s: GameState, id: AssetId, amount: Cents): Result {
  const h = s.investments[id];
  if (!h) return fail('Você não tem esse investimento.');
  // Com a conta negativa, a garantia pode ser vendida: o dinheiro entra e abate o saldo.
  if (h.pledged && s.cash >= 0) return fail('Investimento em garantia: libere antes de vender.');
  if (!valido(amount) || amount > h.value) return fail('Valor inválido.');
  const { costPart, ir } = saleBreakdown(h.value, h.cost, amount, 0);
  const nome = ATIVOS[id].nome;
  const investments = { ...s.investments };
  if (amount === h.value) delete investments[id];
  else investments[id] = { ...h, value: h.value - amount, cost: h.cost - costPart };
  const lines = [{ label: `Venda: ${nome}`, amount }];
  if (ir > 0) lines.push({ label: `IR sobre lucro: ${nome}`, amount: -ir });
  return {
    ok: true,
    state: { ...s, investments, cash: s.cash + amount - ir, currentYear: [...s.currentYear, ...lines] },
  };
}

export function pledgeAsset(s: GameState, id: AssetId): Result {
  const h = s.investments[id];
  if (!h) return fail('Você não tem esse investimento.');
  if (h.pledged) return fail('Já está em garantia.');
  return { ok: true, state: { ...s, investments: { ...s.investments, [id]: { ...h, pledged: true } } } };
}

export function releaseAsset(s: GameState, id: AssetId): Result {
  const h = s.investments[id];
  if (!h) return fail('Você não tem esse investimento.');
  if (!h.pledged) return fail('Não está em garantia.');
  if (s.cash < 0) return fail('Só dá para liberar a garantia com a conta positiva.');
  return { ok: true, state: { ...s, investments: { ...s.investments, [id]: { ...h, pledged: false } } } };
}

const arredonda4 = (x: number): number => Math.round(x * 10000) / 10000;

// Sorteios por ativo: ação sorteia mercado e depois volatilidade; cripto sorteia dez vezes, zera e faixa.
export function assetReturn(id: AssetId, e: EconomyYear, rng: Rng): number {
  const a = ATIVOS[id];
  if (id === 'tesouro_selic') return e.selic;
  if (id === 'cdb') return e.selic * CDB_PERCENTUAL_CDI;
  if (id === 'tesouro_ipca') return e.ipca + IPCA_MAIS_JURO + rng.uniform(IPCA_MAIS_MARCACAO[0], IPCA_MAIS_MARCACAO[1]);
  if (a.classe === 'acao') {
    const [min, max] = MERCADO_ACOES[e.phase];
    const mercado = rng.uniform(min, max);
    const vol = a.vol ?? 0;
    return mercado + (a.tendencia ?? 0) + rng.uniform(-vol, vol);
  }
  if (a.classe === 'fii') return rng.uniform(FII_PRECO[e.phase][0], FII_PRECO[e.phase][1]);
  if (a.classe === 'cripto') {
    if (rng.chance(CRIPTO.chanceDez)) return CRIPTO.retornoDez;
    if (rng.chance(CRIPTO.chanceZera)) return CRIPTO.retornoZera;
    return rng.uniform(CRIPTO.faixa[e.phase][0], CRIPTO.faixa[e.phase][1]);
  }
  return e.ipca + rng.uniform(OURO.faixa[0], OURO.faixa[1]) + (e.phase === 'crise' ? OURO.bonusCrise : 0);
}

export function propertyReturn(tier: Tier4, e: EconomyYear): number {
  return e.ipca + IMOVEL_VALORIZACAO[tier] + (e.phase === 'crise' ? IMOVEL_CRISE[tier] : e.phase === 'euforia' ? IMOVEL_EUFORIA : 0);
}

// Fechamento do mercado com a economia do ano que acaba; só o fluxo de rng da economia, nunca o principal.
export function marketClose(
  s: GameState, rng: Rng = rngFrom(s.economy.rngState),
): { state: GameState; lines: LedgerLine[]; notes: string[]; resultados: ResultadoAtivo[] } {
  const e = s.economy.current;
  const lines: LedgerLine[] = [];
  let dividendos = 0;
  let rendimentos = 0;
  const investments = { ...s.investments };
  const index = { ...s.market.index };
  const lastReturn = { ...s.market.lastReturn };
  const notes: string[] = [];
  const resultados: ResultadoAtivo[] = [];
  // Sorteia todos os ativos todo ano, na ordem do catálogo, com ou sem posição.
  for (const id of ASSET_IDS) {
    const r = assetReturn(id, e, rng);
    const h = investments[id];
    if (h) {
      const a = ATIVOS[id];
      if (a.dividendos) dividendos += Math.round(h.value * a.dividendos);
      if (a.aluguel) rendimentos += Math.round(h.value * a.aluguel);
      const value = Math.max(0, Math.round(h.value * (1 + r)));
      resultados.push({ id, nome: a.nome, antes: h.value, depois: value, retorno: r });
      if (value > 0) investments[id] = { ...h, value };
      else {
        delete investments[id];
        notes.push(`Seu investimento em ${a.nome} virou pó.`);
      }
    }
    const hist = index[id] ?? [100];
    index[id] = [...hist, arredonda4(hist[hist.length - 1] * (1 + r))];
    lastReturn[id] = r;
  }
  if (dividendos > 0) lines.push({ label: 'Dividendos de ações', amount: dividendos });
  if (rendimentos > 0) lines.push({ label: 'Rendimentos de FIIs', amount: rendimentos });

  let alugueis = 0;
  const rentals = s.rentals.map((r) => {
    const bruto = Math.round(r.value * IMOVEL_ALUGUEL[r.tier]);
    alugueis += bruto - Math.round(bruto * IR_ALUGUEL);
    return { ...r, value: Math.round(r.value * (1 + propertyReturn(r.tier, e))) };
  });
  if (alugueis > 0) lines.push({ label: 'Aluguéis recebidos (líquido de IR)', amount: alugueis });

  const housing = s.housing.kind === 'propria'
    ? { ...s.housing, value: Math.round(s.housing.value * (1 + propertyReturn(s.housing.tier, e))) }
    : s.housing;
  return {
    state: {
      ...s,
      investments,
      rentals,
      housing,
      market: { index, lastReturn },
      cash: s.cash + lines.reduce((sum, l) => sum + l.amount, 0),
      economy: { ...s.economy, rngState: rng.state() },
    },
    lines,
    notes,
    resultados,
  };
}

export function buyRental(s: GameState, tier: Tier4): Result {
  const cost = price(CASA_PRECO[tier], s);
  const id = `r${s.bank.nextDebtId}`;
  return pay(s, `Compra: imóvel para alugar ${NOME_IMOVEL[tier]}`, cost, 'conta', {
    rentals: [...s.rentals, { id, tier, value: cost, cost }],
    bank: { ...s.bank, nextDebtId: s.bank.nextDebtId + 1 },
  });
}

export function sellRental(s: GameState, id: string): Result {
  const r = s.rentals.find((x) => x.id === id);
  if (!r) return fail('Imóvel não encontrado.');
  const { fee, ir } = saleBreakdown(r.value, r.cost, r.value, CORRETAGEM_IMOVEL);
  const lines: LedgerLine[] = [{ label: `Venda: imóvel ${NOME_IMOVEL[r.tier]}`, amount: r.value }, { label: 'Corretagem', amount: -fee }];
  if (ir > 0) lines.push({ label: 'IR sobre lucro: imóvel', amount: -ir });
  return {
    ok: true,
    state: {
      ...s,
      rentals: s.rentals.filter((x) => x.id !== id),
      cash: s.cash + lines.reduce((sum, l) => sum + l.amount, 0),
      currentYear: [...s.currentYear, ...lines],
    },
  };
}
