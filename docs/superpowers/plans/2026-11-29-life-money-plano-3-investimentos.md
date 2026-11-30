# Life Money — Plano 3: Economia e investimentos — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** IPCA, Selic e ciclos (normal, crise, euforia) variáveis; carteira com renda fixa, bolsa, FIIs, imóveis para alugar, cripto e ouro, com IR na venda; garantias que aumentam o cheque especial; venda forçada na ordem completa da spec; independência financeira com botão Aposentar; INSS aos 65; aba Investir; gráfico do patrimônio na tela final.

**Architecture:** Economia e mercado usam um **segundo fluxo de rng** (`economy.rngState`), para não mexer na ordem dos sorteios que já existem. `src/engine/economy.ts` sorteia o ano econômico; `src/engine/invest.ts` cuida de carteira, compra, venda, rendimentos e garantias; `src/engine/retirement.ts` cuida de independência e INSS. `year.ts` só orquestra.

**Tech Stack:** o mesmo dos planos 1 e 2. Gráficos em SVG próprio (sem dependência nova).

**Spec:** `docs/superpowers/specs/2026-11-29-life-money-design.md` — leia 6.8 (garantias e ordem de venda forçada), 6.9, 6.12 e 6.13 antes de cada task.

### Fora deste plano

- Oportunidades (Hackathon, item de colecionador) e "crise aumenta demissão": Plano 5 (imprevistos). Aqui a fase da economia já fica no estado, para o Plano 5 ler.
- Prazo de resgate dos ativos: a venda é na hora para todos (o ano não tem meses, spec 6.4); só o imóvel paga corretagem.

## Global Constraints

- Testes descritos em prosa ou com comentário no plano são escritos pelo implementador com asserções reais sobre os valores citados.

- Interface inteira em português do Brasil. Valores em R$ formatados em pt-BR: `R$ 1.234,56`, com espaço normal (não NBSP), e negativos como `-R$ 1.234,56`.
- Dinheiro é **sempre inteiro em centavos** (`Cents`) no motor e nos testes. A conversão para texto só acontece em `formatBRL`; percentuais só em `formatPct`.
- O motor (`src/engine`, `src/config`) não importa React nem acessa `window`, `localStorage` ou `Math.random`. Toda aleatoriedade passa por `Rng`. **Os sorteios da economia e do mercado usam só `rngFrom(s.economy.rngState)`**; a ordem do rng principal (`s.rngState`) não muda.
- Todo número de balanceamento vive em `src/config/*.ts` como constante exportada, comentada como *valor inicial*.
- Nenhum texto de interface com número fixo que vem da configuração (use as constantes e `formatPct`/`formatBRL`).
- Nomes de empresas, fundos e moedas são fictícios e próprios (os da Task 2). Nada copiado do app das fotos nem do BitLife.
- Mobile-first: 360px até desktop; alvos de toque ≥ 44px; contraste AA (classes que já existem em `styles.css`).
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Helper de testes: `comRenda(cash, rendaAnual = brl(60000))` de `src/engine/testFixtures.ts`.

## Review Focus

1. **Save do Plano 2 (version 2)**: continua o jogo, migrado para version 3, sem perder dados. Teste na Task 1.
2. **Vender ativo em garantia ou mais do que tem**: recusa com mensagem clara, sem mexer em nada. Teste na Task 2 e na Task 4.
3. **Venda forçada parcial**: o banco vende só o necessário de cada ativo, na ordem da spec, descontando o IR, e nada vai abaixo de zero. Teste na Task 4.
4. **Determinismo**: o mesmo estado dá o mesmo fim de ano (os dois fluxos de rng ficam no estado) e o fluxo principal consome os mesmos sorteios de antes. Teste na Task 3.
5. **Aposentado sem dinheiro**: as despesas continuam saindo; a prévia avisa e o jogador pode vender ativos; ninguém fica sem botão. Teste na Task 5 (RETIRE só com independência; TAKE_JOB recusado depois) e verificação na Task 7.

---

## Estrutura de arquivos

- Create `src/config/economy.ts` (reescrito), `src/config/investments.ts`, `src/config/retirement.ts`.
- Create `src/engine/economy.ts`, `src/engine/invest.ts`, `src/engine/retirement.ts` (+ testes).
- Modify `src/engine/types.ts`, `state.ts`, `year.ts`, `bank.ts`, `loans.ts`, `careers.ts`, `actions.ts`, `src/storage/save.ts`.
- Create `src/ui/components/Grafico.tsx`, `src/ui/screens/Investir.tsx`, `src/ui/screens/investir/*.tsx` (+ testes).
- Modify `src/ui/components/TabBar.tsx`, `App.tsx`, `Painel.tsx`, `Resumo.tsx`, `FimDeJogo.tsx`, `src/ui/screens/vida/Moradia.tsx`, `src/ui/screens/banco/{Emprestimo,Financiamento,Comparacao}.tsx`.

---

### Task 1: Economia variável e versão 3 do save

**Files:**
- Modify: `src/config/economy.ts` (sai `IPCA_FIXO`), `src/config/bank.ts` (sai `SELIC_FIXA`), `src/engine/types.ts`, `src/engine/state.ts`, `src/engine/year.ts`, `src/engine/loans.ts`, `src/storage/save.ts`, `src/ui/screens/banco/{Emprestimo,Financiamento,Comparacao}.tsx`
- Create: `src/engine/economy.ts`, `src/engine/economy.test.ts`
- Test: `src/storage/save.test.ts`, `src/engine/year.test.ts`, `src/engine/loans.test.ts`

**Interfaces:**
- `config/economy.ts` (valores iniciais): `IPCA_INICIAL = 0.045`; `SELIC_INICIAL = 0.12`; `IPCA_NORMAL = [0.03, 0.06]`; `IPCA_CHOQUE = { chance: 0.1, faixa: [0.08, 0.12] }`; `JURO_REAL = [0.04, 0.07]`; `FASE_CHANCE = { crise: 0.08, euforia: 0.08 }`; `CHEQUE_JUROS_MIN_MAX = [0.04, 0.12]` (ao mês); mantém `SALARIO_MINIMO`, `VENDA_FORCADA_DESCONTO_IMOVEL`, `MESES_RENDA_CLT`.
- `types.ts` — **esta task cria todos os tipos e defaults novos do plano** (as Tasks 2–5 só os usam):
  - `export type Phase = 'normal' | 'crise' | 'euforia';` `export interface EconomyYear { year: number; ipca: number; selic: number; phase: Phase }` `export interface EconomyState { rngState: number; current: EconomyYear; history: EconomyYear[] }`;
  - `export const ASSET_IDS = ['tesouro_selic', 'tesouro_ipca', 'cdb', 'vitalis', 'nuvra', 'aurora', 'voltara', 'ipe', 'terrafertil', 'fii_logos', 'fii_praca', 'fii_torre', 'bitnova', 'lumacoin', 'ouro'] as const; export type AssetId = typeof ASSET_IDS[number];` (a ordem desta lista é a "ordem do catálogo" usada em todo o plano);
  - `export interface Holding { value: Cents; cost: Cents; pledged: boolean }`; `export interface Rental { id: string; tier: Tier4; value: Cents; cost: Cents }`;
  - `Housing` `propria` ganha `cost: Cents` (valor pago; `buyHouse` e `financeHouse` gravam `cost = value`);
  - `GameState.version: 3` e novos campos `economy: EconomyState`, `investments: Partial<Record<AssetId, Holding>>`, `rentals: Rental[]`, `market: { index: Partial<Record<AssetId, number[]>>; lastReturn: Partial<Record<AssetId, number>> }`, `retired: boolean`, `inss: { years: number; sumRealGross: Cents }`, `netWorthHistory: { age: number; value: Cents }[]`.
  - Defaults (em `newGame` e na migração, pelos helpers `defaultBank()`, `defaultEconomy(rngState)` e `defaultMarket()` em `state.ts`): `investments: {}`, `rentals: []`, `market: { index: { <cada AssetId>: [100] }, lastReturn: {} }`, `retired: false`, `inss: { years: 0, sumRealGross: 0 }`, `netWorthHistory: []`.
- `state.ts` `newGame`: `economy = { rngState: (rngFrom(seed).state() ^ 0x9e3779b9) >>> 0, current: { year: 1, ipca: IPCA_INICIAL, selic: SELIC_INICIAL, phase: 'normal' }, history: [] }`.
- `engine/economy.ts`:
  - `drawEconomy(prev: EconomyYear, rng: Rng): EconomyYear` — nesta ordem: fase (`u = rng.float()`: `u < crise` → crise; `u < crise + euforia` → euforia; senão normal); IPCA (`rng.chance(choque.chance)` → `uniform(choque.faixa)`, senão `uniform(IPCA_NORMAL)`); Selic = `prev.ipca + uniform(JURO_REAL)` (acompanha o IPCA com um ano de atraso). Arredonde ipca e selic a 4 casas (`Math.round(x * 10000) / 10000`). `year = prev.year + 1`.
  - `advanceEconomy(s): { state: GameState; note: string }` — usa `rngFrom(s.economy.rngState)`, guarda `current` em `history`, troca `current`, grava o novo `rngState` e ajusta `bank.overdraftRate += (novaSelic − selicAnterior) / 12`, limitado a `CHEQUE_JUROS_MIN_MAX` e arredondado a 3 casas. `note` = `Economia do próximo ano: IPCA ${formatPct(ipca)}, Selic ${formatPct(selic)}` + `, crise.` / `, euforia.` / `.`.
- `year.ts`: `openYear` usa `st.priceIndex * (1 + st.economy.current.ipca)` no lugar de `IPCA_FIXO`. `endYear` chama `advanceEconomy` **depois de `bankEvents`**, só se o jogo não acabou, com a nota no diário.
- `loans.ts`: `loanRate(s: GameState)` = `s.economy.current.selic + EMPRESTIMO.spread`; `mortgageRate(s)` idem com `FINANCIAMENTO.spread`. A taxa fica fixa na dívida ao contratar (como hoje). Atualize os chamadores da UI para passar `state`.
- `save.ts`: `migrate` aceita v3 válido como está (exige `isObj(economy)` e `isObj(market)`) e encadeia v1 → v2 → v3. v2 → v3 acrescenta `economy = defaultEconomy((data.rngState ^ 0x9e3779b9) >>> 0)`, `market = defaultMarket()`, os outros defaults acima e `cost = value` na casa própria. Use os helpers de `state.ts` (sem literal duplicado).
- `loans.ts`: os chamadores internos (`maxLoan`, `takeLoan`, `financeHouse`) passam `s` para `loanRate`/`mortgageRate`.
- Testes antigos que esta task precisa ajustar (com comentário do motivo): `year.test.ts` (priceIndex 1,045 depois de `endYear` passa a ser `1 + ipca` sorteado), `state.test.ts` (version 3 e campos novos), `lifestyle.test.ts`, `loans.test.ts`, `bank.test.ts`, `year.test.ts` (literais de `housing` próprio ganham `cost`).

- [ ] **Step 1: Testes que falham**

```ts
// economy.test.ts
it('sorteia fase, IPCA e Selic com a Selic atrasada um ano', () => {
  const prev = { year: 1, ipca: 0.045, selic: 0.12, phase: 'normal' as const };
  const e = drawEconomy(prev, fixedRng([0.5, 0.5, 0.5, 0.5]));
  expect(e).toEqual({ year: 2, phase: 'normal', ipca: 0.045, selic: 0.1 });
  expect(drawEconomy(prev, fixedRng([0.01, 0.05, 0.5, 0])).phase).toBe('crise');
  expect(drawEconomy(prev, fixedRng([0.1, 0.05, 0.5, 0])).ipca).toBe(0.1);
});
it('advanceEconomy usa só o fluxo da economia e move os juros do cheque com a Selic', () => {
  const s = comRenda(0);
  const r = advanceEconomy(s);
  expect(r.state.rngState).toBe(s.rngState);
  expect(r.state.economy.rngState).not.toBe(s.economy.rngState);
  expect(r.state.economy.history).toEqual([s.economy.current]);
  const delta = (r.state.economy.current.selic - 0.12) / 12;
  expect(r.state.bank.overdraftRate).toBeCloseTo(Math.min(0.12, Math.max(0.04, 0.08 + delta)), 3);
});
// year.test.ts
it('o IPCA do ano corrige o índice de preços na abertura', () => {
  const s = startGame('A', 'x', 1);
  const next = endYear(s);
  expect(next.priceIndex).toBeCloseTo(1 + next.economy.current.ipca);
});
it('o fluxo principal de rng consome o mesmo que antes no fim do ano', () => {
  // RNG_ESPERADO = endYear(startGame('A', 'x', 1)).rngState capturado no HEAD anterior a esta task
  // (rode uma vez antes de mudar o código e cole o número aqui).
  expect(endYear(startGame('A', 'x', 1)).rngState).toBe(RNG_ESPERADO);
});
// save.test.ts
it('migra save da versão 2 para a 3', () => {
  const v3 = startGame('Ana', '👩', 7);
  const { economy: _e, investments: _i, rentals: _r, market: _m, retired: _t, inss: _n, netWorthHistory: _h, ...resto } = v3;
  const m = migrate(JSON.parse(JSON.stringify({ ...resto, version: 2 })));
  expect(m?.version).toBe(3);
  expect(m?.economy.current.selic).toBe(0.12);
  expect(m?.investments).toEqual({});
  expect(m?.market.index.cdb).toEqual([100]);
  expect(m?.cash).toBe(v3.cash);
  expect(m?.rngState).toBe(v3.rngState);
});
it('migra save da versão 1 até a 3', () => {
  // o teste de v1 existente passa a esperar version 3 e economy presente
});
it('migrate aceita v3 válido sem mudar nada', () => {
  const s = startGame('Ana', '👩', 7);
  expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
});
// loans.test.ts
it('taxa do empréstimo acompanha a Selic do ano', () => {
  const s = comRenda(0);
  expect(loanRate({ ...s, economy: { ...s.economy, current: { ...s.economy.current, selic: 0.15 } } })).toBeCloseTo(0.25);
});
```

- [ ] **Step 2:** `npx vitest run src/engine src/storage` → FAIL.
- [ ] **Step 3:** Implemente. Ajuste testes antigos que dependiam de `IPCA_FIXO` (valores do ano 2 em diante) com comentário do motivo.
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(economia): IPCA, Selic e fases variáveis com fluxo de rng próprio; save v3`.

---

### Task 2: Catálogo de ativos, compra e venda com IR

**Files:**
- Create: `src/config/investments.ts`, `src/engine/invest.ts`, `src/engine/invest.test.ts`
- Create: `src/engine/sale.ts`
- Modify: `src/engine/state.ts` (`netWorth`), `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- `config/investments.ts` (valores iniciais):
  - `export type AssetClass = 'renda_fixa' | 'acao' | 'fii' | 'cripto' | 'ouro';`
  - `ATIVOS: Record<AssetId, { nome: string; classe: AssetClass; setor?: string; dividendos?: number; tendencia?: number; vol?: number; aluguel?: number }>`:
    - renda fixa: `tesouro_selic` "Tesouro Selic", `tesouro_ipca` "Tesouro IPCA+", `cdb` "CDB Banco Aurora (FGC)";
    - ações: `vitalis` "Vitalis Saúde" (saúde, dividendos 0.02, tendência 0.02, vol 0.10), `nuvra` "Nuvra Tecnologia" (tecnologia, 0, 0.05, 0.20), `aurora` "Banco Aurora" (banco, 0.06, 0, 0.10), `voltara` "Voltara Energia" (energia, 0.07, 0, 0.08), `ipe` "Lojas Ipê" (varejo, 0.03, −0.01, 0.12), `terrafertil` "Terrafértil Agro" (agro, 0.04, 0.02, 0.10);
    - FIIs: `fii_logos` "Logos Logística" (aluguel 0.09), `fii_praca` "Praça Shoppings" (0.095), `fii_torre` "Torre Lajes" (0.085);
    - cripto: `bitnova` "BitNova", `lumacoin` "LumaCoin"; ouro: `ouro` "Ouro".
  - `IR_INVESTIMENTO = 0.15` (sobre o lucro na venda); `IR_ALUGUEL = 0.15`; `CORRETAGEM_IMOVEL = 0.06`; `CDB_PERCENTUAL_CDI = 1.05`; `IPCA_MAIS_JURO = 0.055`.
- `AssetId`, `Holding` e `ASSET_IDS` já existem em `types.ts` (Task 1); `config/investments.ts` importa de lá.
- Create `src/engine/sale.ts` (puro, sem imports de `bank`/`invest`/`lifestyle`): `saleBreakdown(value: Cents, cost: Cents, amount: Cents, feeRate: number): { fee: Cents; costPart: Cents; ir: Cents; net: Cents }` — `costPart = Math.round(cost × amount / value)`, `fee = Math.round(amount × feeRate)`, `ir = Math.round(Math.max(0, amount − fee − costPart) × IR_INVESTIMENTO)`, `net = amount − fee − ir`. **Toda** venda do plano (ativo, imóvel alugado, casa, venda forçada) usa este helper — sem repetir a conta.
- `invest.ts`:
  - `investedWealth(s): Cents` — soma dos `value` de `investments` + soma dos `value` de `rentals` (Task 3; até lá `rentals` é `[]`).
  - `buyAsset(s, id: AssetId, amount: Cents): Result` — `amount` inteiro > 0 senão `Valor inválido.`; paga via `pay(s, \`Investimento: ${nome}\`, amount, 'conta')`; soma em `value` e `cost`.
  - `sellAsset(s, id: AssetId, amount: Cents): Result` — sem posição → `Você não tem esse investimento.`; em garantia → `Investimento em garantia: libere antes de vender.`; `amount` inteiro > 0 e ≤ `value` senão `Valor inválido.`. Conta via `saleBreakdown(value, cost, amount, 0)`. Lança `Venda: ${nome}` `+amount` e, se IR > 0, `IR sobre lucro: ${nome}` `−IR`. Posição zerada some do mapa.
  - `netWorth` (state.ts) passa a somar `investedWealth`. Para não criar ciclo, a soma é feita em `state.ts` direto sobre `s.investments`/`s.rentals` e `invest.ts` reusa.
- `Action` novas: `{ type: 'BUY_ASSET'; id: AssetId; amount: Cents }`, `{ type: 'SELL_ASSET'; id: AssetId; amount: Cents }`.

- [ ] **Step 1: Testes que falham**

```ts
it('compra soma valor e custo', () => {
  const r = buyAsset(comRenda(brl(10000)), 'cdb', brl(4000));
  if (!r.ok) throw new Error();
  expect(r.state.investments.cdb).toEqual({ value: brl(4000), cost: brl(4000), pledged: false });
  expect(r.state.cash).toBe(brl(6000));
});
it('venda com lucro paga 15% de IR sobre o lucro proporcional', () => {
  const s = { ...comRenda(0), investments: { nuvra: { value: brl(2000), cost: brl(1000), pledged: false } } };
  const r = sellAsset(s, 'nuvra', brl(1000));
  if (!r.ok) throw new Error();
  expect(r.state.cash).toBe(brl(1000) - brl(75));
  expect(r.state.investments.nuvra).toEqual({ value: brl(1000), cost: brl(500), pledged: false });
});
it('venda com prejuízo não paga IR; vender tudo remove a posição', () => {
  const s = { ...comRenda(0), investments: { ouro: { value: brl(800), cost: brl(1000), pledged: false } } };
  const r = sellAsset(s, 'ouro', brl(800));
  expect(r.ok && r.state.cash).toBe(brl(800));
  expect(r.ok && r.state.investments.ouro).toBeUndefined();
});
it('venda inválida é recusada', () => {
  const s = { ...comRenda(0), investments: { cdb: { value: brl(100), cost: brl(100), pledged: true } } };
  expect(sellAsset(s, 'cdb', brl(10))).toEqual({ ok: false, error: 'Investimento em garantia: libere antes de vender.' });
  expect(sellAsset(comRenda(0), 'cdb', brl(10))).toEqual({ ok: false, error: 'Você não tem esse investimento.' });
  expect(sellAsset({ ...s, investments: { cdb: { value: brl(100), cost: brl(100), pledged: false } } }, 'cdb', brl(101))).toEqual({ ok: false, error: 'Valor inválido.' });
});
it('patrimônio inclui investimentos', () => {
  expect(netWorth({ ...comRenda(0), investments: { cdb: { value: brl(500), cost: brl(500), pledged: false } } })).toBe(brl(500));
});
it('saleBreakdown com corretagem', () => {
  expect(saleBreakdown(brl(500000), brl(450000), brl(500000), 0.06)).toEqual({ fee: brl(30000), costPart: brl(450000), ir: brl(3000), net: brl(467000) });
});
```

- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(investimentos): catálogo de ativos, compra e venda com IR sobre o lucro`.

---

### Task 3: Mercado do ano, rendimentos, imóveis para alugar e venda da casa

**Files:**
- Modify: `src/config/investments.ts`, `src/engine/invest.ts`, `src/engine/invest.test.ts`, `src/engine/year.ts`, `src/engine/year.test.ts` (o teste de venda forçada da casa passa a contar a valorização da casa no `marketClose`, que roda antes), `src/engine/actions.ts`, `src/engine/actions.test.ts`, `src/engine/lifestyle.ts`, `src/engine/lifestyle.test.ts`

**Interfaces:**
- `config/investments.ts` acrescenta (valores iniciais):
  - `MERCADO_ACOES: Record<Phase, [number, number]> = { normal: [-0.05, 0.2], crise: [-0.4, -0.2], euforia: [0.2, 0.4] }`;
  - `FII_PRECO: Record<Phase, [number, number]> = { normal: [-0.05, 0.06], crise: [-0.15, -0.05], euforia: [0.05, 0.12] }`;
  - `CRIPTO = { chanceDez: 0.03, retornoDez: 9, chanceZera: 0.03, retornoZera: -0.95, faixa: { normal: [-0.5, 1], crise: [-0.7, -0.3], euforia: [0.3, 1.5] } }`;
  - `OURO = { faixa: [-0.05, 0.08], bonusCrise: 0.1 }` (retorno = IPCA + sorteio, + bônus na crise);
  - `IPCA_MAIS_MARCACAO = [-0.03, 0.03]`;
  - `IMOVEL_ALUGUEL: Record<Tier4, number> = { economica: 0.07, padrao: 0.06, premium: 0.05, luxo: 0.03 }`;
  - `IMOVEL_VALORIZACAO: Record<Tier4, number> = { economica: -0.01, padrao: 0, premium: 0.015, luxo: 0 }` (somado ao IPCA);
  - `IMOVEL_CRISE: Record<Tier4, number> = { economica: -0.15, padrao: -0.05, premium: -0.05, luxo: -0.05 }`; `IMOVEL_EUFORIA = 0.05`.
- `Rental`, `rentals`, `market` e `Housing.cost` já existem (Task 1).
- `invest.ts`:
  - `assetReturn(id: AssetId, e: EconomyYear, rng: Rng): number` — por classe: `tesouro_selic` = selic; `cdb` = selic × `CDB_PERCENTUAL_CDI`; `tesouro_ipca` = ipca + `IPCA_MAIS_JURO` + `uniform(IPCA_MAIS_MARCACAO)`; ação = `uniform(MERCADO_ACOES[fase]) + tendencia + uniform(−vol, vol)`; FII = `uniform(FII_PRECO[fase])`; cripto = `chance(chanceDez)` → `retornoDez`, senão `chance(chanceZera)` → `retornoZera`, senão `uniform(faixa[fase])`; ouro = ipca + `uniform(OURO.faixa)` + (crise ? bônus : 0). **Ordem fixa de sorteio:** percorre `ASSET_IDS` na ordem do catálogo e sorteia **todos os ativos todo ano**, com ou sem posição (determinismo).
  - `propertyReturn(tier: Tier4, e: EconomyYear): number` — `ipca + IMOVEL_VALORIZACAO[tier] + (crise ? IMOVEL_CRISE[tier] : euforia ? IMOVEL_EUFORIA : 0)` (sem rng).
  - `marketClose(s, rng: Rng = rngFrom(s.economy.rngState)): { state: GameState; lines: LedgerLine[]; notes: string[] }` — usa o `rng` (padrão: o fluxo da economia) com a economia **do ano que está acabando** (`s.economy.current`). Para cada ativo: dividendos (ação: `Math.round(value × dividendos)`) e aluguel de FII (`Math.round(value × aluguel)`) entram na conta antes de valorizar (isentos), somados numa linha por classe: `Dividendos de ações` e `Rendimentos de FIIs`; depois `value = Math.max(0, Math.round(value × (1 + retorno)))`; índice do ativo ganha `último × (1 + retorno)` (4 casas) e `lastReturn` é gravado. Imóveis alugados: aluguel bruto `Math.round(value × IMOVEL_ALUGUEL[tier])`, IR `Math.round(bruto × IR_ALUGUEL)`, linha `Aluguéis recebidos (líquido de IR)`; valorizam com `propertyReturn`. A **casa onde mora** também valoriza com `propertyReturn` (sem aluguel). Grava `rng.state()` em `economy.rngState`.
  - `buyRental(s, tier: Tier4): Result` — preço `price(CASA_PRECO[tier], s)` via `pay(..., 'conta')`, linha `Compra: imóvel para alugar <tier>`; `id = \`r${bank.nextDebtId}\`` e `nextDebtId + 1` (contador único do jogo).
  - `sellRental(s, id: string): Result` — inexistente → `Imóvel não encontrado.`; usa `saleBreakdown(value, cost, value, CORRETAGEM_IMOVEL)`; linhas `Venda: imóvel <tier>`, `Corretagem`, `IR sobre lucro: imóvel`.
  - `sellHouse(s): Result` em `lifestyle.ts` — sem casa própria → `Você não tem casa própria.`; igual a `sellRental` (corretagem e IR sobre o lucro contra o valor de compra guardado; acrescente `cost` em `Housing` `propria`, com migração `cost = value`); se houver dívida `imobiliario`, quita da venda (linha `Quitação do financiamento`); moradia vira `{ kind: 'pais' }`.
- `year.ts` `endYear`: novo passo **antes do `bankClose`**: `marketClose` (linhas no extrato, notas no diário). Não consome o rng principal.
- `Action` novas: `{ type: 'BUY_RENTAL'; tier: Tier4 }`, `{ type: 'SELL_RENTAL'; id: string }`, `{ type: 'SELL_HOUSE' }`.

- [ ] **Step 1: Testes que falham**
  - `assetReturn`: com `fixedRng([0.5])` e economia normal (ipca 0,045, selic 0,12): `tesouro_selic` 0,12; `cdb` 0,126; `tesouro_ipca` 0,1; `vitalis` (0,075 + 0,02 + 0) 0,095; `bitnova` com `fixedRng([0.01])` → 9; com `fixedRng([0.5, 0.01])` → −0,95.
  - `marketClose` com `fixedRng([0.5])` e economia normal (ipca 0,045): ação de R$ 10.000 em `aurora` paga `Dividendos de ações` de R$ 600 e passa a valer R$ 10.750 (retorno 0,075); FII de R$ 10.000 em `fii_logos` paga R$ 900 e passa a valer R$ 10.050 (retorno 0,005); `market.index.aurora` vira `[100, 107.5]`; `lastReturn.aurora` 0,075; `s.rngState` não muda.
  - `propertyReturn('economica', crise com ipca 0,045)` = −0,125; casa onde mora de R$ 450.000 padrão, economia normal ipca 0,045 → R$ 470.250 depois do `marketClose`.
  - `buyRental` cobra o preço e cria `r<n>`; `sellRental` usa a corretagem e o IR; ids inexistentes recusados.
  - ações `BUY_RENTAL`, `SELL_RENTAL`, `SELL_HOUSE` ligadas (`actions.test.ts`).
  - `marketClose` com imóvel econômico de R$ 200.000 alugado: linha de R$ 14.000 − 15% = R$ 11.900.
  - `marketClose` é determinístico: duas chamadas com o mesmo `s` dão o mesmo estado.
  - `sellHouse` de casa comprada por R$ 450.000 valendo R$ 500.000: recebe 500.000 − 30.000 de corretagem − IR de 15% sobre 20.000 (= 3.000) → +R$ 467.000; moradia `pais`.
  - `endYear` com investimento: o extrato tem a linha `Dividendos de ações` e o rng principal fica igual ao de um estado sem investimentos.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** verde (`vitest`, `tsc -b`, `lint`).
- [ ] **Step 5:** Commit `feat(investimentos): mercado anual, rendimentos, imóveis para alugar e venda da casa`.

---

### Task 4: Garantias e venda forçada na ordem da spec

**Files:**
- Modify: `src/config/bank.ts`, `src/engine/bank.ts`, `src/engine/bank.test.ts`, `src/engine/invest.ts`, `src/engine/actions.ts`, `src/engine/actions.test.ts`, `src/engine/year.test.ts`

**Interfaces:**
- `config/bank.ts`: `GARANTIA_FRACAO = 0.7`; `ORDEM_VENDA_FORCADA: AssetClass[] = ['renda_fixa', 'ouro', 'fii', 'acao', 'cripto']` (depois vêm imóveis alugados, carro e casa).
- `bank.ts`:
  - `pledgedValue(s): Cents` — soma dos `value` com `pledged: true`.
  - `creditLimit(s)` passa a ser `Math.round(overdraftFraction × incomeOfYear(s) / 12) + Math.round(GARANTIA_FRACAO × pledgedValue(s))`.
  - `forcedSale(s, limit)` nova ordem: (1) ativos em garantia (entre eles, pela `ORDEM_VENDA_FORCADA` e depois pela ordem do catálogo), (2) demais ativos por `ORDEM_VENDA_FORCADA` e, dentro da classe, na ordem do catálogo, (3) imóveis alugados (inteiros, com `VENDA_FORCADA_DESCONTO_IMOVEL` no lugar da corretagem e IR sobre o lucro), (4) carro, (5) casa (como hoje). Ativos financeiros vendem **só o necessário**: para faltar `need`, parte de `bruto = Math.min(value, Math.ceil(need / (1 − IR × fraçãoDeLucro)))`, onde `fraçãoDeLucro = max(0, 1 − cost/value)`, e **soma 1 centavo enquanto `saleBreakdown(...).net < need` e `bruto < value`** (os arredondamentos separados podem deixar 1 centavo de falta); linha `Venda forçada: <nome>` e, se houver, `IR sobre lucro: <nome>`. O limite usado é sempre o `limit` passado (garantias vendidas não reduzem o limite no mesmo fechamento — decisão do plano, para a regra caber numa frase).
  - `closingProjection` não muda de forma; ganha a nova ordem de graça.
- `invest.ts`: `pledgeAsset(s, id): Result` (sem posição → `Você não tem esse investimento.`; já em garantia → `Já está em garantia.`) e `releaseAsset(s, id): Result` (não está em garantia → `Não está em garantia.`; `cash < 0` → `Só dá para liberar a garantia com a conta positiva.`).
- `Action` novas: `{ type: 'PLEDGE_ASSET'; id: AssetId }`, `{ type: 'RELEASE_ASSET'; id: AssetId }`.

- [ ] **Step 1: Testes que falham**
  - `garantia aumenta o limite em 70% do valor`: `comRenda(0)` + cdb de R$ 10.000 em garantia → `creditLimit` = R$ 2.500 + R$ 7.000.
  - `liberar com conta negativa é recusado`; `vender ativo em garantia é recusado` (já coberto na Task 2, reconfirme via ação).
  - `venda forçada vende primeiro a garantia, depois renda fixa, só o necessário`: conta −R$ 5.000, limite 0, `nuvra` R$ 3.000 **em garantia** (sem lucro) e `cdb` R$ 10.000 **fora da garantia** (sem lucro) → vende R$ 3.000 de nuvra e R$ 2.000 de cdb; sobra cdb R$ 8.000; carro intacto; `bankrupt` false.
  - `venda forçada não deixa faltar 1 centavo`: para vários pares (value, cost, need) com lucro — ex.: (R$ 3,33, R$ 1,00, R$ 1,01) — o saldo depois da venda é ≥ −limit.
  - `endYear com garantia`: o limite usado no fechamento inclui 70% da garantia (conta −R$ 5.000 com garantia de R$ 10.000 e renda de R$ 60.000 não vende nada antes dos juros passarem do limite).
  - `venda forçada parcial com lucro desconta o IR`: conta −R$ 1.000, `ouro` value R$ 2.000 cost R$ 1.000 → vende `Math.ceil(100000 / (1 − 0,15 × 0,5))` = 108.109 centavos; conta fica ≥ 0 e < R$ 1.
  - `imóvel alugado entra antes do carro`.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** verde.
- [ ] **Step 5:** Commit `feat(banco): garantias e venda forçada na ordem completa da spec`.

---

### Task 5: Independência financeira, aposentadoria e INSS aos 65

**Files:**
- Create: `src/config/retirement.ts`, `src/engine/retirement.ts`, `src/engine/retirement.test.ts`
- Modify: `src/engine/careers.ts`, `src/engine/careers.test.ts` (o `toEqual` de `annualNetIncome` ganha `contributionBase`), `src/engine/year.ts`, `src/engine/actions.ts`, `src/engine/actions.test.ts`, `src/engine/year.test.ts`

**Interfaces:**
- `config/retirement.ts`: `META_INDEPENDENCIA = 25`; `RETIRADA_SEGURA = 0.04`; `IDADE_INSS = 65`; `ANOS_INSS_CHEIO = 40`.
- `retired`, `inss` e `netWorthHistory` já existem (Task 1).
- `careers.ts`: `annualNetIncome` passa a devolver também `contributionBase: Cents` (base mensal do INSS): CLT e meio período = `Math.min(bruto, price(INSS_FAIXAS.at(-1).ate, s))`; PJ = `price(SALARIO_MINIMO, s)`; sem renda = 0. Nenhum sorteio novo.
- `retirement.ts`:
  - `annualExpenses(s): Cents` = `−Σ annualCostLines(s, incomeOfYear(s))` + `annualDebtPayments(s)`.
  - `fiTarget(s): Cents` = `META_INDEPENDENCIA × annualExpenses(s)`.
  - `reachedFi(s): boolean` = `annualExpenses(s) > 0 && investedWealth(s) >= fiTarget(s)`.
  - `safeWithdrawal(s): Cents` = `Math.round(investedWealth(s) × RETIRADA_SEGURA)`.
  - `recordContribution(s, base: Cents): GameState` — se `base > 0`: `years + 1`, `sumRealGross += Math.round(base / s.priceIndex)`.
  - `inssBenefitMonthly(s): Cents` — 0 se `years === 0`; senão `Math.min(Math.round((sumRealGross / years) × s.priceIndex × Math.min(years / ANOS_INSS_CHEIO, 1)), price(teto, s))`.
  - `retire(s): Result` — sem independência (`s.fiAge === null`) → `Você ainda não atingiu a independência financeira.`; já aposentado → `Você já está aposentado.`; senão `retired: true`, `career.job: 'none'`, diário `Aposentou-se aos N anos.`.
- `year.ts`:
  - `openYear`: depois da renda, `recordContribution(st, income.contributionBase)`; a partir de `IDADE_INSS`, linha `Aposentadoria do INSS` `+MESES_RENDA_CLT × inssBenefitMonthly(st)`; aposentado não recebe salário (já garantido por `job: 'none'`).
  - `endYear`: depois do `marketClose`/banco e antes do fim, se `fiAge === null && reachedFi(st)` → `fiAge = s.age` e diário `Independência financeira aos N anos: seus investimentos pagam 25 anos de despesas.` (o 25 vem da config); acrescenta `{ age: s.age, value: netWorth(st) }` em `netWorthHistory` sempre (inclusive no ano em que o jogo acaba).
- `actions.ts`: `{ type: 'RETIRE' }`; `TAKE_JOB` com `retired` → `Você está aposentado.`.

- [ ] **Step 1: Testes que falham**
  - `independência quando investido ≥ 25× despesas`: estado com despesas anuais conhecidas e investimentos exatamente iguais a 25× → `reachedFi` true; 1 centavo a menos → false; sem despesas → false.
  - `endYear grava fiAge uma vez`.
  - `retire exige independência e bloqueia emprego`.
  - `INSS: 40 anos de contribuição sobre R$ 5.000 reais pagam R$ 5.000 corrigidos; 20 anos pagam metade; limitado ao teto`.
  - `openYear aos 65 lança a aposentadoria do INSS`.
  - `netWorthHistory ganha um ponto por ano`.
  - `aposentado sem salário continua pagando as despesas`: depois de `RETIRE`, `endYear` → a abertura não tem linha de salário, `incomeOfYear` é 0 e as linhas de custo de vida continuam (Review Focus 5).
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** verde.
- [ ] **Step 5:** Commit `feat(aposentadoria): independência financeira, botão aposentar e INSS aos 65`.

---

### Task 6: Aba Investir

**Files:**
- Create: `src/ui/components/Grafico.tsx`, `src/ui/screens/Investir.tsx`, `src/ui/screens/investir/{Economia,Carteira,ListaAtivos,Imoveis,Independencia}.tsx`, `src/ui/screens/Investir.test.tsx`
- Modify: `src/ui/components/TabBar.tsx` (`Tab` ganha `'investir'`, aba `📈 Investir`, entre Banco e o fim), `src/ui/App.tsx`

**Interfaces:**
- `Grafico({ pontos, rotulo }: { pontos: number[]; rotulo: string })` — SVG de linha responsivo (largura 100%, altura 48px), `role="img"` com `aria-label={rotulo}`; com menos de 2 pontos mostra só o texto "Sem histórico ainda.".
- Seções com `Secao`:
  - **Economia do ano:** IPCA, Selic e fase (`Normal`, `Crise`, `Euforia`) de `economy.current`, mais a linha "Rende mais com Selic alta: renda fixa; sofre na crise: bolsa e imóvel econômico" como regra (?).
  - **Sua carteira:** total investido (`investedWealth`), cada posição com valor, lucro/prejuízo (`value − cost`), selo "em garantia" e botões `Vender` (campo valor em R$ + "Vender tudo"), `Dar em garantia` / `Liberar garantia`.
  - **Renda fixa / Ações / FIIs / Cripto / Ouro:** um bloco por classe com cada ativo: nome, setor (ações), rendimento do último ano (`formatPct(lastReturn)` ou "—"), dividendos/aluguel quando houver, `Grafico` do índice, quanto tem, campo `Valor (R$)` e botão `Investir em <nome>`. Regra (?) da classe com o IR de 15% na venda e a isenção de dividendos e FIIs.
  - **Imóveis para alugar:** os 4 tipos com preço, aluguel bruto ao ano (`formatPct`) e botão `Comprar imóvel <tipo>`; lista dos imóveis com valor e `Vender imóvel`.
  - **Independência financeira:** investido × meta (`fiTarget`), barra de progresso (`<progress>` com rótulo), retirada segura de 4% (`safeWithdrawal`) e botão `Aposentar` só quando `fiAge !== null && !retired` (texto explicando a regra dos 4%).

- [ ] **Step 1: Testes que falham** (`Investir.test.tsx`):
  - `investe no CDB e a posição aparece na carteira`.
  - `mostra o rendimento do último ano do ativo` (estado com `lastReturn.nuvra = 0.25` → `25%`).
  - `vender tudo remove a posição`.
  - `dar em garantia mostra o selo e troca o botão`.
  - `botão Aposentar só aparece com independência`.
  - `aba Investir abre pela barra` (em `App`).
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint && npm run build` → verde.
- [ ] **Step 5:** Commit `feat(ui): aba Investir com economia, carteira, ativos, imóveis e independência`.

---

### Task 7: Integração na interface

**Files:**
- Modify: `src/ui/components/Painel.tsx`, `src/ui/screens/Resumo.tsx`, `src/ui/screens/FimDeJogo.tsx`, `src/ui/screens/vida/Moradia.tsx`, `src/ui/screens/vida/EstadoCarreira.tsx`, testes de cada um.

**Interfaces / comportamento:**
- `Painel`: o modal "Patrimônio" lista `Investimentos` (soma de `investments`) e cada imóvel alugado; a linha de topo continua com `netWorth`.
- `Resumo`: cartão "Economia do ano" curto (IPCA, Selic, fase) acima da prévia; se `retired`, a prévia mostra `Aposentado: vive de rendimentos. Retirada segura de ${formatPct(RETIRADA_SEGURA)} ao ano: ${formatBRL(safeWithdrawal(state))}.`; se a projeção indicar venda forçada e houver ativos, o texto de venda forçada passa a dizer `O banco vai vender seus investimentos e bens.`.
- `FimDeJogo`: linha `Independência financeira` com a idade ou `Não atingida`; `Grafico` de `netWorthHistory` com rótulo `Patrimônio ao longo da vida`; principais acontecimentos (as 10 últimas entradas do diário).
- `Moradia`: botão `Vender casa` quando própria, com o valor e a corretagem na regra.
- `EstadoCarreira`: mostra `Aposentado` quando `retired`.

- [ ] **Step 1: Testes que falham**: `patrimônio lista investimentos`; `fim de jogo mostra a idade da independência e o gráfico`; `aposentado vê a retirada segura na prévia`; `prévia com venda forçada e investimentos diz que o banco vende investimentos e bens`; `vender casa pela Vida`.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint && npm run build` → verde.
- [ ] **Step 5:** Commit `feat(ui): patrimônio com investimentos, economia no resumo, venda da casa e gráfico final`.
