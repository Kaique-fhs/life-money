# Life Money — Plano 2: Banco — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Banco completo: conta que pode ir até o limite do cheque especial em qualquer compra, cartão de crédito com fatura e rotativo, aumentos aleatórios de limite e mudança de juros, empréstimo pessoal com quitação antecipada, financiamento imobiliário SAC, aba Banco e prévia de fim de ano que já conta os juros.

**Architecture:** Novo módulo puro `src/engine/bank.ts` concentra limites, pagamento (conta ou cartão), fechamento bancário, venda forçada, projeção do fechamento e eventos do banco; `year.ts` passa a chamá-lo. Empréstimos e financiamento ficam em `src/engine/loans.ts` sobre o tipo `Debt` já existente (FIES). A UI ganha a aba Banco e a escolha "pagar com conta/cartão" na aba Vida.

**Tech Stack:** o mesmo do Plano 1 (Vite 8, React, TypeScript, Vitest + Testing Library, oxlint). Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-11-29-life-money-design.md` — leia 6.4 (ciclo do ano e "tempo dentro do ano"), 6.7 (estresse financeiro) e 6.8 (banco) antes de cada task.

### Fora deste plano (com motivo)

- **Garantias** (investimentos bloqueados que aumentam o limite em até 70%): dependem dos investimentos, que nascem no Plano 3. O Plano 3 implementa.
- **Juros do cheque especial acompanhando a Selic** e Selic variável: Plano 3 (economia). Aqui a Selic é a constante `SELIC_FIXA`.
- Ordem completa de venda forçada (garantias, renda fixa, ouro...): Plano 3. Aqui só existem carro e casa.

## Global Constraints

- Interface inteira em português do Brasil. Valores em R$ formatados em pt-BR: `R$ 1.234,56`, com espaço normal (não NBSP), e negativos como `-R$ 1.234,56`.
- Dinheiro é **sempre inteiro em centavos** (`Cents`) no motor e nos testes. A conversão para texto só acontece em `formatBRL`; percentuais só em `formatPct`.
- O motor (`src/engine`, `src/config`) não importa React nem acessa `window`, `localStorage` ou `Math.random`. Toda aleatoriedade passa por `Rng`, e a ordem de consumo do rng já existente no fechamento não muda (sorteios novos vêm **depois** da morte natural).
- Todo número de balanceamento vive em `src/config/*.ts` como constante exportada, comentada como *valor inicial*.
- Preços e salários-base passam por `price(base, s)`; valores proporcionais a um bem (casa, carro) não passam.
- Nenhum texto de interface com número fixo que vem da configuração: "abaixo de 50" e "~152%" passam a vir de `FELICIDADE_MINIMA_ANO` e de `formatPct(compound(taxa, 12))`.
- Mobile-first: 360px até desktop; alvos de toque ≥ 44px; contraste AA (usar as classes de cor que já existem em `styles.css`).
- Nada de arte, nomes ou textos copiados do app das fotos nem do BitLife.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Ler `docs/agentes/REGRAS_DE_DESPACHO.md` se existir (hoje não existe).

## Review Focus

1. **Compra no cartão sem renda** (limite do cartão 0) ou acima do disponível: recusa com `Limite do cartão insuficiente.` sem mexer em nada. Teste na Task 2.
2. **Save do Plano 1 (version 1)** no navegador: o jogo continua, migrado para version 2, sem perder dados. Teste na Task 1.
3. **Juros que levam a conta além do limite**: a prévia avisa falência (ou venda forçada) antes de o jogador apertar "Fim do ano" — é o residual do Plano 1. Testes nas Tasks 3 e 6.
4. **Empréstimo inválido** (valor ≤ 0, não inteiro, acima do disponível, prazo fora de 1–5, sem renda): recusa com mensagem clara. Teste na Task 4.
5. **Venda forçada da casa financiada**: o produto da venda quita o financiamento antes de sobrar dinheiro, e a dívida some. Teste na Task 3.

---

## Estrutura de arquivos

- Create `src/config/bank.ts`: números do banco.
- Modify `src/config/economy.ts`: remove `CHEQUE_ESPECIAL_JUROS_MES` e `CHEQUE_ESPECIAL_LIMITE_FRACAO` (vão para `bank.ts`).
- Modify `src/engine/types.ts`, `src/engine/state.ts`, `src/storage/save.ts`: estado do banco, versão 2, migração.
- Modify `src/engine/money.ts`: `formatPct`.
- Create `src/engine/bank.ts` (+ `bank.test.ts`): limites, pagamento, fechamento, projeção, venda forçada, eventos.
- Create `src/engine/loans.ts` (+ `loans.test.ts`): parcela da dívida, empréstimo, financiamento, quitação.
- Modify `src/engine/year.ts`, `src/engine/actions.ts`, `src/engine/lifestyle.ts`, `src/engine/wellbeing.ts`, `src/config/wellbeing.ts`.
- Create `src/ui/screens/Banco.tsx` e `src/ui/screens/banco/{Conta,Cartao,Emprestimo,Financiamento,Dividas,Comparacao}.tsx` (+ `Banco.test.tsx`).
- Create `src/ui/screens/vida/pagamento.tsx` (contexto da forma de pagamento).
- Modify `src/ui/components/TabBar.tsx`, `src/ui/App.tsx`, `src/ui/components/Painel.tsx`, `src/ui/screens/Resumo.tsx`, `src/ui/screens/Vida.tsx`, seções de `src/ui/screens/vida/*` que compram.

---

### Task 1: Estado do banco, versão 2 e migração do save

**Files:**
- Create: `src/config/bank.ts`
- Modify: `src/config/economy.ts`, `src/engine/types.ts`, `src/engine/state.ts`, `src/engine/money.ts`, `src/storage/save.ts`, todo import de `CHEQUE_ESPECIAL_*` (hoje só `src/engine/year.ts`)
- Test: `src/engine/state.test.ts`, `src/engine/money.test.ts`, `src/storage/save.test.ts`

**Interfaces:**
- Produces:
  - `config/bank.ts` (todos *valor inicial*):
    - `SELIC_FIXA = 0.12` (o Plano 3 troca por Selic variável);
    - `CHEQUE_ESPECIAL_JUROS_MES = 0.08`; `CHEQUE_ESPECIAL_LIMITE_FRACAO = 0.5` (da renda líquida mensal);
    - `CARTAO_LIMITE_FATOR = 1` (× renda líquida mensal); `ROTATIVO_JUROS_MES = 0.12`;
    - `EVENTO_LIMITE_CHEQUE = { chance: 0.15, passo: 0.1, max: 1.5 }`;
    - `EVENTO_LIMITE_CARTAO = { chance: 0.2, passo: 0.25, max: 3 }`;
    - `EVENTO_JUROS_CHEQUE = { chance: 0.15, min: 0.06, max: 0.1 }`;
    - `EMPRESTIMO = { spread: 0.1, anosMin: 1, anosMax: 5, fracaoRendaMax: 0.5 }`;
    - `FINANCIAMENTO = { spread: 0.03, entradaMin: 0.2, anosMax: 30, fracaoRendaMax: 0.3 }`.
  - `types.ts`:
    - `export type PayMethod = 'conta' | 'cartao';`
    - `Debt` passa a `{ id: string; kind: 'fies' | 'pessoal' | 'imobiliario'; label: string; principal: Cents; annualRate: number; yearsLeft: number; annualPayment: Cents; carencia: boolean; system: 'price' | 'sac' }` (`annualPayment` só vale para `price`; em `sac` é 0).
    - `export interface BankState { overdraftRate: number; overdraftFraction: number; cardFactor: number; cardInvoice: Cents; cardLines: LedgerLine[]; revolving: Cents; nextDebtId: number }`
    - `GameState.version: 2` e novo campo `bank: BankState`.
  - `state.ts`: `newGame` cria `bank = { overdraftRate: CHEQUE_ESPECIAL_JUROS_MES, overdraftFraction: CHEQUE_ESPECIAL_LIMITE_FRACAO, cardFactor: CARTAO_LIMITE_FATOR, cardInvoice: 0, cardLines: [], revolving: 0, nextDebtId: 1 }`; o FIES criado em `year.ts` ganha `system: 'price'`. `netWorth` passa a subtrair `bank.cardInvoice + bank.revolving`.
  - `money.ts`: `formatPct(rate: number): string` — `Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })`, com NBSP trocado por espaço normal (mesma regra do `formatBRL`).
  - `save.ts`: `migrate(data: unknown): GameState | null` (exportada). Aceita version 2 válido como está; version 1 válido vira version 2 com `bank` padrão e `system: 'price'` em cada dívida; qualquer outra coisa → `null`. `loadGame` usa `migrate`. A chave `SAVE_KEY` não muda.

- [ ] **Step 1: Testes que falham**

```ts
// money.test.ts
it('formatPct formata em pt-BR com até 1 casa', () => {
  expect(formatPct(0.08)).toBe('8%');
  expect(formatPct(compound(0.08, 12))).toBe('151,8%');
  expect(formatPct(compound(0.12, 12))).toBe('289,6%');
});
// state.test.ts
it('novo jogo tem banco zerado, versão 2', () => {
  const s = newGame('A', 'x', 1);
  expect(s.version).toBe(2);
  expect(s.bank).toEqual({ overdraftRate: 0.08, overdraftFraction: 0.5, cardFactor: 1, cardInvoice: 0, cardLines: [], revolving: 0, nextDebtId: 1 });
});
it('netWorth desconta fatura e rotativo', () => {
  const s = { ...newGame('A', 'x', 1), cash: brl(1000) };
  expect(netWorth({ ...s, bank: { ...s.bank, cardInvoice: brl(300), revolving: brl(200) } })).toBe(brl(500));
});
// save.test.ts
it('migra save da versão 1 para a 2 sem perder dados', () => {
  const v2 = startGame('Ana', '👩', 7);
  const { bank: _bank, ...resto } = v2;
  const v1 = { ...resto, version: 1, debts: [{ id: 'fies', kind: 'fies', label: 'FIES', principal: 100, annualRate: 0.065, yearsLeft: 10, annualPayment: 0, carencia: true }] };
  const m = migrate(JSON.parse(JSON.stringify(v1)));
  expect(m?.version).toBe(2);
  expect(m?.bank.cardInvoice).toBe(0);
  expect(m?.debts[0].system).toBe('price');
  expect(m?.cash).toBe(v2.cash);
  expect(m?.rngState).toBe(v2.rngState);
});
it('migrate recusa versão desconhecida', () => {
  expect(migrate({ version: 3 })).toBeNull();
  expect(migrate({ version: 1 })).toBeNull();
});
```

- [ ] **Step 2:** `npx vitest run src/engine/money.test.ts src/engine/state.test.ts src/storage/save.test.ts` → FAIL.
- [ ] **Step 3:** Implemente as interfaces acima. Mova as duas constantes de cheque especial para `config/bank.ts` e corrija os imports. Atualize os fixtures de teste existentes que montam `GameState` ou `Debt` à mão para os campos novos (`version: 2`, `bank`, `system`).
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → tudo verde.
- [ ] **Step 5:** Commit `feat(banco): estado do banco, versão 2 do save e migração`.

---

### Task 2: Limites e pagamento com conta ou cartão

**Files:**
- Create: `src/engine/bank.ts`, `src/engine/bank.test.ts`
- Modify: `src/engine/year.ts` (remove `incomeOfYear`/`creditLimit`, que passam para `bank.ts`; `year.ts` reexporta os dois para não quebrar imports: `export { creditLimit, incomeOfYear } from './bank';`), `src/engine/actions.ts`, `src/engine/lifestyle.ts`, `src/engine/actions.test.ts`, `src/engine/lifestyle.test.ts`

**Interfaces:**
- Consumes: Task 1 (`BankState`, `PayMethod`, config).
- Produces (em `bank.ts`):
  - `incomeOfYear(s): Cents` — mesma regra de hoje (movida).
  - `creditLimit(s): Cents` = `Math.round(s.bank.overdraftFraction * incomeOfYear(s) / 12)`.
  - `cardLimit(s): Cents` = `Math.round(s.bank.cardFactor * incomeOfYear(s) / 12)`.
  - `cardAvailable(s): Cents` = `Math.max(0, cardLimit(s) - s.bank.cardInvoice - s.bank.revolving)`.
  - `accountAvailable(s): Cents` = `s.cash + creditLimit(s)`.
  - `pay(s, label: string, cost: Cents, method: PayMethod, patch?: Partial<GameState>): Result` —
    - `conta`: recusa `Saldo insuficiente.` se `cost > accountAvailable(s)`; senão debita `cash`, lança `{ label, amount: -cost }` em `currentYear` e aplica `patch`.
    - `cartao`: recusa `Limite do cartão insuficiente.` se `cost > cardAvailable(s)`; senão soma em `bank.cardInvoice`, lança `{ label, amount: -cost }` em `bank.cardLines` (não em `currentYear`) e aplica `patch`. `cash` não muda.
    - `patch` é aplicado **antes** dos campos de dinheiro (não pode sobrescrever `cash`/`bank`).
  - `export const cardLimitError = 'Limite do cartão insuficiente.'`
- `Action`: os tipos `DO_LEISURE`, `TOGGLE_SUBSCRIPTION` (ao ligar), `BUY_QUALIFICATION`, `BUY_INFLUENCER_GEAR`, `BUY_CAR`, `TAKE_VESTIBULAR` (cursinho) e `ENROLL_PRIVATE` (bootcamp) ganham `pay?: PayMethod` (padrão `'conta'`). `BUY_HOUSE` continua só conta, agora também até o limite do cheque especial.
- `buyCar` com carro antigo: a venda do antigo entra na conta antes; com cartão, só o preço novo vai à fatura e a venda do antigo entra na conta.
- O `charge` de `actions.ts` e o `post` de `lifestyle.ts` passam a usar `pay`, e **todos os pré-checks `s.cash < cost`** (hoje em `lifestyle.ts` buyHouse/doLeisure/toggleSubscription/buyCar e em `actions.ts` buyQualification) são removidos: a validação de saldo passa a ser só a de `pay`.
- Para não criar ciclo `lifestyle.ts` ↔ `bank.ts`: `Result` e `insufficientFunds` passam a ser definidos em `bank.ts`; `lifestyle.ts` os reexporta (`export { insufficientFunds, type Result } from './bank';`) para não quebrar imports. `bank.ts` não importa `lifestyle.ts`, `year.ts` nem `loans.ts`.
- Helper de teste compartilhado `src/engine/testFixtures.ts`: `comRenda(cash: Cents, rendaAnual: Cents = brl(60000)): GameState` = `startGame('Ana', '👩', 1)` com `cash` e `currentYear: [{ label: 'Salário líquido (CLT)', amount: rendaAnual }]`. Todos os testes deste plano (motor e UI) usam este helper. As funções públicas de `lifestyle.ts` ganham parâmetro final opcional `method: PayMethod = 'conta'`.

- [ ] **Step 1: Testes que falham** (`bank.test.ts`; `comRenda` de `testFixtures.ts`: renda mensal R$ 5.000)

```ts
it('limites saem da renda do ano', () => {
  const s = comRenda(0);
  expect(creditLimit(s)).toBe(brl(2500));
  expect(cardLimit(s)).toBe(brl(5000));
  expect(creditLimit(startGame('A', 'x', 1))).toBe(0);
});
it('conta pode ir até o limite do cheque especial', () => {
  const r = pay(comRenda(brl(100)), 'Lazer', brl(2600), 'conta');
  expect(r.ok && r.state.cash).toBe(-brl(2500));
  expect(pay(comRenda(brl(100)), 'Lazer', brl(2601), 'conta')).toEqual({ ok: false, error: 'Saldo insuficiente.' });
});
it('cartão vai para a fatura e não mexe na conta', () => {
  const r = pay(comRenda(brl(100)), 'Lazer: Viagem nacional', brl(3000), 'cartao');
  if (!r.ok) throw new Error();
  expect(r.state.cash).toBe(brl(100));
  expect(r.state.bank.cardInvoice).toBe(brl(3000));
  expect(r.state.bank.cardLines).toEqual([{ label: 'Lazer: Viagem nacional', amount: -brl(3000) }]);
  expect(r.state.currentYear).toHaveLength(1);
});
it('cartão recusa acima do disponível e sem renda', () => {
  const cheio = { ...comRenda(0), bank: { ...comRenda(0).bank, cardInvoice: brl(4000), revolving: brl(500) } };
  expect(pay(cheio, 'x', brl(501), 'cartao')).toEqual({ ok: false, error: 'Limite do cartão insuficiente.' });
  expect(pay(startGame('A', 'x', 1), 'x', 1, 'cartao')).toEqual({ ok: false, error: 'Limite do cartão insuficiente.' });
});
// actions.test.ts
it('lazer no cartão via ação', () => {
  const r = applyAction(comRenda(0), { type: 'DO_LEISURE', id: 'restaurantes', pay: 'cartao' });
  expect(r.ok && r.state.bank.cardInvoice).toBe(brl(2400));
});
```

Os testes antigos "rejeita compra sem saldo" continuam valendo (sem renda o limite é 0); ajuste os que montam saldo positivo menor que o custo **com renda** para o novo limite.

- [ ] **Step 2:** `npx vitest run src/engine` → FAIL nos novos.
- [ ] **Step 3:** Implemente `bank.ts` e troque as cobranças de `actions.ts` e `lifestyle.ts` por `pay`.
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(banco): conta até o limite do cheque especial e compras no cartão`.

---

### Task 3: Fechamento bancário, venda forçada, projeção e eventos do banco

**Files:**
- Modify: `src/engine/bank.ts`, `src/engine/bank.test.ts`, `src/engine/year.ts`, `src/engine/year.test.ts`, `src/engine/wellbeing.ts`, `src/config/wellbeing.ts`, `src/engine/wellbeing.test.ts`, `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces (em `bank.ts`):
  - `bankClose(s): { state: GameState; lines: LedgerLine[]; notes: string[] }` — sem rng, nesta ordem:
    1. juros do rotativo que **veio de anos anteriores**: `j = Math.round(revolving * compound(ROTATIVO_JUROS_MES, 12))`; `revolving += j`; nota `Juros do rotativo: R$ X.` (não mexe em `cash`);
    2. fatura: `pago = Math.min(cardInvoice, Math.max(0, cash))`; lança `'Fatura do cartão'` `-pago` (se > 0); `revolving += cardInvoice - pago`; nota `Fatura não paga virou rotativo: R$ X.` quando sobrar; zera `cardInvoice` e `cardLines`;
    3. juros do cheque especial se `cash < 0`: `'Juros do cheque especial'` `-Math.round(-cash * compound(s.bank.overdraftRate, 12))`;
    4. cartão estourado: se `revolving > cardLimit(s)`, o excedente sai da conta em `'Cartão estourado: excedente cobrado na conta'` e `revolving = cardLimit(s)`.
  - `forcedSale(s, limit: Cents): { state: GameState; lines: LedgerLine[]; bankrupt: boolean }` — enquanto `cash < -limit`: vende o carro (`'Venda forçada: carro'`, valor cheio), depois a casa (`'Venda forçada: casa'`, `Math.round(value * (1 - VENDA_FORCADA_DESCONTO_IMOVEL))`; se houver dívida `imobiliario`, lança `'Quitação do financiamento'` `-principal` e remove a dívida; moradia vira `{ kind: 'aluguel', tier: 'economica' }`). `bankrupt = cash < -limit` no fim.
  - `closingProjection(s): { cashAfter: Cents; limit: Cents; forcedSale: boolean; bankrupt: boolean; state: GameState }` — aplica `bankClose` e `forcedSale` sobre `s` (sem rng, sem gastos médicos); `cashAfter` é o saldo depois de `bankClose`; `forcedSale = cashAfter < -limit`; `state` é o estado depois dos dois passos (a prévia de felicidade usa esse estado).
  - `bankEvents(s, rng): { state: GameState; notes: string[] }` — três sorteios, nesta ordem, com `rng.chance`:
    - limite do cheque: `overdraftFraction = Math.min(max, fraction + passo)` (só se < max), nota `Seu limite do cheque especial aumentou para R$ X.` (X = `creditLimit` com a nova fração);
    - limite do cartão: igual com `cardFactor`, nota `Seu limite do cartão aumentou para R$ X.`;
    - juros: `overdraftRate = Math.round(rng.uniform(min, max) * 1000) / 1000`, nota `Seus juros do cheque especial mudaram para Y% ao mês.` (Y = `formatPct`).
- `year.ts` `endYear`, nova ordem: 1 saúde (sem mudança); 2 `bankClose` (lança as linhas e as notas no diário); 3 `forcedSale` com `creditLimit(s)`; falência se `bankrupt`; 4 felicidade (agora depois do banco); 5–8 como hoje; 9 morte natural; **10 novo: se não acabou, `bankEvents`** (notas no diário). O antigo passo de juros e venda forçada some.
- A regra "cartão estourado" é decisão deste plano (a spec não diz o que acontece quando o rotativo passa do limite): o excedente vira cobrança na conta, que pode levar a venda forçada e falência.
- `wellbeing.ts`: `ESTRESSE_ROTATIVO = -5` em `config/wellbeing.ts`; `happinessLines` adiciona `{ label: 'Rotativo do cartão', delta: ESTRESSE_ROTATIVO }` quando `s.bank.revolving > 0`.
- `Action` nova: `{ type: 'PAY_CARD' }` — paga da conta o máximo de `revolving` e depois de `cardInvoice` com `Math.max(0, cash)`, lançando `'Pagamento do cartão'`. Recusa `Nada a pagar no cartão.` se ambos 0 e `Saldo insuficiente.` se `cash <= 0`.

- [ ] **Step 1: Testes que falham**

```ts
// bank.test.ts
it('fatura sai da conta; o que falta vira rotativo sem juros no mesmo fechamento', () => {
  const s = { ...comRenda(brl(1000)), bank: { ...comRenda(0).bank, cardInvoice: brl(3000) } };
  const r = bankClose(s);
  expect(r.state.cash).toBe(0);
  expect(r.state.bank.revolving).toBe(brl(2000));
  expect(r.lines).toEqual([{ label: 'Fatura do cartão', amount: -brl(1000) }]);
});
it('rotativo de anos anteriores paga 12 meses de 12%', () => {
  const s = { ...comRenda(0), bank: { ...comRenda(0).bank, revolving: brl(1000) } };
  expect(bankClose(s).state.bank.revolving).toBe(brl(1000) + Math.round(brl(1000) * compound(0.12, 12)));
});
it('juros do cheque usam a taxa do banco do jogador', () => {
  const s = { ...comRenda(-brl(1000)), bank: { ...comRenda(0).bank, overdraftRate: 0.06 } };
  expect(bankClose(s).lines).toEqual([{ label: 'Juros do cheque especial', amount: -Math.round(brl(1000) * compound(0.06, 12)) }]);
});
it('cartão estourado cobra o excedente na conta', () => {
  const s = { ...comRenda(0), bank: { ...comRenda(0).bank, revolving: brl(5000) } };
  const r = bankClose(s); // 5000 + juros > limite 5000
  expect(r.state.bank.revolving).toBe(brl(5000));
  expect(r.lines[0].label).toBe('Cartão estourado: excedente cobrado na conta');
});
it('venda forçada da casa financiada quita o financiamento', () => {
  const casa = { kind: 'propria' as const, tier: 'padrao' as const, value: brl(450000) };
  const divida = { id: 'd1', kind: 'imobiliario' as const, label: 'Financiamento', principal: brl(300000), annualRate: 0.15, yearsLeft: 20, annualPayment: 0, carencia: false, system: 'sac' as const };
  const s = { ...comRenda(-brl(10000)), housing: casa, debts: [divida] };
  const r = forcedSale(s, brl(2500));
  expect(r.state.cash).toBe(-brl(10000) + brl(360000) - brl(300000));
  expect(r.state.debts).toEqual([]);
  expect(r.state.housing).toEqual({ kind: 'aluguel', tier: 'economica' });
  expect(r.bankrupt).toBe(false);
});
it('projeção conta os juros: -2.000 com limite 2.500 vira falência', () => {
  const p = closingProjection(comRenda(-brl(2000)));
  expect(p.cashAfter).toBe(-brl(2000) - Math.round(brl(2000) * compound(0.08, 12)));
  expect(p.forcedSale).toBe(true);
  expect(p.bankrupt).toBe(true);
});
it('eventos do banco com sorte total aumentam limites e mudam juros', () => {
  const r = bankEvents(comRenda(0), fixedRng([0, 0, 0, 0.25]));
  expect(r.state.bank.overdraftFraction).toBeCloseTo(0.6);
  expect(r.state.bank.cardFactor).toBe(1.25);
  expect(r.state.bank.overdraftRate).toBe(0.07);
  expect(r.notes).toHaveLength(3);
});
// year.test.ts
it('endYear paga a fatura e mantém o determinismo', () => { /* fatura de R$ 500 com conta positiva → linha 'Fatura do cartão' no lastReport.money; endYear(s) duas vezes com o mesmo s dá o mesmo resultado */ });
// wellbeing.test.ts
it('rotativo tira 5 de felicidade', () => { /* happinessLines com revolving > 0 contém { label: 'Rotativo do cartão', delta: -5 } */ });
```

- [ ] **Step 2:** `npx vitest run src/engine` → FAIL nos novos.
- [ ] **Step 3:** Implemente e religue o `endYear`. Ajuste testes antigos de `year.test.ts` que dependiam da ordem antiga (felicidade antes dos juros) só onde o valor muda, com comentário do motivo.
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(banco): fechamento com fatura, rotativo, juros, venda forçada, projeção e eventos do banco`.

---

### Task 4: Empréstimo pessoal, financiamento imobiliário e quitação

**Files:**
- Create: `src/engine/loans.ts`, `src/engine/loans.test.ts`
- Modify: `src/engine/year.ts` (laço de parcelas usa `paymentDue`; `annualDebtPayments` também), `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3 (`pay`, `incomeOfYear`, `BankState.nextDebtId`, `SELIC_FIXA`, `EMPRESTIMO`, `FINANCIAMENTO`).
- Ciclo de imports: `annualDebtPayments` **passa de `year.ts` para `loans.ts`** (soma `paymentDue`); `year.ts` reexporta (`export { annualDebtPayments } from './loans';`). `loans.ts` importa de `bank.ts`, nunca de `year.ts`.
- Mensagens com números montadas da config: `Prazo de ${EMPRESTIMO.anosMin} a ${EMPRESTIMO.anosMax} anos.`, `Prazo de 1 a ${FINANCIAMENTO.anosMax} anos.`, `Entrada mínima de ${formatPct(FINANCIAMENTO.entradaMin)}: R$ X.`, `Parcela acima de ${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda.` (os textos resultantes são os dos testes).
- Produces (em `loans.ts`):
  - `firstSacPayment(principal: Cents, rate: number, years: number): Cents` = `Math.round(principal / years) + Math.round(principal * rate)`; usado por `paymentDue`, `financeHouse` e pela UI (sem copiar a fórmula).
  - `paymentDue(d: Debt): Cents` — `price`: `d.annualPayment`; `sac`: `firstSacPayment(d.principal, d.annualRate, d.yearsLeft)`; dívida em carência: 0.
  - `loanRate(): number` = `SELIC_FIXA + EMPRESTIMO.spread`; `mortgageRate(): number` = `SELIC_FIXA + FINANCIAMENTO.spread`.
  - `maxLoan(s, years: number): Cents` — `folga = Math.round(EMPRESTIMO.fracaoRendaMax * incomeOfYear(s)) - annualDebtPayments(s)`; se `folga <= 0` → 0; senão `Math.floor(folga * (1 - (1 + r) ** -years) / r)`.
  - `takeLoan(s, amount: Cents, years: number): Result` — recusas, nesta ordem: `years` não inteiro ou fora de 1–5 → `Prazo de 1 a 5 anos.`; `amount` não inteiro ou ≤ 0 → `Valor inválido.`; `amount > maxLoan(s, years)` → `Valor acima do disponível: R$ X.`. Aceito: dívida `{ id: \`d${nextDebtId}\`, kind: 'pessoal', label: 'Empréstimo pessoal', principal: amount, annualRate: loanRate(), yearsLeft: years, annualPayment: annuityPayment(amount, loanRate(), years), carencia: false, system: 'price' }`, `nextDebtId + 1`, `cash += amount`, linha `'Empréstimo pessoal recebido'` `+amount`.
  - `financeHouse(s, tier: Tier4, downPayment: Cents, years: number): Result` — `valor = price(CASA_PRECO[tier], s)`; recusas: já tem casa própria → `Você já tem casa própria.`; `years` fora de 1–30 → `Prazo de 1 a 30 anos.`; `downPayment < Math.ceil(valor * entradaMin)` ou `> valor` ou não inteiro → `Entrada mínima de 20%: R$ X.`; `firstSacPayment(financiado, mortgageRate(), years)` `> Math.round(fracaoRendaMax × incomeOfYear(s))` → `Parcela acima de 30% da renda.`; entrada via `pay(..., 'conta')` (mensagem `Saldo insuficiente.`). Aceito: `housing = { kind: 'propria', tier, value: valor }`, linha `'Entrada: casa <tier>'`, dívida `kind: 'imobiliario'`, `label: 'Financiamento imobiliário'`, `system: 'sac'`, `annualPayment: 0`. Entrada igual ao valor da casa é compra à vista: não cria dívida.
  - `payOffDebt(s, id: string): Result` — dívida inexistente → `Dívida não encontrada.`; paga `principal` via `pay(..., 'conta')` com linha `'Quitação: <label>'` e remove a dívida (juros futuros não são cobrados: é a quitação antecipada da spec 6.8).
- `year.ts`: o laço de parcelas da abertura usa `paymentDue(d)` no lugar de `d.annualPayment`, sem mudar a fórmula de juros/principal; `annualDebtPayments` soma `paymentDue`.
- `Action` novas: `{ type: 'TAKE_LOAN'; amount: Cents; years: number }`, `{ type: 'FINANCE_HOUSE'; tier: Tier4; downPayment: Cents; years: number }`, `{ type: 'PAY_OFF_DEBT'; id: string }`.

- [ ] **Step 1: Testes que falham**

```ts
it('parcela SAC cai a cada ano', () => {
  const d = { id: 'd1', kind: 'imobiliario' as const, label: 'F', principal: brl(300000), annualRate: 0.15, yearsLeft: 30, annualPayment: 0, carencia: false, system: 'sac' as const };
  expect(paymentDue(d)).toBe(brl(10000) + brl(45000));
});
it('maxLoan: metade da renda anual menos parcelas, trazida a valor presente', () => {
  const r = 0.22;
  expect(maxLoan(comRenda(0), 1)).toBe(Math.floor(brl(30000) * (1 - (1 + r) ** -1) / r));
  expect(maxLoan(startGame('A', 'x', 1), 3)).toBe(0);
});
it('empréstimo entra na conta e a primeira parcela sai na abertura do ano seguinte', () => {
  const r = takeLoan(comRenda(0), brl(10000), 2);
  if (!r.ok) throw new Error();
  expect(r.state.cash).toBe(brl(10000));
  expect(r.state.debts[0]).toMatchObject({ kind: 'pessoal', annualPayment: annuityPayment(brl(10000), 0.22, 2), system: 'price', id: 'd1' });
  expect(r.state.bank.nextDebtId).toBe(2);
});
it('empréstimo inválido é recusado', () => {
  expect(takeLoan(comRenda(0), brl(100), 6)).toEqual({ ok: false, error: 'Prazo de 1 a 5 anos.' });
  expect(takeLoan(comRenda(0), 0, 2)).toEqual({ ok: false, error: 'Valor inválido.' });
  expect(takeLoan(comRenda(0), 10.5, 2)).toEqual({ ok: false, error: 'Valor inválido.' });
  expect(takeLoan(comRenda(0), brl(1000000), 2).ok).toBe(false);
});
it('financiamento: entrada mínima, limite de 30% e casa própria', () => {
  const rico = { ...comRenda(brl(200000)), currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(300000) }] };
  expect(financeHouse(rico, 'economica', brl(30000), 30)).toEqual({ ok: false, error: 'Entrada mínima de 20%: R$ 40.000,00.' });
  const r = financeHouse(rico, 'economica', brl(40000), 30);
  if (!r.ok) throw new Error();
  expect(r.state.housing).toEqual({ kind: 'propria', tier: 'economica', value: brl(200000) });
  expect(r.state.debts[0]).toMatchObject({ kind: 'imobiliario', principal: brl(160000), system: 'sac' });
  expect(financeHouse(comRenda(brl(200000)), 'luxo', brl(600000), 30)).toEqual({ ok: false, error: 'Parcela acima de 30% da renda.' });
});
it('quitação antecipada paga o saldo devedor e remove a dívida', () => { /* takeLoan, depois payOffDebt com cash suficiente: debts vazio, cash diminuiu exatamente o principal */ });
it('abertura do ano abate a parcela SAC', () => { /* openYear com dívida SAC de 300.000/30 anos a 15%: linha 'Parcela: Financiamento imobiliário' de -55.000 e principal 290.000 */ });
```

- [ ] **Step 2:** `npx vitest run src/engine` → FAIL.
- [ ] **Step 3:** Implemente `loans.ts`, ligue as ações e troque o uso de `annualPayment` em `year.ts`.
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(banco): empréstimo pessoal, financiamento SAC e quitação antecipada`.

---

### Task 5: Aba Banco

**Files:**
- Create: `src/ui/screens/Banco.tsx`, `src/ui/screens/banco/Conta.tsx`, `Cartao.tsx`, `Emprestimo.tsx`, `Financiamento.tsx`, `Dividas.tsx`, `Comparacao.tsx`, `src/ui/screens/Banco.test.tsx`
- Modify: `src/ui/components/TabBar.tsx` (`Tab = 'resumo' | 'vida' | 'banco'`, aba `🏦 Banco`), `src/ui/App.tsx`

**Interfaces:**
- Consumes: Tasks 2–4 (`creditLimit`, `cardLimit`, `cardAvailable`, `maxLoan`, `loanRate`, `mortgageRate`, `paymentDue`, ações `PAY_CARD`, `TAKE_LOAN`, `FINANCE_HOUSE`, `PAY_OFF_DEBT`), `Secao` de `ui/screens/vida/Secao.tsx`, `Money`, `formatBRL`, `formatPct`, `compound`.
- Cada seção usa `Secao` (título, resumo com números, regra no (?)):
  - **Conta e cheque especial:** saldo, limite (`creditLimit`), juros `formatPct(rate)` ao mês e `formatPct(compound(rate, 12))` ao ano; regra explica que pagar antes do "Fim do ano" evita os juros.
  - **Cartão de crédito:** limite, fatura do ano (com as linhas de `cardLines`), rotativo, disponível; botão `Pagar cartão` (`PAY_CARD`); regra: fatura fecha no fim do ano, o que não couber vira rotativo a `formatPct(ROTATIVO_JUROS_MES)` ao mês.
  - **Empréstimo pessoal:** campo `Valor (R$)` (input number, convertido com `brl`), prazo `select` de 1 a 5 anos, mostra taxa anual, parcela anual (`annuityPayment`) e `Disponível: R$ X` (`maxLoan`); botão `Pedir empréstimo`.
  - **Financiamento imobiliário:** `select` do tipo de casa (com preço), entrada em R$ (padrão 20% do preço), prazo `select` (5, 10, 15, 20, 25, 30), mostra a primeira parcela e o teto de 30% da renda; botão `Financiar`.
  - **Dívidas:** cada dívida com saldo devedor, parcela deste ano (`paymentDue`), anos restantes e botão `Quitar <label>` (`PAY_OFF_DEBT`); "Nenhuma dívida." quando vazio.
  - **Comparação de juros (ao ano):** rotativo, cheque especial, empréstimo pessoal, financiamento — cada um com `formatPct`, do mais caro para o mais barato.

- [ ] **Step 1: Testes que falham** (`Banco.test.tsx`, com `renderWithGame` e `comRenda`):
  - `mostra limite e juros anuais do cheque especial`: texto contém `R$ 2.500,00` e `151,8%`.
  - `pede empréstimo e a dívida aparece`: digita `1000` no campo `Valor (R$)`, escolhe 2 anos, clica `Pedir empréstimo` → aparece `Quitar Empréstimo pessoal`.
  - `recusa empréstimo acima do disponível` e mostra o aviso com `Valor acima do disponível`.
  - `comparação lista rotativo como o mais caro`: primeiro item da lista de comparação contém `Rotativo`.
  - `aba Banco abre pela barra`: em `App`, clicar `🏦 Banco` mostra `Conta e cheque especial`.
- [ ] **Step 2:** `npx vitest run src/ui` → FAIL.
- [ ] **Step 3:** Implemente as telas.
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint && npm run build` → verde.
- [ ] **Step 5:** Commit `feat(ui): aba Banco com conta, cartão, empréstimo, financiamento, dívidas e comparação de juros`.

---

### Task 6: Pagar com cartão na Vida, painel e prévia com juros

**Files:**
- Create: `src/ui/screens/vida/pagamento.tsx`
- Modify: `src/ui/screens/Vida.tsx`, `src/ui/screens/vida/{Lazer,Assinaturas,Aprendizado,Influenciador,Transporte,CartaoCurso,Moradia}.tsx` (as que compram; em `Moradia.tsx` o texto do limite vira `Limite do cheque especial neste ano: R$ X. Se, depois dos juros, a conta passar disso no fim do ano, o banco vende seus bens; se não bastar, é falência.`), `src/ui/components/Painel.tsx`, `src/ui/screens/Resumo.tsx`, `src/ui/screens/Resumo.test.tsx`, `src/ui/screens/Vida.test.tsx`, `src/ui/components/Painel.test.tsx`

**Interfaces:**
- Consumes: Tasks 2–3 (`closingProjection`, `cardAvailable`, `pay` nas ações).
- `pagamento.tsx`: `FormaPagamentoProvider` (estado `PayMethod`, padrão `'conta'`) e hook `useFormaPagamento(): { forma: PayMethod; setForma(f: PayMethod): void }`; componente `EscolhaPagamento` com dois botões `Pagar com conta` / `Pagar com cartão` (`aria-pressed`) e a linha `Cartão disponível: R$ X`. `Vida` envolve tudo no provider e mostra `EscolhaPagamento` no topo; as seções que compram mandam `pay: forma` nas ações da Task 2.
- `Painel`: o modal "Patrimônio" lista também `Fatura do cartão` (−) e `Rotativo do cartão` (−) quando > 0.
- `Resumo` (prévia), usando `p = closingProjection(state)`; a felicidade prevista passa a ser `previewHappiness(p.state, annualDebtPayments(state), incomeOfYear(state))` (enxerga rotativo e saldo depois dos juros):
  - `p.bankrupt` → `Risco de falência: com os juros, sua conta fecha o ano em ${formatBRL(p.cashAfter)}, além do limite de ${formatBRL(p.limit)}, e seus bens não cobrem a diferença. Pague dívidas, venda bens ou corte gastos antes de fechar o ano.`
  - senão `p.forcedSale` → `Venda forçada: com os juros, sua conta fecha o ano em ${formatBRL(p.cashAfter)}, além do limite de ${formatBRL(p.limit)}. O banco vai vender seu carro ou sua casa.`
  - senão `state.cash < 0` → `Conta negativa: você pagará juros do cheque especial (${formatPct(compound(state.bank.overdraftRate, 12))} ao ano).`
  - `state.bank.revolving > 0 || state.bank.cardInvoice > Math.max(0, state.cash)` → `Cartão: o que não for pago vira rotativo a ${formatPct(compound(ROTATIVO_JUROS_MES, 12))} ao ano.`
  - felicidade: `Sua felicidade vai ficar abaixo de ${FELICIDADE_MINIMA_ANO}. Faça algum lazer ou cuide das necessidades.`
  - A linha "Saldo atual" ganha `Saldo depois dos juros: <Money value={p.cashAfter} />`.

- [ ] **Step 1: Testes que falham**
  - `Resumo.test.tsx`: troque as constantes `AVISO_FALENCIA`/`AVISO_NEGATIVA` pelas novas frases e **mude o caso travado do Plano 1**: `comRenda(-brl(2000))` (limite R$ 2.500) agora mostra o aviso de falência com `-R$ 5.036,34`; `comRenda(-brl(500))` mostra só `Conta negativa ... (151,8% ao ano).`; com carro de R$ 75.000 e `comRenda(-brl(2000))` mostra `Venda forçada`.
  - `Vida.test.tsx`: `paga lazer com cartão`: com renda, clicar `Pagar com cartão` e depois o lazer → `Cartão disponível` diminui e a conta não muda.
  - `Painel.test.tsx`: `patrimônio lista fatura e rotativo`.
- [ ] **Step 2:** `npx vitest run src/ui` → FAIL.
- [ ] **Step 3:** Implemente.
- [ ] **Step 4:** `npx vitest run && npx tsc -b && npm run lint && npm run build` → verde.
- [ ] **Step 5:** Commit `feat(ui): pagar com cartão, patrimônio com cartão e prévia que conta os juros`.
