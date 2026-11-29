# Life Money — Plano 1: Núcleo jogável — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jogo jogável do início aos 18 anos até a morte, falência ou esgotamento: carreiras e estudo, salário com INSS/IR, moradia, carro, lazer, assinaturas, felicidade, saúde, diário da vida, extrato do ano, salvamento e os três rankings.

**Architecture:** O motor (`src/engine`) é TypeScript puro e determinístico: `applyAction(state, action) → resultado`, com aleatoriedade por semente guardada no estado. Todos os números de balanceamento ficam em `src/config`. A interface React (`src/ui`) só despacha ações e mostra o estado. A persistência (`src/storage`) usa o localStorage.

**Tech Stack:** Node 24, Vite + React 18 + TypeScript (template `react-ts`), Vitest + jsdom + @testing-library/react + @testing-library/jest-dom, CSS puro com variáveis.

**Spec:** `docs/superpowers/specs/2026-11-29-life-money-design.md` (aprovado). Leia as seções 1–3, 5, 6.1–6.7, 6.13–6.14 antes de cada task.

### Roteiro dos planos (este é o 1)

| Plano | Entrega | Seções do spec |
|---|---|---|
| **1. Núcleo jogável** (este) | ciclo do ano, carreiras e estudo, estilo de vida, felicidade, saúde, rankings | 6.1–6.7, 6.13 (parcial), 6.14 |
| 2. Banco | cartão, rotativo, cheque especial completo, garantias, empréstimo, financiamento imobiliário | 6.8 |
| 3. Economia e investimentos | IPCA/Selic variáveis, crises, renda fixa, bolsa, FII, imóveis, cripto, ouro, independência financeira, aposentadoria, INSS aos 65 | 6.9, 6.12, 6.13 |
| 4. Família | namoro, casamento, regime de bens, filhos, divórcio, pensão | 6.10 |
| 5. Imprevistos e oportunidades | eventos aleatórios, seguros, tela "Imprevistos possíveis", aba Eventos | 6.11, 6.9 (oportunidades) |
| 6. Acabamento | tutorial, PWA, arte, acessibilidade, balanceamento | 6.15, 6.16 |

Cada plano seguinte é escrito depois que o anterior estiver pronto, partindo do código real.

## Global Constraints

- Interface inteira em português do Brasil. Valores em R$ formatados em pt-BR: `R$ 1.234,56`, com espaço normal (não NBSP), e negativos como `-R$ 1.234,56`.
- Dinheiro é **sempre inteiro em centavos** (`Cents`) no motor e nos testes. A conversão para texto só acontece em `formatBRL`.
- O motor (`src/engine`, `src/config`) não importa React nem acessa `window`, `localStorage` ou `Math.random`. Toda aleatoriedade passa por `Rng`.
- Todo número de balanceamento vive em `src/config/*.ts` como constante exportada, comentada como *valor inicial*.
- Preços e salários-base são multiplicados por `state.priceIndex` (inflação acumulada) na hora do uso: `price(base, state) = Math.round(base * state.priceIndex)`.
- Mobile-first: funciona de 360px de largura até desktop; alvos de toque ≥ 44px; contraste AA.
- Nada de arte, nomes ou textos copiados do app das fotos (`0 - ideia/`) nem do BitLife. Avatares são emojis.
- Commits terminam com a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Ler `docs/agentes/REGRAS_DE_DESPACHO.md` se existir (hoje não existe).

## Review Focus

1. **Dinheiro insuficiente numa ação voluntária** (comprar carro, lazer, matrícula sem saldo): a ação deve ser recusada com mensagem clara, sem deixar a conta negativa. Teste em Task 9: `rejeita compra sem saldo`.
2. **Recarregar a página no meio do ano** deve continuar o mesmo jogo, e o mesmo "Fim do ano" deve dar o mesmo resultado (semente no estado). Teste em Task 10: `save/load preserva rngState e o resultado do fim do ano`.
3. **Save antigo, corrompido ou de outra versão** no localStorage não pode quebrar a abertura; o jogo oferece um novo jogo. Teste em Task 10: `loadGame retorna null para JSON inválido e versão diferente`.
4. **Ações depois do fim do jogo** (duplo clique em "+1 ano", botões ainda na tela) são ignoradas. Teste em Task 9: `rejeita qualquer ação após gameOver`.
5. **Valores negativos e grandes na tela** (conta negativa, patrimônio de milhões) aparecem formatados sem estourar o layout. Teste em Task 2 (`formatBRL` negativo e milhões) e verificação visual a 360px em Task 14.

---

## Estrutura de arquivos

```
package.json, vite.config.ts, tsconfig*.json, index.html, .gitignore
src/
  main.tsx
  engine/
    money.ts          Cents, brl, formatBRL, applyRate, compound, annuityPayment
    rng.ts            Rng, rngFrom, newSeed, fixedRng (teste)
    taxes.ts          inssMensal, irMensal, salarioLiquidoMensal, pjLiquidoMensal
    types.ts          GameState e tipos auxiliares
    state.ts          newGame, netWorth, price
    careers.ts        salário, renda anual, estudo, vestibular, emprego, qualificação, influenciador
    lifestyle.ts      moradia, carro, lazer, assinaturas, custos anuais
    wellbeing.ts      felicidade e saúde (linhas de extrato), prévia
    year.ts           openYear, endYear
    actions.ts        Action, applyAction
  config/
    economy.ts        salário mínimo, IPCA fixo, juros do cheque especial, limites
    taxes.ts          tabelas INSS/IR/Simples
    careers.ts        carreiras, cursos, qualificações, influenciador
    lifestyle.ts      moradia, carros, lazer, assinaturas, custo de vida
    wellbeing.ts      regras de felicidade e saúde
  storage/
    save.ts           saveGame, loadGame, clearGame
    rankings.ts       RankingEntry, addEntry, loadEntries, rankByCareer, rankByPeak, rankByFi, history
  ui/
    styles.css
    GameContext.tsx   provider, useGame
    App.tsx           roteamento simples por estado de tela
    components/       Painel.tsx, TabBar.tsx, Money.tsx, Card.tsx, Modal.tsx
    screens/          NovoJogo.tsx, Resumo.tsx, Vida.tsx, ExtratoAno.tsx, FimDeJogo.tsx, Rankings.tsx, Menu.tsx
```

Testes ficam ao lado do arquivo: `x.ts` → `x.test.ts` (ou `.test.tsx`).

---

### Task 1: Projeto, repositório e teste de fumaça

**Files:**
- Create: projeto Vite na raiz (`package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/ui/App.tsx`), `.gitignore`, `src/setupTests.ts`, `src/ui/App.test.tsx`

**Interfaces:**
- Produces: scripts `npm test` (vitest run), `npm run build`, `npm run dev`; `App` default export em `src/ui/App.tsx`.

- [ ] **Step 1:** Na raiz do projeto (`7 - Investimentos`) — o repositório git, o branch `feat/plano-1-nucleo` e o `.gitignore` **já existem**: não rodar `git init` e preservar as linhas atuais do `.gitignore` (só acrescentar o que faltar) — criar o projeto com `npm create vite@latest . -- --template react-ts` (aceitar diretório não vazio; preservar `0 - ideia/` e `docs/`). Mover `src/App.tsx` para `src/ui/App.tsx` e apagar os assets de exemplo.
- [ ] **Step 2:** Instalar `vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event` como devDependencies. Em `vite.config.ts`, usar `defineConfig` importado de `vitest/config` e adicionar `test: { environment: 'jsdom', setupFiles: './src/setupTests.ts', globals: true }`. Em `tsconfig.app.json`, `"types": ["vitest/globals", "@testing-library/jest-dom"]`, para que `npm run build` (tsc) aceite os testes. `src/setupTests.ts` importa `@testing-library/jest-dom/vitest`. Script `"test": "vitest run"`.
- [ ] **Step 3: Escrever o teste que falha** em `src/ui/App.test.tsx`:

```tsx
it('mostra o nome do jogo', () => {
  render(<App />);
  expect(screen.getByText('Life Money')).toBeInTheDocument();
});
```

- [ ] **Step 4:** `npm test` → FAIL (texto não encontrado).
- [ ] **Step 5:** `App` renderiza `<h1>Life Money</h1>`. `index.html` com `lang="pt-BR"`, `<title>Life Money</title>` e `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- [ ] **Step 6:** `npm test` → PASS; `npm run build` → sem erros.
- [ ] **Step 7: Commit** — `.gitignore` inclui `node_modules`, `dist`, `.claude/settings.local.json`.

```bash
git add -A
git commit -m "chore: projeto Vite + React + TS com Vitest"
```

---

### Task 2: Dinheiro e aleatoriedade

**Files:**
- Create: `src/engine/money.ts`, `src/engine/money.test.ts`, `src/engine/rng.ts`, `src/engine/rng.test.ts`

**Interfaces:**
- Produces:
  - `type Cents = number`
  - `brl(reais: number): Cents` — `Math.round(reais * 100)`
  - `formatBRL(c: Cents): string`
  - `applyRate(c: Cents, rate: number): Cents` — `Math.round(c * rate)`
  - `compound(rate: number, periods: number): number` — `(1+rate)^periods − 1`
  - `annuityPayment(principal: Cents, annualRate: number, years: number): Cents` — parcela anual pela tabela Price; com taxa 0, `Math.round(principal / years)`
  - `interface Rng { float(): number; int(min: number, max: number): number; uniform(min: number, max: number): number; chance(p: number): boolean; state(): number }`
  - `rngFrom(state: number): Rng` (mulberry32), `newSeed(): number` (o único lugar que pode usar `Date.now()`/`crypto`; não é usado pelo motor)
  - `fixedRng(values: number[]): Rng` — devolve `values` em ciclo em `float()`; `int(a,b) = a + floor(float()*(b-a+1))`; `uniform(a,b) = a + float()*(b-a)`; `chance(p) = float() < p`; `state()` = 0. Só para testes.

- [ ] **Step 1: Escrever os testes que falham**

```ts
// money.test.ts
it('formatBRL', () => {
  expect(formatBRL(123456)).toBe('R$ 1.234,56');
  expect(formatBRL(-123456)).toBe('-R$ 1.234,56');
  expect(formatBRL(brl(2500000))).toBe('R$ 2.500.000,00');
  expect(formatBRL(0)).toBe('R$ 0,00');
});
it('applyRate arredonda', () => { expect(applyRate(10000, 0.075)).toBe(750); expect(applyRate(333, 0.5)).toBe(167); });
it('compound', () => { expect(compound(0.08, 12)).toBeCloseTo(1.5182, 3); });
it('annuityPayment', () => {
  expect(annuityPayment(brl(10000), 0.10, 1)).toBe(brl(11000));
  expect(annuityPayment(1000000, 0, 4)).toBe(250000);
  const p = annuityPayment(brl(100000), 0.034, 10);              // ≈ R$ 11.963,5
  expect(p).toBeGreaterThan(1196000); expect(p).toBeLessThan(1197000);
});
// rng.test.ts
it('mesma semente, mesma sequência', () => {
  const a = rngFrom(42), b = rngFrom(42);
  for (let i = 0; i < 5; i++) expect(a.float()).toBe(b.float());
});
it('state permite continuar a sequência', () => {
  const a = rngFrom(7); a.float(); a.float();
  const b = rngFrom(a.state());
  expect(b.float()).toBe(a.float());
});
it('int é inclusivo e chance respeita extremos', () => {
  const r = rngFrom(1);
  for (let i = 0; i < 200; i++) { const n = r.int(1, 3); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); }
  expect(r.chance(0)).toBe(false); expect(r.chance(1)).toBe(true);
});
it('fixedRng', () => { const r = fixedRng([0.5, 0.1]); expect(r.float()).toBe(0.5); expect(r.float()).toBe(0.1); expect(r.float()).toBe(0.5); });
```

- [ ] **Step 2:** `npm test -- src/engine` → FAIL (módulos não existem).
- [ ] **Step 3:** Implementar `money.ts`. `formatBRL` usa `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` e troca ` ` por espaço; o sinal vai antes do `R$`.
- [ ] **Step 4:** Implementar `rng.ts` com mulberry32. O estado interno é um uint32; `state()` devolve o estado atual, de forma que `rngFrom(r.state())` continua exatamente a sequência.
- [ ] **Step 5:** `npm test -- src/engine` → PASS.
- [ ] **Step 6: Commit** `feat(engine): dinheiro em centavos e rng com semente`.

---

### Task 3: Configuração e impostos

**Files:**
- Create: `src/config/economy.ts`, `src/config/taxes.ts`, `src/engine/taxes.ts`, `src/engine/taxes.test.ts`

**Interfaces:**
- Produces (constantes; todos os valores em centavos, *valores iniciais*):
  - `economy.ts`: `SALARIO_MINIMO = 162100`; `IPCA_FIXO = 0.045` (o Plano 3 troca por IPCA variável); `CHEQUE_ESPECIAL_JUROS_MES = 0.08`; `CHEQUE_ESPECIAL_LIMITE_FRACAO = 0.5` (do salário líquido mensal); `VENDA_FORCADA_DESCONTO_IMOVEL = 0.2`; `MESES_RENDA_CLT = 13` (inclui o 13º).
  - `taxes.ts`: `INSS_FAIXAS = [{ate: 151800, aliq: 0.075}, {ate: 279388, aliq: 0.09}, {ate: 419083, aliq: 0.12}, {ate: 815741, aliq: 0.14}]`; `IR_FAIXAS = [{ate: 242880, aliq: 0, deducao: 0}, {ate: 282665, aliq: 0.075, deducao: 18216}, {ate: 375105, aliq: 0.15, deducao: 39416}, {ate: 466468, aliq: 0.225, deducao: 67549}, {ate: Infinity, aliq: 0.275, deducao: 90873}]`; `IR_ISENCAO_ATE = 500000`; `IR_REDUTOR = { ate: 735000, constante: 97862, fator: 0.133145 }`; `SIMPLES_ALIQUOTA = 0.10`; `INSS_PJ_ALIQUOTA = 0.11` (sobre o salário mínimo).
  - `config/careers.ts`, `config/lifestyle.ts` e `config/wellbeing.ts` **não** são criados aqui: cada um nasce na sua task (5, 6 e 7), porque dependem dos tipos da Task 4.
  - `engine/taxes.ts`:
    - `inssMensal(bruto: Cents): Cents` — progressivo por faixa, limitado ao teto, arredonda só no final.
    - `irMensal(bruto: Cents): Cents` — base = bruto − INSS; tabela progressiva; se bruto ≤ `IR_ISENCAO_ATE` → 0; se bruto ≤ `IR_REDUTOR.ate`, subtrai `constante − fator × bruto` (mínimo 0).
    - `salarioLiquidoMensal(bruto: Cents): Cents` = bruto − INSS − IR.
    - `pjLiquidoMensal(receita: Cents): Cents` = receita − `applyRate(receita, SIMPLES_ALIQUOTA)` − `applyRate(SALARIO_MINIMO, INSS_PJ_ALIQUOTA)`.

- [ ] **Step 1: Escrever os testes que falham**

```ts
it('INSS', () => {
  expect(inssMensal(brl(4500))).toBe(43960);
  expect(inssMensal(brl(20000))).toBe(95163); // teto
});
it('IR com isenção e redutor de 2026', () => {
  expect(irMensal(brl(4500))).toBe(0);
  expect(irMensal(brl(6000))).toBe(38288);
  expect(irMensal(brl(10000))).toBe(157957);
});
it('líquido', () => { expect(salarioLiquidoMensal(brl(4500))).toBe(406040); });
it('PJ', () => { expect(pjLiquidoMensal(brl(10000))).toBe(1000000 - 100000 - 17831); });
```

- [ ] **Step 2:** `npm test -- taxes` → FAIL.
- [ ] **Step 3:** Criar os arquivos de config e implementar `engine/taxes.ts`.
- [ ] **Step 4:** `npm test -- taxes` → PASS.
- [ ] **Step 5: Commit** `feat(engine): configuração inicial e INSS/IR 2026`.

---

### Task 4: Estado do jogo

**Files:**
- Create: `src/engine/types.ts`, `src/engine/state.ts`, `src/engine/state.test.ts`

**Interfaces:**
- Produces (`types.ts`):

```ts
export type CareerId = 'sem_formacao' | 'professor' | 'medico' | 'programador' | 'influenciador';
export type CourseId = 'licenciatura' | 'computacao' | 'medicina' | 'bootcamp';
export type QualificationId = 'curso_online' | 'pos' | 'mba';
export type Tier4 = 'economica' | 'padrao' | 'premium' | 'luxo';
export type CarTier = 'popular' | 'medio' | 'luxo';
export type LeisureId = 'restaurantes' | 'viagem_nacional' | 'viagem_internacional';
export type SubscriptionId = 'academia' | 'streaming' | 'delivery' | 'clube';
export type Housing = { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 } | { kind: 'propria'; tier: Tier4; value: Cents };
export interface Study { courseId: CourseId; mode: 'publica' | 'particular'; fies: boolean; partTime: boolean; yearsDone: number; yearsTotal: number }
export interface Debt { id: string; kind: 'fies'; label: string; principal: Cents; annualRate: number; yearsLeft: number; annualPayment: Cents; carencia: boolean }
export interface LedgerLine { label: string; amount: Cents }      // + entrada, − saída
export interface ScoreLine { label: string; delta: number }
export interface YearReport { age: number; money: LedgerLine[]; happiness: ScoreLine[]; health: ScoreLine[]; events: string[] }
export interface LogEntry { age: number; text: string }
export type GameOverReason = 'morte' | 'esgotamento' | 'falencia';
export interface GameState {
  version: 1;
  rngState: number;
  player: { name: string; avatar: string };
  age: number;
  year: number;                // 1 no primeiro ano
  cash: Cents;
  happiness: number;           // 0..200
  health: number;              // 0..100
  priceIndex: number;          // 1 no início
  demand: number;              // fator de demanda do ano (0,9..1,1)
  burnoutStreak: number;
  burnoutPenalty: boolean;     // salário −30% neste ano
  career: {
    current: CareerId | null;  // carreira em que trabalha
    job: 'none' | 'full' | 'part';
    experience: number;        // anos na carreira atual
    bootcamp: boolean;         // programador formado por bootcamp
    residencyYearsLeft: number;
    graduated: CourseId[];
    study: Study | null;
    pendingStudy: Study | null;              // matrícula aprovada que começa no próximo ano
    pendingVestibular: { courseId: CourseId; cursinho: boolean; partTime: boolean } | null;
    qualificationBonus: number;              // soma dos bônus (0,05 = +5%)
    qualificationsInProgress: { id: QualificationId; yearsLeft: number; bonus: number }[];
    influencer: { equipment: number; viralMultiplier: number };
  };
  housing: Housing;
  car: { tier: CarTier; value: Cents } | null;
  subscriptions: Record<SubscriptionId, boolean>;
  leisureThisYear: LeisureId[];
  streaks: Record<string, number>;   // anos seguidos de cada extra (chave: 'car:medio', 'house:premium', 'sub:academia', 'leisure:viagem_nacional')
  debts: Debt[];
  currentYear: LedgerLine[];         // lançamentos de dinheiro do ano corrente
  log: LogEntry[];
  lastReport: YearReport | null;
  peakNetWorth: Cents;
  fiAge: number | null;              // sempre null no Plano 1 (Plano 3 preenche)
  gameOver: { reason: GameOverReason; age: number } | null;
}
```

- `state.ts`:
  - `newGame(name: string, avatar: string, seed: number): GameState` — 18 anos, `year` 1, `cash` 0, felicidade 100, saúde 90, `priceIndex` 1, `demand` 1, `housing {kind:'pais'}`, sem carro, todas as assinaturas `false`, `career.current` null, `job` 'none', `influencer {equipment:0, viralMultiplier:1}`, `log` com `{age:18, text:'Você fez 18 anos. A vida financeira começa agora.'}`. **Não** chama `openYear` (quem chama é `startGame`, na Task 8).
  - `price(base: Cents, s: GameState): Cents` = `Math.round(base * s.priceIndex)`.
  - `netWorth(s: GameState): Cents` = cash + valor da casa própria + valor do carro − soma de `principal` das dívidas.

- [ ] **Step 1: Escrever os testes que falham**

```ts
it('newGame começa igual para todos', () => {
  const s = newGame('Ana', '👩', 123);
  expect(s).toMatchObject({ age: 18, year: 1, cash: 0, happiness: 100, health: 90, housing: { kind: 'pais' }, car: null, gameOver: null });
  expect(s.career.current).toBeNull();
  expect(s.log[0].text).toContain('18 anos');
});
it('netWorth soma bens e desconta dívidas', () => {
  const s = { ...newGame('A', 'x', 1), cash: 1000, car: { tier: 'popular', value: 5000 }, housing: { kind: 'propria', tier: 'economica', value: 20000 },
    debts: [{ id: 'f', kind: 'fies', label: 'FIES', principal: 7000, annualRate: 0.034, yearsLeft: 10, annualPayment: 800, carencia: false }] } as GameState;
  expect(netWorth(s)).toBe(19000);
});
it('price aplica inflação acumulada', () => { const s = { ...newGame('A', 'x', 1), priceIndex: 1.045 }; expect(price(100000, s)).toBe(104500); });
```

- [ ] **Step 2:** `npm test -- state` → FAIL.
- [ ] **Step 3:** Implementar `types.ts` e `state.ts`.
- [ ] **Step 4:** `npm test -- state` → PASS.
- [ ] **Step 5: Commit** `feat(engine): estado do jogo e patrimônio`.

---

### Task 5: Carreiras, estudo e salário

**Files:**
- Create: `src/config/careers.ts`, `src/engine/careers.ts`, `src/engine/careers.test.ts`

**Config (`config/careers.ts`, valores iniciais do spec 6.1 e 6.5):**

| CareerId | salário-base mensal | crescimento por ano de experiência | outros |
|---|---|---|---|
| sem_formacao | `SALARIO_MINIMO` | 1% (até 30 anos) | CLT |
| professor | 450000 | 2% (até 30) | CLT; exige `licenciatura` |
| medico | 1400000 + extra fixo 300000 | 2% (só no base, até 30) | CLT; exige `medicina` + 3 anos de residência com bolsa 410000 |
| programador | 600000 (bootcamp: ×0,6 = 360000) | 12% nos 8 primeiros anos, depois 2% (até 30) | CLT; exige `computacao` ou `bootcamp` |
| influenciador | receita-base 50000 × `viralMultiplier` × volatilidade sorteada `uniform(0.5, 1.5)` | — | PJ; sem requisito |

| CourseId | anos | anos meio período | mensalidade particular | chance vestibular (pública) | carreira |
|---|---|---|---|---|---|
| licenciatura | 4 | 6 | 100000 | 0,50 | professor |
| computacao | 4 | 6 | 150000 | 0,25 | programador |
| medicina | 6 | — (não permite) | 1000000 | 0,05 | medico |
| bootcamp | 1 | — | custo total 1500000 à vista, sem FIES, sem vestibular | — | programador (bootcamp) |

Outros valores: `CURSINHO_CUSTO = 600000`, `CURSINHO_BONUS = 0.10`; `FIES_JUROS = 0.034`, `FIES_ANOS = 10`; `MEIO_PERIODO_FRACAO = 0.5` (do salário mínimo); `DEMANDA_MIN = 0.9`, `DEMANDA_MAX = 1.1`; `QUALIFICACOES = { curso_online: {custo: 200000, anos: 0, bonus: [0.03, 0.06]}, pos: {custo: 2500000, anos: 2, bonus: [0.10, 0.15]}, mba: {custo: 6000000, anos: 1, bonus: [0.15, 0.25]} }`; `INFLUENCER = { equipamentoCusto: 500000, equipamentoMax: 5, chanceBase: 0.05, chancePorNivel: 0.02, chanceMax: 0.15, multiplicadorViral: 5, multiplicadorMax: 125 }`; `PENALIDADE_ESGOTAMENTO = 0.7`; `PENALIDADE_SAUDE_BAIXA = 0.7` (saúde < 30).

**Interfaces:**
- Consumes: `GameState`, `price`, `Rng`, `taxes.ts`.
- Produces:
  - `monthlyGross(s: GameState, rng: Rng): Cents` — 0 se `job` 'none'. `job` 'part' → `price(SALARIO_MINIMO) × 0,5`. `job` 'full' → base da carreira × **fator de experiência linear** (spec 6.5: `1 + taxa × min(exp, 30)`; programador: `1 + 0,12 × min(exp, 8) + 0,02 × max(min(exp, 30) − 8, 0)`) × `demand` × (1 + `qualificationBonus`) × penalidades, tudo × `priceIndex`. Residência: bolsa 410000 × `priceIndex`, sem demanda/bônus. Só o influenciador consome o `rng`.
  - `annualNetIncome(s: GameState, rng: Rng): { amount: Cents; label: string }` — CLT: `MESES_RENDA_CLT × salarioLiquidoMensal(bruto)`; influenciador: `12 × pjLiquidoMensal(receita)`; meio período: `12 × salarioLiquidoMensal`. Label ex.: `'Salário líquido (Professor)'`.
  - `vestibularChance(course: CourseId, cursinho: boolean): number`
  - `resolveVestibular(s, rng): { state: GameState; passed: boolean } ` — chamada no fim do ano; se passou, cria `pendingStudy` (modo 'publica').
  - `advanceStudy(s): GameState` — chamada no fim do ano. **Ordem:** primeiro avança o estudo atual (se houver); só depois move `pendingStudy` → `study` com `yearsDone = 0` (o curso novo nunca ganha o ano corrente). Avançar: `yearsDone++`; ao formar, adiciona ao `graduated`, zera `study`, ajusta a carreira (`current`, `job 'full'`, `experience 0`, `bootcamp`) e registra no log `Formou-se em <nome do curso>.`. Medicina → `residencyYearsLeft = 3`. Também move `pendingStudy` → `study` (o curso começa no ano seguinte) e ajusta `job`: estudo integral → `'none'`; meio período → `'part'`.
  - `advanceCareer(s, rng): GameState` — fim do ano: `experience++` se `job` 'full'; residência decrementa e, ao chegar a 0, loga `Terminou a residência. Agora é médico(a).`; qualificações em andamento decrementam e aplicam o bônus ao concluir; influenciador: `chance(viralChance)` → `viralMultiplier = min(×5, 125)` e loga `Viralizou!`.
  - `viralChance(equipment: number): number` = min(0,05 + 0,02 × equipment, 0,15).
  - `tuitionThisYear(s): Cents` — mensalidade × 12 × `priceIndex` se o estudo for particular; 0 nos outros casos.
  - `courseName(c: CourseId): string`, `careerName(c: CareerId): string`.

- [ ] **Step 1: Escrever os testes que falham**

```ts
const base = () => newGame('A', 'x', 1);
const working = (career: CareerId, exp = 0, extra: Partial<GameState['career']> = {}) =>
  ({ ...base(), career: { ...base().career, current: career, job: 'full', experience: exp, ...extra } }) as GameState;

it('salário bruto por carreira', () => {
  const r = fixedRng([0.5]);
  expect(monthlyGross(working('sem_formacao'), r)).toBe(162100);
  expect(monthlyGross(working('professor', 2), r)).toBe(468000);
  expect(monthlyGross(working('programador', 0, { bootcamp: true }), r)).toBe(360000);
  expect(monthlyGross(working('programador', 8), r)).toBe(1176000);
  expect(monthlyGross(working('programador', 10), r)).toBe(1200000);
  expect(monthlyGross(working('medico'), r)).toBe(1700000);
  expect(monthlyGross(working('medico', 0, { residencyYearsLeft: 2 }), r)).toBe(410000);
});
it('demanda e esgotamento', () => {
  expect(monthlyGross({ ...working('professor'), demand: 1.1 }, fixedRng([0.5]))).toBe(495000);
  expect(monthlyGross({ ...working('professor'), burnoutPenalty: true }, fixedRng([0.5]))).toBe(315000);
});
it('meio período = metade do mínimo', () => {
  const s = { ...base(), career: { ...base().career, job: 'part' } } as GameState;
  expect(monthlyGross(s, fixedRng([0.5]))).toBe(81050);
});
it('renda anual CLT com 13º', () => {
  expect(annualNetIncome(working('professor'), fixedRng([0.5])).amount).toBe(13 * 406040);
});
it('influenciador: volatilidade com rng', () => {
  const s = working('influenciador');
  expect(monthlyGross(s, fixedRng([0.5]))).toBe(50000);   // uniform(0.5,1.5) com 0.5 → 1.0
});
it('vestibular', () => {
  expect(vestibularChance('licenciatura', true)).toBeCloseTo(0.6);
  const s = { ...base(), career: { ...base().career, pendingVestibular: { courseId: 'licenciatura', cursinho: true, partTime: false } } } as GameState;
  expect(resolveVestibular(s, fixedRng([0.55])).passed).toBe(true);
  expect(resolveVestibular(s, fixedRng([0.65])).passed).toBe(false);
});
it('formatura em licenciatura vira professor', () => {
  const study = { courseId: 'licenciatura', mode: 'publica', fies: false, partTime: false, yearsDone: 3, yearsTotal: 4 } as const;
  const s = advanceStudy({ ...base(), career: { ...base().career, study } } as GameState);
  expect(s.career).toMatchObject({ study: null, current: 'professor', job: 'full', experience: 0 });
  expect(s.career.graduated).toContain('licenciatura');
  expect(s.log.at(-1)!.text).toBe('Formou-se em Licenciatura.');
});
it('medicina leva à residência', () => {
  const study = { courseId: 'medicina', mode: 'publica', fies: false, partTime: false, yearsDone: 5, yearsTotal: 6 } as const;
  const s = advanceStudy({ ...base(), career: { ...base().career, study } } as GameState);
  expect(s.career).toMatchObject({ current: 'medico', residencyYearsLeft: 3 });
});
it('matrícula pendente começa com 0 anos feitos', () => {
  const pendingStudy = { courseId: 'computacao', mode: 'particular', fies: false, partTime: false, yearsDone: 0, yearsTotal: 4 } as const;
  const s = advanceStudy({ ...base(), career: { ...base().career, pendingStudy } } as GameState);
  expect(s.career.study).toMatchObject({ courseId: 'computacao', yearsDone: 0 });
  expect(s.career.pendingStudy).toBeNull();
});
it('chance de viralizar', () => { expect(viralChance(0)).toBe(0.05); expect(viralChance(5)).toBe(0.15); expect(viralChance(9)).toBe(0.15); });
```

- [ ] **Step 2:** `npm test -- careers` → FAIL.
- [ ] **Step 3:** Preencher `config/careers.ts` com a tabela acima e implementar `engine/careers.ts`. Nomes de curso: Licenciatura, Computação, Medicina, Bootcamp de programação. Nomes de carreira: Sem formação, Professor, Médico, Programador, Influenciador.
- [ ] **Step 4:** `npm test -- careers` → PASS.
- [ ] **Step 5: Commit** `feat(engine): carreiras, estudo, vestibular e salário`.

---

### Task 6: Estilo de vida e custos do ano

**Files:**
- Create: `src/config/lifestyle.ts`, `src/engine/lifestyle.ts`, `src/engine/lifestyle.test.ts`

**Config (`config/lifestyle.ts`, valores iniciais):**
- `ALUGUEL_MENSAL: Record<Tier4, Cents> = { economica: 120000, padrao: 250000, premium: 600000, luxo: 1500000 }`
- `CASA_PRECO: Record<Tier4, Cents> = { economica: 20000000, padrao: 45000000, premium: 120000000, luxo: 300000000 }`; `CASA_CUSTO_ANUAL_FRACAO = 0.008` (condomínio + IPTU sobre o valor)
- `CUSTO_VIDA_SOZINHO_MENSAL = 150000`; `CUSTO_VIDA_PAIS_FRACAO_RENDA = 0.10` (morando com os pais, os pais cobrem custo de vida e transporte público; o jogador contribui com 10% da renda líquida; renda 0 → custo 0)
- `TRANSPORTE_PUBLICO_MENSAL = 25000` (só para quem não mora com os pais e não tem carro)
- `CARRO_PRECO: Record<CarTier, Cents> = { popular: 7500000, medio: 15000000, luxo: 40000000 }`; `CARRO_CUSTO_ANUAL_FRACAO = 0.10` do valor atual; `CARRO_DEPRECIACAO = 0.10` ao ano
- `LAZER: Record<LeisureId, { nome: string; custo: Cents; felicidade: number }> = { restaurantes: {'Restaurantes e saídas', 240000, 2}, viagem_nacional: {'Viagem nacional', 600000, 5}, viagem_internacional: {'Viagem internacional', 2500000, 10} }`
- `ASSINATURAS: Record<SubscriptionId, { nome; custoAnual: Cents; felicidade: number; saude: number }> = { academia: {'Academia', 120000, 3, 3}, streaming: {'Streaming', 60000, 1, 0}, delivery: {'Delivery', 360000, 2, 0}, clube: {'Clube', 600000, 3, 0} }`
- `EXTRA_CARRO: Record<CarTier, number> = { popular: 0, medio: 3, luxo: 6 }`; `EXTRA_CASA_PROPRIA: Record<Tier4, number> = { economica: 0, padrao: 3, premium: 6, luxo: 10 }`

**Interfaces:**
- Consumes: `GameState`, `price`, `annualNetIncome` (para o custo morando com os pais).
- Produces (funções puras que **recusam** com `{ ok: false, error }` quando falta saldo; o débito entra em `cash` e em `currentYear`):
  - `type Result = { ok: true; state: GameState } | { ok: false; error: string }`
  - `setHousing(s, h: { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 }): Result` — com casa própria → `{ ok: false, error: 'Você mora na sua casa própria.' }` (vender casa fica para o Plano 3); trocar entre pais e aluguel não reembolsa nada.
  - `buyHouse(s, tier): Result` — à vista por `price(CASA_PRECO)`; vira `{kind:'propria', tier, value}`. Já tendo casa própria → `{ ok: false, error: 'Você já tem casa própria.' }`.
  - Custos proporcionais a um valor de bem (`'Condomínio e IPTU'` = `round(value × 0,008)`, `'Custos do carro'` = `round(value × 0,10)`) **não** passam por `price()`: o valor do bem já está em reais do momento.
  - `buyCar(s, tier): Result` — à vista; se já tiver carro, o atual é vendido pelo valor atual e abatido.
  - `sellCar(s): Result`
  - `doLeisure(s, id): Result` — só uma vez por tipo por ano; adiciona em `leisureThisYear`.
  - `toggleSubscription(s, id): Result` — ligar cobra o custo anual na hora; desligar não reembolsa.
  - `annualCostLines(s, netIncome: Cents): LedgerLine[]` — linhas negativas do ano (linhas de valor 0 são omitidas), nesta ordem e com estes rótulos: `'Custo de vida'`, `'Aluguel'` (se aluguel), `'Condomínio e IPTU'` (se própria), `'Transporte público'` (sem carro e fora da casa dos pais) ou `'Custos do carro'`, uma linha por assinatura ativa (`'Assinatura: <nome>'`), `'Mensalidade: <curso>'` (particular sem FIES). Valores com `price()`.
  - `depreciateCar(s): GameState` — valor × 0,9 arredondado.
  - `insufficientFunds = 'Saldo insuficiente.'` (mensagem padrão exportada)

- [ ] **Step 1: Escrever os testes que falham**

```ts
const rich = () => ({ ...newGame('A', 'x', 1), cash: brl(1000000) });
it('recusa compra sem saldo e não altera a conta', () => {
  const r = buyCar(newGame('A', 'x', 1), 'popular');
  expect(r).toEqual({ ok: false, error: 'Saldo insuficiente.' });
});
it('compra carro e registra no ano', () => {
  const r = buyCar(rich(), 'popular'); if (!r.ok) throw 0;
  expect(r.state.cash).toBe(brl(1000000) - 7500000);
  expect(r.state.car).toEqual({ tier: 'popular', value: 7500000 });
  expect(r.state.currentYear.at(-1)).toEqual({ label: 'Compra: carro popular', amount: -7500000 });
});
it('lazer só uma vez por tipo no ano', () => {
  const r1 = doLeisure(rich(), 'restaurantes'); if (!r1.ok) throw 0;
  expect(doLeisure(r1.state, 'restaurantes')).toEqual({ ok: false, error: 'Você já fez isso este ano.' });
});
it('morando com os pais: sem renda não custa nada; com renda, contribui 10%', () => {
  expect(annualCostLines(newGame('A', 'x', 1), 0)).toEqual([]);
  expect(annualCostLines(newGame('A', 'x', 1), brl(20000))).toEqual([{ label: 'Custo de vida', amount: -200000 }]);
});
it('custos de quem aluga, tem carro e academia', () => {
  const s = { ...rich(), housing: { kind: 'aluguel', tier: 'economica' }, car: { tier: 'popular', value: 7500000 }, subscriptions: { academia: true, streaming: false, delivery: false, clube: false } } as GameState;
  expect(annualCostLines(s, brl(50000))).toEqual([
    { label: 'Custo de vida', amount: -1800000 },
    { label: 'Aluguel', amount: -1440000 },
    { label: 'Custos do carro', amount: -750000 },
    { label: 'Assinatura: Academia', amount: -120000 },
  ]);
});
it('inflação encarece aluguel mas não infla o custo do carro duas vezes', () => {
  const s = { ...rich(), priceIndex: 1.045, housing: { kind: 'aluguel', tier: 'economica' }, car: { tier: 'popular', value: 7500000 } } as GameState;
  const lines = annualCostLines(s, brl(50000));
  expect(lines).toContainEqual({ label: 'Aluguel', amount: -1504800 });
  expect(lines).toContainEqual({ label: 'Custos do carro', amount: -750000 });
});
it('casa própria: não troca moradia nem compra outra', () => {
  const s = { ...rich(), housing: { kind: 'propria', tier: 'economica', value: 20000000 } } as GameState;
  expect(setHousing(s, { kind: 'pais' })).toEqual({ ok: false, error: 'Você mora na sua casa própria.' });
  expect(buyHouse(s, 'padrao')).toEqual({ ok: false, error: 'Você já tem casa própria.' });
});
it('carro deprecia 10%', () => { expect(depreciateCar({ ...rich(), car: { tier: 'popular', value: 7500000 } }).car!.value).toBe(6750000); });
```

- [ ] **Step 2:** `npm test -- lifestyle` → FAIL.
- [ ] **Step 3:** Preencher `config/lifestyle.ts` e implementar `engine/lifestyle.ts`. Rótulos de compra: `'Compra: carro <popular|médio|de luxo>'`, `'Compra: casa <econômica|padrão|premium|de luxo>'`, `'Lazer: <nome>'`, `'Assinatura: <nome>'`, `'Venda: carro'` (positivo).
- [ ] **Step 4:** `npm test -- lifestyle` → PASS.
- [ ] **Step 5: Commit** `feat(engine): moradia, carro, lazer e assinaturas`.

---

### Task 7: Felicidade e saúde

**Files:**
- Create: `src/config/wellbeing.ts`, `src/engine/wellbeing.ts`, `src/engine/wellbeing.test.ts`

**Config (`config/wellbeing.ts`, spec 6.7):** `FELICIDADE_MIN = 0`, `FELICIDADE_MAX = 200`, `FELICIDADE_MINIMA_ANO = 50`; `SEM_CARRO = -5` (a partir de `IDADE_CARRO = 22`); `ALUGUEL = -5`; `SEM_MORADIA = -10` (morar com os pais a partir de `IDADE_PAIS_PENALIDADE = 25`); `SEM_LAZER = -5`; `SAUDE_BAIXA = [{abaixo: 30, delta: -10}, {abaixo: 50, delta: -5}]` (aplica só a mais grave); `ESTRESSE_PARCELAS = { fracao: 0.30, delta: -3 }`; `ESTRESSE_SALDO_NEGATIVO = -5`. Saúde: `ENVELHECIMENTO = [{ate: 40, delta: -2}, {ate: 60, delta: -4}, {ate: Infinity, delta: -6}]`; `SAUDE_LAZER = 1`; `GASTO_MEDICO = { abaixo: 50, min: 300000, max: 1500000 }`; `MORTE = { idadeInicio: 60, base: 0.01, dobraACada: 8 }`.

**Interfaces:**
- Consumes: `GameState`, configs de lifestyle (felicidade de extras).
- Produces:
  - `extraBonus(base: number, streak: number): number` = `base <= 0 ? 0 : max(1, base − streak)`.
  - `happinessLines(s: GameState, annualDebtPayments: Cents, annualNetIncome: Cents): ScoreLine[]` — determinística, avaliada no fim do ano com o estado do ano. Ordem e rótulos:
    1. `'Sem carro'` (−5, idade ≥ 22, sem carro)
    2. `'Mora de aluguel'` (−5) ou `'Mora com os pais'` (−10, idade ≥ 25)
    3. `'Sem lazer no ano'` (−5) ou, para cada lazer feito, `'<nome do lazer>'` (+extraBonus com streak `leisure:<id>`)
    4. `'Carro <tier>'` (+extraBonus com streak `car:<tier>`) e `'Casa própria <tier>'` (+extraBonus com streak `house:<tier>`), só se o extra base for > 0
    5. uma linha por assinatura ativa: `'<nome>'` (+extraBonus com streak `sub:<id>`)
    6. `'Saúde baixa'` (−5 ou −10)
    7. `'Parcelas acima de 30% da renda'` (−3) se `annualDebtPayments > 0,3 × annualNetIncome`
    8. `'Conta no negativo'` (−5) se `cash < 0`
  - `healthLines(s: GameState, rng: Rng): { lines: ScoreLine[]; medicalCost: Cents }` — `'Idade'` (−2/−4/−6 conforme a idade), `'Academia'` (+3 se ativa), `'Lazer'` (+1 se fez algum lazer), e, se saúde < 50, `medicalCost = price(uniform(min, max))` arredondado.
  - `naturalDeathChance(age: number, health: number): number` = 0 antes dos 60; senão `min(1, 0,01 × 2^((age−60)/8) × (1,5 − health/100))`.
  - `nextStreaks(s: GameState): Record<string, number>` — incrementa as chaves dos extras ativos neste ano e remove (zera) as que não estiveram ativas.
  - `clampHappiness(n)`, `clampHealth(n)`.
  - `previewHappiness(s: GameState, annualDebtPayments: Cents, annualNetIncome: Cents): number` = clamp(happiness + soma das linhas).

- [ ] **Step 1: Escrever os testes que falham**

```ts
it('extras com retorno decrescente', () => {
  expect(extraBonus(3, 0)).toBe(3); expect(extraBonus(3, 1)).toBe(2); expect(extraBonus(3, 5)).toBe(1); expect(extraBonus(0, 0)).toBe(0);
});
it('18 anos, com os pais, sem nada: só falta lazer', () => {
  expect(happinessLines(newGame('A', 'x', 1), 0, 0)).toEqual([{ label: 'Sem lazer no ano', delta: -5 }]);
});
it('25 anos, com os pais, sem carro e sem lazer', () => {
  const s = { ...newGame('A', 'x', 1), age: 25 };
  expect(happinessLines(s, 0, 0)).toEqual([
    { label: 'Sem carro', delta: -5 }, { label: 'Mora com os pais', delta: -10 }, { label: 'Sem lazer no ano', delta: -5 },
  ]);
});
it('estresse por parcelas e conta negativa', () => {
  const s = { ...newGame('A', 'x', 1), cash: -100, leisureThisYear: ['restaurantes'] } as GameState;
  const lines = happinessLines(s, 40000, 100000);
  expect(lines).toContainEqual({ label: 'Parcelas acima de 30% da renda', delta: -3 });
  expect(lines).toContainEqual({ label: 'Conta no negativo', delta: -5 });
  expect(lines).toContainEqual({ label: 'Restaurantes e saídas', delta: 2 });
});
it('saúde por idade e academia', () => {
  const s = { ...newGame('A', 'x', 1), age: 45, subscriptions: { academia: true, streaming: false, delivery: false, clube: false } };
  expect(healthLines(s, fixedRng([0.5])).lines).toEqual([{ label: 'Idade', delta: -4 }, { label: 'Academia', delta: 3 }]);
});
it('gasto médico com saúde baixa', () => {
  expect(healthLines({ ...newGame('A', 'x', 1), health: 40 }, fixedRng([0.5])).medicalCost).toBe(900000);
});
it('chance de morte natural', () => {
  expect(naturalDeathChance(59, 50)).toBe(0);
  expect(naturalDeathChance(60, 50)).toBeCloseTo(0.01);
  expect(naturalDeathChance(68, 100)).toBeCloseTo(0.01);
});
```

- [ ] **Step 2:** `npm test -- wellbeing` → FAIL.
- [ ] **Step 3:** Preencher `config/wellbeing.ts` e implementar `engine/wellbeing.ts`.
- [ ] **Step 4:** `npm test -- wellbeing` → PASS.
- [ ] **Step 5: Commit** `feat(engine): felicidade e saúde com extrato`.

---

### Task 8: Ciclo do ano

**Files:**
- Create: `src/engine/year.ts`, `src/engine/year.test.ts`

**Interfaces:**
- Consumes: Tasks 2–7.
- Produces:
  - `startGame(name: string, avatar: string, seed: number): GameState` = `openYear(newGame(...))`.
  - `openYear(s: GameState): GameState` — usa `rngFrom(s.rngState)` e grava o novo `rngState`. Ordem:
    1. se `year > 1`: `priceIndex *= 1 + IPCA_FIXO`;
    2. sorteia `demand = uniform(0.9, 1.1)`;
    3. zera `currentYear` e `leisureThisYear`;
    4. lança `annualNetIncome` (positivo, se > 0);
    5. lança `annualCostLines`;
    6. dívidas: para cada uma sem carência, lança `'Parcela: <label>'` (−`annualPayment`), abate do principal `annualPayment − juros do ano` e decrementa `yearsLeft` (remove ao chegar a 0);
    7. FIES: se o estudo atual é particular com FIES, a mensalidade do ano soma ao `principal` da dívida `fies` (cria a dívida se não existir, `carencia: true`) em vez de sair da conta;
    8. assinaturas ativas já estão em `annualCostLines`;
    9. aplica tudo em `cash`;
    10. log `Ano <year>: <age> anos.` (só quando `year > 1`; no ano 1 vale o log de `newGame`).
  - `endYear(s: GameState): GameState` — se `gameOver`, devolve `s` inalterado. Usa o rng do estado. Ordem (spec 6.4, recorte do Plano 1):
    1. **Saúde:** `healthLines`; debita `medicalCost` (`'Gastos médicos'`); aplica e faz clamp.
    2. **Felicidade:** `happinessLines(s, parcelas do ano, renda do ano)`; aplica e faz clamp.
    3. **Juros da conta negativa:** se `cash < 0`, lança `'Juros do cheque especial'` = −round(−cash × compound(0,08, 12)).
    4. **Limite e venda forçada:** limite = round(0,5 × líquido mensal atual). Se `cash < −limite`, vende primeiro o carro (`'Venda forçada: carro'`) e depois a casa própria por 80% do valor (`'Venda forçada: casa'`; a moradia passa a ser aluguel econômico). Se ainda for `< −limite` → `gameOver { reason: 'falencia' }`.
    5. **Fim por saúde:** saúde ≤ 0 → `gameOver 'morte'`.
    6. **Esgotamento:** felicidade < 50 → `burnoutStreak++`; se ≥ 2 → `gameOver 'esgotamento'`; senão `burnoutPenalty = true` e log `Esgotamento: afastado do trabalho, salário −30% no próximo ano.`. Se felicidade ≥ 50 → `burnoutStreak = 0`, `burnoutPenalty = false`.
    7. **Carreira e estudo:** `resolveVestibular` (log `Passou no vestibular de <curso>.` ou `Não passou no vestibular de <curso>.`), `advanceStudy`, `advanceCareer`. FIES: ao se formar, a dívida `fies` sai da carência com `annualPayment = annuityPayment(principal, 0,034, 10)` e `yearsLeft = 10`.
    8. **Carro** deprecia; **streaks** = `nextStreaks`.
    9. **Morte natural:** `chance(naturalDeathChance(age, health))` → `gameOver 'morte'`.
    10. **Relatório:** `lastReport = { age, money: currentYear + lançamentos do fechamento, happiness, health, events: textos do log deste fechamento }`; `peakNetWorth = max(peak, netWorth)`.
    11. Se não acabou: `age++`, `year++`, `openYear`. Se acabou: log `Fim: <motivo> aos <age> anos.`.
  - `annualDebtPayments(s): Cents` (soma das parcelas fora da carência) — exportada para a prévia da UI.

- [ ] **Step 1: Escrever os testes que falham**

```ts
it('primeiro ano aos 18 sem renda não gera dívida', () => {
  const s = startGame('Ana', '👩', 99);
  expect(s.cash).toBe(0);                 // os pais cobrem tudo
  expect(s.currentYear).toEqual([]);
  expect(endYear(s).gameOver).toBeNull();
});
it('fim do ano avança idade e gera relatório', () => {
  const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000) });
  expect(s.age).toBe(19); expect(s.year).toBe(2);
  expect(s.lastReport!.age).toBe(18);
  expect(s.lastReport!.happiness).toContainEqual({ label: 'Sem lazer no ano', delta: -5 });
  expect(s.priceIndex).toBeCloseTo(1.045);
});
it('conta negativa dentro de limite zero leva à falência sem bens', () => {
  const s = endYear({ ...startGame('Ana', '👩', 99), cash: -brl(1000) });   // sem renda, sem bens
  expect(s.gameOver).toEqual({ reason: 'falencia', age: 18 });
});
it('venda forçada do carro evita falência', () => {
  const base = startGame('Ana', '👩', 99);
  const s = endYear({ ...base, cash: -brl(10000), car: { tier: 'popular', value: 7500000 } });
  expect(s.gameOver).toBeNull(); expect(s.car).toBeNull();
  expect(s.lastReport!.money).toContainEqual({ label: 'Venda forçada: carro', amount: 7500000 });
});
it('dois anos seguidos de esgotamento encerram o jogo', () => {
  const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40, burnoutStreak: 1 });
  expect(s.gameOver?.reason).toBe('esgotamento');
});
it('endYear é idempotente após gameOver', () => {
  const over = { ...startGame('A', 'x', 1), gameOver: { reason: 'morte', age: 80 } } as GameState;
  expect(endYear(over)).toBe(over);
});
it('mesma semente, mesmo resultado', () => {
  const a = endYear({ ...startGame('A', 'x', 5), cash: brl(5000) });
  const b = endYear({ ...startGame('A', 'x', 5), cash: brl(5000) });
  expect(a).toEqual(b);
});
it('FIES entra na carência e não sai da conta', () => {
  const study = { courseId: 'computacao', mode: 'particular', fies: true, partTime: false, yearsDone: 0, yearsTotal: 4 } as const;
  const s = openYear({ ...newGame('A', 'x', 1), year: 2, career: { ...newGame('A', 'x', 1).career, study } } as GameState);
  expect(s.debts[0]).toMatchObject({ kind: 'fies', carencia: true, principal: Math.round(150000 * 12 * 1.045) });
});
```

- [ ] **Step 2:** `npm test -- year` → FAIL.
- [ ] **Step 3:** Implementar `engine/year.ts` seguindo a ordem acima. O limite de crédito usa `salarioLiquidoMensal(monthlyGross)` do estado atual (0 sem emprego).
- [ ] **Step 4:** `npm test -- year` → PASS; `npm test` inteiro → PASS.
- [ ] **Step 5: Commit** `feat(engine): ciclo do ano com falência, esgotamento e morte`.

---

### Task 9: Ações do jogador

**Files:**
- Create: `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- Consumes: Tasks 5–8.
- Produces:

```ts
export type Action =
  | { type: 'END_YEAR' }
  | { type: 'TAKE_JOB'; career: CareerId }            // sem_formacao, influenciador ou carreira já formada
  | { type: 'QUIT_JOB' }
  | { type: 'TAKE_VESTIBULAR'; course: Exclude<CourseId, 'bootcamp'>; cursinho: boolean; partTime: boolean }
  | { type: 'ENROLL_PRIVATE'; course: CourseId; fies: boolean; partTime: boolean }
  | { type: 'BUY_QUALIFICATION'; id: QualificationId }
  | { type: 'BUY_INFLUENCER_GEAR' }
  | { type: 'SET_HOUSING'; housing: { kind: 'pais' } | { kind: 'aluguel'; tier: Tier4 } }
  | { type: 'BUY_HOUSE'; tier: Tier4 }
  | { type: 'BUY_CAR'; tier: CarTier }
  | { type: 'SELL_CAR' }
  | { type: 'DO_LEISURE'; id: LeisureId }
  | { type: 'TOGGLE_SUBSCRIPTION'; id: SubscriptionId };
export function applyAction(s: GameState, a: Action): Result;   // Result da Task 6
```

Regras de validação (mensagens exatas):
- Qualquer ação com `gameOver` → `'O jogo terminou.'`
- `TAKE_JOB` numa carreira que exige formação não concluída → `'Você precisa se formar antes.'`; durante estudo integral → `'Você está estudando em tempo integral.'`; aceitar emprego troca a carreira e zera a experiência se a carreira mudar.
- `TAKE_VESTIBULAR` / `ENROLL_PRIVATE` com estudo em andamento ou pendente → `'Você já tem um curso em andamento.'`; `partTime` em medicina ou bootcamp → `'Este curso não permite estudar e trabalhar.'`; FIES no bootcamp → `'O FIES não financia este curso.'`; cursinho e bootcamp cobram na hora (saldo insuficiente → `'Saldo insuficiente.'`). A matrícula particular cria `pendingStudy` (começa no ano seguinte).
- `BUY_QUALIFICATION` sem carreira em tempo integral → `'Você precisa estar trabalhando na sua carreira.'`; o bônus é sorteado com o rng do estado (o `rngState` é atualizado); curso online aplica na hora, pós e MBA entram em `qualificationsInProgress`.
- `BUY_INFLUENCER_GEAR` acima do máximo → `'Equipamento já está no máximo.'`.
- **Saldo** (Review Focus 1): toda ação que cobra na hora — cursinho, bootcamp, qualificação, equipamento, compras, lazer, assinatura — recusa com `'Saldo insuficiente.'` se `cash < custo`, sem alterar nada. A matrícula particular não cobra na hora (a mensalidade sai na abertura do ano), então não é recusada por saldo.
- `TAKE_VESTIBULAR` com vestibular já marcado no ano → `'Você já vai prestar vestibular este ano.'`.
- `END_YEAR` → `endYear`.

- [ ] **Step 1: Escrever os testes que falham**

```ts
it('rejeita qualquer ação após gameOver', () => {
  const s = { ...startGame('A', 'x', 1), gameOver: { reason: 'morte', age: 80 } } as GameState;
  expect(applyAction(s, { type: 'END_YEAR' })).toEqual({ ok: false, error: 'O jogo terminou.' });
  expect(applyAction(s, { type: 'BUY_CAR', tier: 'popular' })).toEqual({ ok: false, error: 'O jogo terminou.' });
});
it('rejeita compra sem saldo', () => {
  expect(applyAction(startGame('A', 'x', 1), { type: 'DO_LEISURE', id: 'viagem_internacional' })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
});
it('rejeita cursinho e bootcamp sem saldo, e vestibular duplicado', () => {
  const s = startGame('A', 'x', 1);
  expect(applyAction(s, { type: 'TAKE_VESTIBULAR', course: 'licenciatura', cursinho: true, partTime: false })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  expect(applyAction(s, { type: 'ENROLL_PRIVATE', course: 'bootcamp', fies: false, partTime: false })).toEqual({ ok: false, error: 'Saldo insuficiente.' });
  const r = applyAction(s, { type: 'TAKE_VESTIBULAR', course: 'licenciatura', cursinho: false, partTime: false }); if (!r.ok) throw 0;
  expect(applyAction(r.state, { type: 'TAKE_VESTIBULAR', course: 'computacao', cursinho: false, partTime: false })).toEqual({ ok: false, error: 'Você já vai prestar vestibular este ano.' });
});
it('não aceita emprego de professor sem formação', () => {
  expect(applyAction(startGame('A', 'x', 1), { type: 'TAKE_JOB', career: 'professor' })).toEqual({ ok: false, error: 'Você precisa se formar antes.' });
});
it('emprego sem formação gera salário no ano seguinte', () => {
  const r = applyAction(startGame('A', 'x', 1), { type: 'TAKE_JOB', career: 'sem_formacao' }); if (!r.ok) throw 0;
  const next = applyAction({ ...r.state, cash: brl(5000) }, { type: 'END_YEAR' }); if (!next.ok) throw 0;
  expect(next.state.currentYear[0].label).toBe('Salário líquido (Sem formação)');
  expect(next.state.currentYear[0].amount).toBeGreaterThan(0);
});
it('medicina não permite meio período', () => {
  expect(applyAction(startGame('A', 'x', 1), { type: 'TAKE_VESTIBULAR', course: 'medicina', cursinho: false, partTime: true }))
    .toEqual({ ok: false, error: 'Este curso não permite estudar e trabalhar.' });
});
it('matrícula particular começa no ano seguinte', () => {
  const r = applyAction(startGame('A', 'x', 1), { type: 'ENROLL_PRIVATE', course: 'licenciatura', fies: true, partTime: false }); if (!r.ok) throw 0;
  expect(r.state.career.pendingStudy).toMatchObject({ courseId: 'licenciatura', mode: 'particular', fies: true, yearsTotal: 4 });
});
```

- [ ] **Step 2:** `npm test -- actions` → FAIL.
- [ ] **Step 3:** Implementar `applyAction` delegando para `careers.ts`, `lifestyle.ts` e `year.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(engine): ações do jogador com validação`.

---

### Task 10: Salvamento e rankings

**Files:**
- Create: `src/storage/save.ts`, `src/storage/save.test.ts`, `src/storage/rankings.ts`, `src/storage/rankings.test.ts`

**Interfaces:**
- Consumes: `GameState`, `netWorth`.
- Produces:
  - `SAVE_KEY = 'lifemoney.save.v1'`; `saveGame(s: GameState): void`; `loadGame(): GameState | null` (null se ausente, se o JSON for inválido, se `version !== 1` ou se faltar a forma mínima: `age`, `cash`, `happiness`, `health` e `rngState` numéricos, `player`, `career`, `housing`, `subscriptions` objetos, `log` e `currentYear` arrays); `clearGame(): void`.
  - `RANKINGS_KEY = 'lifemoney.rankings.v1'`
  - `interface RankingEntry { id: string; name: string; avatar: string; career: CareerId; yearsLived: number; finalAge: number; peakNetWorth: Cents; fiAge: number | null; reason: GameOverReason; date: string }`
  - `entryFromGame(s: GameState, date: Date): RankingEntry` — `career` = `s.career.current ?? 'sem_formacao'`; `yearsLived = finalAge − 18`; `id` = `date.toISOString()`.
  - `addEntry(e: RankingEntry): void` (guarda no máximo 200, os mais recentes); `loadEntries(): RankingEntry[]` (lista vazia se inválido).
  - `rankByCareer(es, career): RankingEntry[]` — `yearsLived` desc, desempate por `peakNetWorth` desc, top 10.
  - `rankByPeak(es)` — `peakNetWorth` desc, top 10.
  - `rankByFi(es)` — só `fiAge !== null`, `fiAge` asc, top 10.
  - `history(es)` — 20 mais recentes por `date` desc.

- [ ] **Step 1: Escrever os testes que falham**

```ts
beforeEach(() => localStorage.clear());
it('save/load preserva rngState e o resultado do fim do ano', () => {
  const s = startGame('Ana', '👩', 77);
  saveGame(s);
  const loaded = loadGame()!;
  expect(loaded).toEqual(s);
  expect(endYear(loaded)).toEqual(endYear(s));
});
it('loadGame retorna null para JSON inválido e versão diferente', () => {
  localStorage.setItem(SAVE_KEY, '{quebrado'); expect(loadGame()).toBeNull();
  localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 99 })); expect(loadGame()).toBeNull();
  localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1 })); expect(loadGame()).toBeNull();
});
const e = (o: Partial<RankingEntry>): RankingEntry => ({ id: Math.random().toString(), name: 'X', avatar: 'x', career: 'professor', yearsLived: 10, finalAge: 28, peakNetWorth: 0, fiAge: null, reason: 'morte', date: '2026-01-01T00:00:00.000Z', ...o });
it('rankings', () => {
  const es = [e({ name: 'A', yearsLived: 50, peakNetWorth: 10 }), e({ name: 'B', yearsLived: 60 }), e({ name: 'C', career: 'medico', yearsLived: 70, peakNetWorth: 999 }), e({ name: 'D', fiAge: 40 }), e({ name: 'E', fiAge: 35 })];
  expect(rankByCareer(es, 'professor').map(x => x.name)).toEqual(['B', 'A', 'D', 'E']);
  expect(rankByPeak(es)[0].name).toBe('C');
  expect(rankByFi(es).map(x => x.name)).toEqual(['E', 'D']);
});
it('entryFromGame', () => {
  const s = { ...startGame('Ana', '👩', 1), age: 70, peakNetWorth: 500, gameOver: { reason: 'morte', age: 70 } } as GameState;
  expect(entryFromGame(s, new Date('2026-11-29T00:00:00Z'))).toMatchObject({ career: 'sem_formacao', yearsLived: 52, finalAge: 70, peakNetWorth: 500 });
});
```

(D e E empatam em `yearsLived` e `peakNetWorth`: em empate total, a ordem de entrada é mantida, com ordenação estável.)

- [ ] **Step 2:** `npm test -- storage` → FAIL.
- [ ] **Step 3:** Implementar `save.ts` e `rankings.ts` (try/catch em todo `JSON.parse`).
- [ ] **Step 4:** `npm test -- storage` → PASS.
- [ ] **Step 5: Commit** `feat(storage): salvamento local e rankings`.

---

### Task 11: Estrutura da interface, painel fixo e abas

**Files:**
- Create: `src/ui/styles.css`, `src/ui/GameContext.tsx`, `src/ui/components/Money.tsx`, `src/ui/components/Painel.tsx`, `src/ui/components/TabBar.tsx`, `src/ui/components/Card.tsx`, `src/ui/components/Modal.tsx`, `src/ui/components/Painel.test.tsx`
- Modify: `src/ui/App.tsx`, `src/main.tsx`

**Interfaces:**
- Consumes: `applyAction`, `Action`, `GameState`, `saveGame`, `loadGame`, `netWorth`, `monthlyGross`, `salarioLiquidoMensal`.
- Produces:
  - `GameProvider` + `useGame(): { state: GameState | null; dispatch(a: Action): string | null; startNewGame(name: string, avatar: string): void; abandon(): void }` — `startNewGame` chama `startGame(name, avatar, newSeed())` e salva; `abandon` limpa o save e volta `state` para null. `App` envolve todo o conteúdo em `<GameProvider>` (que carrega o save com `loadGame()` se não receber `initialState`); `main.tsx` só renderiza `<App />`. `dispatch` devolve a mensagem de erro (ou null) e salva após cada ação bem-sucedida. A UI mostra o erro num aviso temporário.
  - `<Money value={cents} />` — `formatBRL`, classe `pos` (verde) ou `neg` (vermelho), fonte tabular.
  - `yearSummary(s: GameState): { incomeYear: Cents; expensesYear: Cents; surplusYear: Cents; monthlyNet: Cents; monthlyExpenses: Cents }` (em `GameContext.tsx` ou `src/ui/summary.ts`) — calculado a partir de `s.currentYear`: entradas = soma dos positivos; despesas = soma dos negativos (em módulo); sobra = entradas − despesas; mensais = anuais ÷ 12 arredondado.
  - `<Painel />` — topo fixo (spec 6.2): `Ano N · X anos`; Patrimônio (`netWorth`); Conta (`cash`); 😊 Felicidade; ❤️ Saúde; `Renda R$ x/mês · Despesas R$ y/mês` (renderizado como **um único nó de texto**, montado com `formatBRL`); rótulo `Sobra do ano:` seguido de `<Money>`. Cada número abre um `Modal` com as linhas do `currentYear` relacionadas.
  - `<TabBar tab onChange />` — abas com ícone **e** texto: `🏠 Resumo`, `🧭 Vida` (Banco, Investir e Eventos entram nos Planos 2, 3 e 5).
  - Tema: fundo escuro em gradiente urbano (CSS, sem imagens), cartões claros arredondados (raio 20px), destaque amarelo `#FFC83D`, verde `#1F9D6B` para entradas, vermelho `#D64545` para saídas, fonte do sistema com `font-variant-numeric: tabular-nums`.

- [ ] **Step 1: Escrever os testes que falham** em `Painel.test.tsx`, renderizando `Painel` dentro de um provider de teste com um estado em que `currentYear = [{label:'Salário líquido (Professor)', amount: 5278520}, {label:'Aluguel', amount:-1440000}]`, `cash = 1000000` (Patrimônio e Conta = R$ 10.000,00, diferente da sobra), idade 26, ano 9:

```tsx
expect(screen.getByText('Ano 9 · 26 anos')).toBeInTheDocument();
expect(screen.getByText('Sobra do ano:')).toBeInTheDocument();
expect(screen.getByText('R$ 38.385,20')).toBeInTheDocument();
expect(screen.getAllByText('R$ 10.000,00')).toHaveLength(2);
expect(screen.getByText(/Renda R\$ 4\.398,77\/mês/)).toBeInTheDocument();
```

- [ ] **Step 2:** `npm test -- Painel` → FAIL.
- [ ] **Step 3:** Implementar provider, componentes e CSS. `GameProvider` aceita uma prop opcional `initialState` (para os testes).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(ui): painel fixo, abas e tema`.

---

### Task 12: Tela Resumo, extrato do ano e fim de jogo

**Files:**
- Create: `src/ui/screens/Resumo.tsx`, `src/ui/screens/ExtratoAno.tsx`, `src/ui/screens/FimDeJogo.tsx`, `src/ui/screens/Resumo.test.tsx`, `src/ui/screens/FimDeJogo.test.tsx`

**Interfaces:**
- Consumes: `useGame`, `previewHappiness`, `annualDebtPayments`, `annualNetIncome` (para a prévia; a prévia usa a renda já lançada em `currentYear`), `entryFromGame`, `addEntry`.
- Produces:
  - `<Resumo />`:
    - **Diário da vida**: feed com os 30 registros mais recentes de `state.log`, do mais novo para o mais antigo, no formato `**<idade> anos** — <texto>`.
    - Cartão **"Prévia do fim do ano"**: felicidade prevista e saldo atual. Se a prévia for < 50, mostra o aviso `Sua felicidade vai ficar abaixo de 50. Faça algum lazer ou cuide das necessidades.`.
    - Botão grande amarelo **`Fim do ano (+1 ano)`**, que despacha `END_YEAR` e abre o `ExtratoAno`.
  - `<ExtratoAno report />` — modal com o título `Extrato dos <idade> anos` e 3 blocos (Dinheiro, Felicidade, Saúde), uma linha por item, entradas em verde e saídas em vermelho, total de cada bloco e a lista de acontecimentos.
  - `<FimDeJogo />` — aparece quando `state.gameOver`. Mostra o motivo em texto (`morte` → `Faleceu aos X anos.`, `falencia` → `Faliu aos X anos.`, `esgotamento` → `Esgotamento aos X anos.`), anos vividos, patrimônio máximo e carreira. Salva a entrada de ranking **uma única vez** (guarda o `id` em `sessionStorage` ou numa flag do provider) e tem os botões `Ver rankings` e `Novo jogo`.

- [ ] **Step 1: Escrever os testes que falham**

```tsx
it('Resumo mostra diário e botão de fim do ano', () => {
  renderWithGame(<Resumo />, startGame('Ana', '👩', 1));
  expect(screen.getByText(/Você fez 18 anos/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' })).toBeInTheDocument();
});
it('clicar em fim do ano abre o extrato', async () => {
  renderWithGame(<Resumo />, { ...startGame('Ana', '👩', 1), cash: brl(10000) });
  await userEvent.click(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' }));
  expect(screen.getByText('Extrato dos 18 anos')).toBeInTheDocument();
  expect(screen.getByText('Sem lazer no ano')).toBeInTheDocument();
});
it('FimDeJogo grava ranking uma vez', () => {
  localStorage.clear();
  const s = { ...startGame('Ana', '👩', 1), age: 70, gameOver: { reason: 'morte', age: 70 } } as GameState;
  const { rerender } = renderWithGame(<FimDeJogo />, s);
  rerender(<FimDeJogo />);
  expect(loadEntries()).toHaveLength(1);
  expect(screen.getByText('Faleceu aos 70 anos.')).toBeInTheDocument();
});
```

(`renderWithGame(ui, state)` é um helper de teste em `src/ui/testUtils.tsx`, criado nesta task. Ele chama `render(ui, { wrapper })` com um wrapper `GameProvider initialState={state}`, para que `rerender` mantenha o provider.)

- [ ] **Step 2:** `npm test -- screens` → FAIL.
- [ ] **Step 3:** Implementar as três telas e o helper.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(ui): resumo com diário, extrato do ano e fim de jogo`.

---

### Task 13: Tela Vida (carreira, estudo, moradia, transporte, lazer, assinaturas)

**Files:**
- Create: `src/ui/screens/Vida.tsx`, `src/ui/screens/Carreiras.tsx`, `src/ui/screens/Vida.test.tsx`

**Interfaces:**
- Consumes: `useGame`, configs de careers e lifestyle, `price`, `monthlyGross`, `vestibularChance`, `courseName`, `careerName`.
- Produces: `<Vida />` com seções empilhadas, cada uma com título, uma linha de explicação com números e um botão **(?)** que abre a regra completa num `Modal`:
  1. **Carreira e estudo** → abre `<Carreiras />`: um cartão por carreira (spec 6.1) com requisitos, anos, custo (com `price`), salário inicial e salário estimado em 10 anos (calculado com a mesma fórmula de `monthlyGross`, com experiência 10, demanda 1 e sem bônus). Botões conforme o estado: `Prestar vestibular` (com opções de cursinho e meio período), `Matricular na particular` (com FIES ou não), `Aceitar emprego: <nome da carreira>`. No topo, mostra o estudo atual (`2/4 anos de Licenciatura`) e o emprego atual (`Trabalhando como <nome da carreira>` ou `Sem emprego`).
  2. **Aprendizado** — qualificações com custo e faixa de aumento (`+3% a 6% no salário`).
  3. **Moradia** — opção atual em destaque; Morar com os pais (`R$ 0`, com o aviso `−10 de felicidade/ano a partir dos 25`); aluguel por classe (texto em um único nó: `Aluguel econômica · R$ 1.200,00/mês · −5 de felicidade/ano`); comprar casa à vista por classe (preço e `+N de felicidade/ano`).
  4. **Transporte** — carro atual (valor de hoje e custo anual) ou transporte público; comprar ou vender carro.
  5. **Lazer do ano** — os 3 lazeres como botões cujo nome acessível começa pelo nome do lazer (ex.: `Viagem internacional · R$ 25.000,00 · +10`); os já feitos aparecem marcados.
  6. **Assinaturas** — interruptor por item, com `R$ x/ano` e `+N felicidade/ano`.
  7. **Influenciador** (só quando é a carreira atual) — nível do equipamento, chance de viralizar em % e botão de comprar equipamento.

  Toda ação despacha via `useGame().dispatch`; o erro devolvido aparece num aviso.

- [ ] **Step 1: Escrever os testes que falham**

```tsx
it('mostra moradia atual e valores do aluguel', () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  expect(screen.getByText('Morando com os pais')).toBeInTheDocument();
  expect(screen.getByText(/R\$ 1\.200,00\/mês/)).toBeInTheDocument();
});
it('mostra erro de saldo ao tentar viajar sem dinheiro', async () => {
  renderWithGame(<Vida />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: /Viagem internacional/ }));
  expect(screen.getByText('Saldo insuficiente.')).toBeInTheDocument();
});
it('aceitar emprego sem formação', async () => {
  renderWithGame(<Carreiras />, startGame('Ana', '👩', 1));
  await userEvent.click(screen.getByRole('button', { name: 'Aceitar emprego: Sem formação' }));
  expect(screen.getByText(/Trabalhando como Sem formação/)).toBeInTheDocument();
});
```

- [ ] **Step 2:** `npm test -- Vida` → FAIL.
- [ ] **Step 3:** Implementar `Vida.tsx` e `Carreiras.tsx`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(ui): tela Vida e carreiras`.

---

### Task 14: Novo jogo, menu, rankings e verificação final

**Files:**
- Create: `src/ui/screens/NovoJogo.tsx`, `src/ui/screens/Menu.tsx`, `src/ui/screens/Rankings.tsx`, `src/ui/screens/Rankings.test.tsx`, `src/ui/screens/NovoJogo.test.tsx`
- Modify: `src/ui/App.tsx`, `src/ui/App.test.tsx`, `src/ui/components/Painel.tsx` (botão ☰)

**Interfaces:**
- Consumes: `useGame`, `loadEntries`, `rankByCareer`, `rankByPeak`, `rankByFi`, `history`, `newSeed`.
- Produces:
  - `App` decide a tela: sem jogo salvo → `NovoJogo`; jogo ativo → `Painel` + aba atual + `TabBar`; `gameOver` → `FimDeJogo`. Botão ☰ no painel abre `Menu`.
  - `<NovoJogo />` — campo com rótulo `Nome` (obrigatório, até 20 caracteres), escolha de avatar entre 8 emojis (`👩 👨 🧑 👩🏽 👨🏿 🧑🏻 👩🏼‍🦱 👨🏽‍🦱`) e o texto `Você começa com 18 anos, sem dinheiro, sem dívida e morando com os pais.`. O botão `Começar` chama `newGame(name, avatar)` com `newSeed()`.
  - `<Menu />` — `Novo jogo` (pede confirmação dentro do próprio modal, sem `window.confirm`), `Rankings`, `Fechar`.
  - `<Rankings onClose: () => void />` — 3 abas: **Por profissão** (seletor com as 5 carreiras; colunas: posição, avatar e nome, anos vividos, idade final), **Maior patrimônio** (nome, carreira, patrimônio máximo), **Independência** (nome, idade; texto vazio: `Ninguém atingiu a independência financeira ainda.`). Mais a lista **Últimas partidas**.

- [ ] **Step 1: Escrever os testes que falham**

```tsx
it('App sem save mostra criação de personagem', () => {
  localStorage.clear(); render(<App />);
  expect(screen.getByText(/Você começa com 18 anos/)).toBeInTheDocument();
});
it('criar personagem leva ao Resumo', async () => {
  localStorage.clear(); render(<App />);
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
  await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
  expect(screen.getByText('Ano 1 · 18 anos')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fim do ano (+1 ano)' })).toBeInTheDocument();
});
it('Rankings vazios mostram mensagem', async () => {
  localStorage.clear(); render(<Rankings onClose={() => {}} />);
  await userEvent.click(screen.getByRole('tab', { name: 'Independência' }));
  expect(screen.getByText('Ninguém atingiu a independência financeira ainda.', { exact: false })).toBeInTheDocument();
});
```

(Substituir o teste da Task 1 por estes; o título `Life Money` continua no topo da tela `NovoJogo`.)

- [ ] **Step 2:** `npm test -- screens App` → FAIL.
- [ ] **Step 3:** Implementar as telas e o roteamento.
- [ ] **Step 4:** `npm test` → PASS; `npm run build` → sem erros; `npx tsc --noEmit` → sem erros.
- [ ] **Step 5: Verificação manual** com `npm run dev`:
  - largura de 360px (DevTools): painel sem estouro com patrimônio de milhões e conta negativa;
  - jogar 5 anos (emprego sem formação, vestibular, lazer);
  - recarregar a página no meio do ano (o jogo continua igual);
  - forçar um fim de jogo e ver o ranking.

  Anotar o resultado no relatório da task.
- [ ] **Step 6: Commit** `feat(ui): criação de personagem, menu e rankings`.
