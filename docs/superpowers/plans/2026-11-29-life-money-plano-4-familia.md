# Life Money — Plano 4: Família — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Namoro, casamento com regime de bens (comunhão parcial ou separação), cônjuge com profissão e salário, filhos com custo por faixa de idade e escolha de escola/faculdade, divórcio com partilha e pensão, eventos da velhice com os filhos e a seção Família na aba Vida.

**Architecture:** Novo módulo puro `src/engine/family.ts` (custos, ações e eventos da família) e config `src/config/family.ts`. Os custos da família entram em `annualCostLines` (assim a meta de independência do ADR-001 já os inclui). Os sorteios da família usam o **rng principal, depois de `bankEvents`** (e antes de `advanceEconomy`, que usa o outro fluxo): a ordem dos sorteios que já existem não muda.

**Tech Stack:** o mesmo dos planos anteriores. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-11-29-life-money-design.md` — leia 6.7 (felicidade da família) e 6.10 antes de cada task. ADR em vigor: `docs/ams/adr/ADR-001-...md` (meta de independência = despesa de aposentado).

### Fora deste plano

- Plano de saúde cobrindo filhos e "filho doente": Plano 5 (seguros e imprevistos).
- Cônjuge com carteira própria: a spec diz que não existe (comunhão = um orçamento só; separação = contribuição fixa).

## Global Constraints

- Interface inteira em português do Brasil. Valores em R$ formatados em pt-BR: `R$ 1.234,56`, com espaço normal (não NBSP), e negativos como `-R$ 1.234,56`.
- Dinheiro é **sempre inteiro em centavos** (`Cents`) no motor e nos testes; texto só por `formatBRL`/`formatPct`.
- Motor (`src/engine`, `src/config`) sem React, `window`, `localStorage` ou `Math.random`. Sorteios novos usam o rng principal **só depois de `bankEvents`** no `endYear`; a ordem dos sorteios existentes não muda. Ações do jogador que sorteiam (nenhuma neste plano) seriam proibidas.
- Todo número de balanceamento em `src/config/*.ts`, comentado como *valor inicial*. Texto de UI sem número fixo vindo da config.
- Nomes de pessoas fictícios e comuns no Brasil (lista da Task 1); nada copiado do app das fotos nem do BitLife.
- Mobile-first: 360px até desktop; alvos ≥ 44px; contraste AA.
- Testes descritos em prosa são escritos com asserções reais nos valores citados.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Helper de testes: `comRenda(cash, rendaAnual = brl(60000))` de `src/engine/testFixtures.ts`.

## Review Focus

1. **Save do Plano 3 (version 3)**: continua, migrado para version 4 com família vazia. Teste na Task 1.
2. **Cônjuge na comunhão conta nos limites** (cheque especial, cartão, 30% do financiamento, 50% do empréstimo) e na renda do ano; na separação, não. Teste na Task 1.
3. **Divórcio na comunhão**: partilha da metade do que foi ganho no casamento, nunca da metade de um patrimônio negativo; pensão de 20% da renda enquanto houver filho menor de 22 anos. Teste na Task 2.
4. **Filho que faz 22 anos** sai de casa e para de custar; pensão termina quando o último filho sai. Teste na Task 3.
5. **Ações de família inválidas** (pedir casamento sem namoro ou antes de 1 ano, ter filho sem casar, escola em filho inexistente): recusa com mensagem clara. Testes nas Tasks 2 e 3.

---

## Estrutura de arquivos

- Create `src/config/family.ts`, `src/engine/family.ts`, `src/engine/family.test.ts`.
- Modify `src/engine/types.ts`, `state.ts`, `lifestyle.ts` (`annualCostLines`), `bank.ts` (`incomeOfYear`), `wellbeing.ts`, `year.ts`, `actions.ts`, `src/storage/save.ts`.
- Create `src/ui/screens/vida/Familia.tsx` (+ teste). Modify `src/ui/screens/Vida.tsx`, `src/ui/screens/FimDeJogo.tsx`.

---

### Task 1: Estado da família, custos e renda do cônjuge

**Files:**
- Create: `src/config/family.ts`, `src/engine/family.ts`, `src/engine/family.test.ts`
- Modify: `src/engine/types.ts`, `src/engine/state.ts`, `src/engine/lifestyle.ts`, `src/engine/bank.ts`, `src/engine/year.ts` (`openYear`), `src/storage/save.ts`, `src/storage/save.test.ts` (as asserções `version` 3 → 4 e o caso de versão desconhecida passam para 5), `src/engine/state.test.ts`

**Interfaces:**
- `config/family.ts` (valores iniciais, centavos):
  - `PROFISSOES_PARCEIRO: { nome: string; mensal: Cents }[] = [{ nome: 'enfermeira(o)', mensal: 450000 }, { nome: 'vendedor(a)', mensal: 280000 }, { nome: 'engenheira(o)', mensal: 950000 }, { nome: 'professor(a)', mensal: 400000 }, { nome: 'autônoma(o)', mensal: 350000 }, { nome: 'analista', mensal: 650000 }]` (salário líquido mensal a preços iniciais);
  - `NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Paula', 'Rafael', 'Sofia', 'Tiago']`;
  - `NAMORO_CUSTO_MENSAL = 30000`; `CONJUGE_CUSTO_MENSAL = 100000` (despesas próprias do cônjuge na comunhão);
  - `FILHO_CUSTO_MENSAL = { bebe: 90000, escolaPublica: 30000, escolaParticular: 140000, faculdadePublica: 60000, faculdadeParticular: 200000 }`; `FILHO_FAIXAS = { bebeAte: 3, escolaAte: 17, saiDeCasaAos: 22 }`;
  - `SEPARACAO_CONTRIBUICAO = 0.5` (fração da moradia e do custo de vida paga pelo cônjuge).
- `types.ts`:
  - `export type Regime = 'comunhao' | 'separacao';`
  - `export interface Partner { name: string; job: string; monthlyNet: Cents; stage: 'namoro' | 'casado'; yearsTogether: number; regime: Regime | null; netWorthAtMarriage: Cents }` (`monthlyNet` a preços iniciais; usa `price` na hora);
  - `export interface Child { name: string; age: number; school: 'publica' | 'particular'; college: 'publica' | 'particular'; withEx: boolean }`;
  - `export interface FamilyState { partner: Partner | null; offer: { name: string; job: string; monthlyNet: Cents } | null; children: Child[]; tryingChild: boolean; alimony: boolean; marriedThisYear: boolean; bornThisYear: number; divorcedThisYear: boolean }`;
  - `GameState.version: 4`, novo campo `family: FamilyState`. Default `defaultFamily()` em `state.ts` (tudo vazio/false/0/null).
- `family.ts`:
  - `partnerAnnualNet(s): Cents` = `MESES_RENDA_CLT × price(partner.monthlyNet, s)` só se casado em comunhão; senão 0.
  - `familyIncomeLines(s): LedgerLine[]` — comunhão: `{ label: \`Salário do cônjuge (${job})\`, amount: partnerAnnualNet }`.
  - `familyCostLines(s, baseLines: LedgerLine[], netIncome: Cents): LedgerLine[]` — namoro: `Namoro` `−price(NAMORO_CUSTO_MENSAL × 12)`; comunhão: `Despesas do cônjuge` `−price(CONJUGE_CUSTO_MENSAL × 12)`; separação: `Contribuição do cônjuge` `+Math.round(SEPARACAO_CONTRIBUICAO × −(soma das linhas 'Custo de vida', 'Aluguel' e 'Condomínio e IPTU' de baseLines))`; cada filho em casa (`!withEx`, idade < 22): `Filho: ${name} (creche|escola pública|escola particular|faculdade pública|faculdade particular)` com o custo mensal da faixa × 12 via `price`; pensão: se `alimony` e há filho `withEx` com idade < 22, `Pensão alimentícia` `−Math.round(PENSAO_FRACAO × renda de trabalho do ano)` (a renda é o parâmetro `netIncome`); `PENSAO_FRACAO = 0.2` na config.
  - `childrenAtHome(s): Child[]` fica em `state.ts` (filhos com `!withEx` e idade < 22), para `family.ts` e `wellbeing.ts` usarem sem ciclo de import. `family.ts` não importa `wellbeing.ts`.
  - A `Contribuição do cônjuge` (separação) é linha positiva em `annualCostLines` e por isso **reduz** `annualExpenses` e a meta de independência: ela continua depois da aposentadoria (ruling do controlador, coerente com o ADR-001).
- `lifestyle.ts` `annualCostLines(s, netIncome, retired)`: no fim, acrescenta `familyCostLines(s, linhasCalculadas)` (passe `netIncome` para a pensão). `openYear` acrescenta `familyIncomeLines(s)` junto da renda.
- `bank.ts` `incomeOfYear`: passa de `find` para **soma** das linhas positivas que começam com `Salário líquido`, `Receita líquida` ou `Salário do cônjuge` (comunhão conta nos limites).
- `save.ts`: `migrate` v3 → v4 com `family: defaultFamily()`; aceita v4 com `isObj(family)`.

- [ ] **Step 1: Testes que falham**
  - `novo jogo tem família vazia, versão 4`.
  - `migra v3 para v4` (estado sem `family`, version 3 → version 4 com `defaultFamily()`, cash e rngState iguais) e `migra v1 até v4`.
  - `comunhão: salário do cônjuge entra na abertura e nos limites`: cônjuge engenheira(o) casado em comunhão → `openYear` tem `Salário do cônjuge (engenheira(o))` de `13 × 950000` a preços iniciais; `incomeOfYear` = salário do jogador + o do cônjuge; `creditLimit`, `cardLimit` e `maxLoan` sobem na proporção (afirme os três).
  - `separação: contribuição de metade da moradia e do custo de vida, sem contar nos limites`: aluguel padrão + custo de vida sozinho → `Contribuição do cônjuge` = metade dos dois; `incomeOfYear` não muda.
  - `custos por filho e faixa`: filhos de 2, 10 (particular) e 19 (pública) anos → `Filho: … (creche)` −10.800, `(escola particular)` −16.800, `(faculdade pública)` −7.200 (em reais, a preços iniciais); filho de 22 anos não aparece.
  - `namoro custa R$ 300 por mês`.
  - `meta de independência inclui os custos dos filhos` (via `annualExpenses`).
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(familia): estado da família, custos dos filhos e renda do cônjuge; save v4`.

---

### Task 2: Namoro, casamento e divórcio

**Files:**
- Modify: `src/config/family.ts`, `src/engine/family.ts`, `src/engine/family.test.ts`, `src/engine/wellbeing.ts`, `src/config/wellbeing.ts`, `src/engine/year.ts`, `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- Config (valores iniciais): `CHANCE_CONHECER = 0.25`; `IDADE_CONHECER = [18, 60]`; `NAMORO_MIN_ANOS = 1`; `FESTA = { nenhuma: 0, simples: 500000, grande: 6000000 }`; `DIVORCIO = { base: 0.02, estresse: 0.05, infeliz: 0.05, felicidadeAbaixo: 70 }`; felicidade: `NAMORO_FELICIDADE = 4` (extra com retorno decrescente, streak `family:namoro`), `CASAMENTO_FELICIDADE = 10`, `DIVORCIO_FELICIDADE = -25`, `CASADO_FELICIDADE = 3` (extra com retorno decrescente, streak `family:casado`).
- `family.ts`:
  - `familyEvents(s, rng): { state: GameState; notes: string[] }` — chamado no `endYear` **depois de `bankEvents`**, só se o jogo não acabou. Devolve também `lines: LedgerLine[]` (partilha, ajuda da velhice), que o `endYear` acrescenta em `closing` (vão para o extrato do ano). Ordem fixa de sorteio: (1) encontro: sem parceiro, sem oferta, idade em `IDADE_CONHECER` → `rng.chance(CHANCE_CONHECER)` e, se sim, `rng.int` do nome e `rng.int` da profissão → `offer`, nota `Você conheceu ${name}, ${job}.`; uma oferta não aceita expira no fechamento seguinte (antes do sorteio); (2) filhos — **nesta task é um passo vazio reservado** (função `childStep(st, rng)` que só devolve o estado; a Task 3 a preenche); (3) divórcio: casado → `rng.chance(p)` com `p = base + (estresse ? estresse : 0) + (felicidade < felicidadeAbaixo ? infeliz : 0)`, onde estresse = conta negativa, rotativo > 0 ou parcelas > 30% da renda — exporte `divorceChance(s): number`; (4) velhice (Task 3). Parceiro em namoro ou casado: `yearsTogether + 1`.
  - `acceptDate(s): Result` — sem oferta → `Ninguém novo por enquanto.`; vira `partner` em namoro, `offer: null`.
  - `endRelationship(s): Result` — só em namoro (`Você não está namorando.`); `partner: null`, nota no diário.
  - `propose(s, party: keyof typeof FESTA, regime: Regime): Result` — sem namoro → `Você não está namorando.`; `yearsTogether < NAMORO_MIN_ANOS` → `Espere pelo menos 1 ano de namoro.` (número da config); festa via `pay(..., 'conta')` com linha `Festa de casamento` (festa `nenhuma` não lança linha); vira `casado`, `regime`, `netWorthAtMarriage = netWorth(s)` (antes da festa), `marriedThisYear: true`, diário `Casou com ${name} (${comunhão parcial | separação de bens}).`.
  - `divorce(s, reason: 'escolha' | 'sorteio'): GameState` e ação `DIVORCE` (só casado: `Você não está casado.`): comunhão → partilha `Math.round(Math.max(0, netWorth(s) − netWorthAtMarriage) / 2)` lançada como `Partilha do divórcio` (sai da conta, pode ficar negativa); separação → nada. Filhos em casa passam a `withEx: true`; `alimony = children.some(c => c.age < 22)`; `partner: null`; `tryingChild: false`; `divorcedThisYear: true`; diário `Divórcio de ${name}.`.
- `wellbeing.ts` `happinessLines`: namoro → `Namoro` (extra); casado → `Casamento` (extra, `CASADO_FELICIDADE`); `marriedThisYear` → `Casou neste ano` `+CASAMENTO_FELICIDADE`; `divorcedThisYear` → `Divórcio` `DIVORCIO_FELICIDADE`. `nextStreaks` ganha as chaves `family:namoro` e `family:casado`.
- **Regra dos flags** (`marriedThisYear`, `bornThisYear`, `divorcedThisYear`): `happinessLines` os lê e o `endYear` **os zera logo depois de calcular a felicidade**. Casamento feito por ação durante o ano entra na felicidade do mesmo ano; divórcio e nascimento sorteados no fechamento (que vem depois da felicidade) entram na felicidade do fechamento seguinte. Teste os dois casos.
- `Action` novas: `ACCEPT_DATE`, `END_RELATIONSHIP`, `{ type: 'PROPOSE'; party: 'nenhuma' | 'simples' | 'grande'; regime: Regime }`, `DIVORCE`.

- [ ] **Step 1: Testes que falham**
  - `familyEvents com fixedRng([0]) gera oferta com o primeiro nome e a primeira profissão`; `sem sorte não gera`; `oferta não aceita expira no fechamento seguinte`.
  - `aceitar vira namoro; pedir com menos de 1 ano é recusado; com 1 ano casa, cobra a festa e grava o patrimônio da data`.
  - `casamento dá a linha 'Casou neste ano' +10 no mesmo ano (junto do extra 'Casamento' +3) e só o extra depois`.
  - `divórcio sorteado entra na felicidade do fechamento seguinte` (linha `Divórcio` −25 no `lastReport` do ano seguinte, não no do sorteio).
  - `divórcio na comunhão divide metade do ganho no casamento` (patrimônio na data R$ 100.000, agora R$ 300.000 → partilha R$ 100.000); `com patrimônio menor que na data não há partilha`; `separação não divide`.
  - `divórcio com filho menor de 22 liga a pensão de 20% da renda e tira o filho de casa`.
  - `chance de divórcio sobe com estresse e infelicidade` (testes de `p` com estados montados).
  - `ações inválidas recusadas` (pedir sem namoro, divorciar solteiro, terminar namoro sem namorar).
  - `o rng principal até bankEvents consome o mesmo de antes`: um `endYear` de estado com `age` 70 (fora da idade de conhecer alguém, sem parceiro) deixa o mesmo `rngState` que o HEAD anterior — capture o número antes de mudar o código.
  - O teste existente `RNG_ESPERADO` de `year.test.ts` (idade 18) muda de valor porque o sorteio de encontro vem depois de todos os outros: atualize o número com comentário do motivo (ruling do controlador).
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** verde.
- [ ] **Step 5:** Commit `feat(familia): namoro, casamento com regime de bens e divórcio com partilha e pensão`.

---

### Task 3: Filhos e velhice

**Files:**
- Modify: `src/config/family.ts`, `src/engine/family.ts`, `src/engine/family.test.ts`, `src/engine/wellbeing.ts`, `src/config/wellbeing.ts`, `src/engine/year.ts`, `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- Config (valores iniciais): `CHANCE_FILHO_TENTANDO = 0.6`; `CHANCE_FILHO_SURPRESA = 0.05`; `IDADE_MAX_FILHO = 45`; `NASCIMENTO_FELICIDADE = 15`; `FILHOS_ECONOMICA = { minimo: 2, delta: -5 }`; `LAZER_FAMILIA_FATOR = 2`; `VELHICE = { idade: 65, chance: 0.1, ajuda: [500000, 2000000], pobreAbaixo: 2000000, ricoAcima: 100000000 }` (centavos; `pobreAbaixo` e `ricoAcima` passam por `price`).
- `family.ts`:
  - Ação `{ type: 'TRY_CHILD'; on: boolean }` — só casado (`Você precisa estar casado.`), idade ≤ `IDADE_MAX_FILHO` (`Depois dos 45 anos o jogo não sorteia mais filhos.`, número da config) → `tryingChild`.
  - Ação `{ type: 'SET_SCHOOL'; index: number; school?: 'publica' | 'particular'; college?: 'publica' | 'particular' }` — índice inválido → `Filho não encontrado.`.
  - Em `familyEvents`, passo (2) filhos: casado e idade ≤ máx. → `rng.chance(tryingChild ? CHANCE_FILHO_TENTANDO : CHANCE_FILHO_SURPRESA)`; **primeiro** todos os filhos existentes fazem `age + 1`; **depois** o sorteio de nascimento: nasce `{ name: NOMES[rng.int], age: 0, school: 'publica', college: 'publica', withEx: false }`, `bornThisYear + 1`, diário `Nasceu ${name}!`; quem chega a 22 sai de casa com diário `${name} saiu de casa.`; `alimony` desliga quando nenhum filho `withEx` tem menos de 22.
  - Passo (4) velhice: idade ≥ 65 e algum filho com 22+ → `rng.chance(chance)`; se `cash < price(pobreAbaixo)`: `Ajuda de um filho` `+price(Math.round(uniform(ajuda)), s)`; senão se `netWorth > price(ricoAcima)`: `Ajuda a um filho` `−price(Math.round(uniform(ajuda)), s)`; lançados como linha do fechamento (vão para o extrato do ano) e no diário.
- `wellbeing.ts`: `bornThisYear > 0` → `Nascimento` `+NASCIMENTO_FELICIDADE × bornThisYear`; `children.filter(em casa).length ≥ minimo` e moradia econômica (aluguel ou própria) → `Família grande em casa econômica` `delta`; lazer com cônjuge casado ou filho em casa (namoro não conta) → cada linha de lazer `× LAZER_FAMILIA_FATOR` (o extra decrescente é calculado antes de multiplicar).
- Mesma regra de flags da Task 2 (o nascimento sorteado no fechamento entra na felicidade do fechamento seguinte).

- [ ] **Step 1: Testes que falham**
  - `tentar filho só casado e até 45 anos`.
  - `nascimento com fixedRng: tentando nasce; sem tentar só com a chance de surpresa`.
  - `filhos envelhecem e saem de casa aos 22, desligando a pensão do último`.
  - `escola particular aumenta o custo do filho`; `SET_SCHOOL com índice inválido recusado`.
  - `nascimento dá +15 no ano seguinte`; `2 filhos em casa econômica dão −5`; `lazer em família vale o dobro`.
  - `velhice: filho ajuda quem está com pouco dinheiro e pede ajuda a quem está rico`.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** verde.
- [ ] **Step 5:** Commit `feat(familia): filhos por faixa de idade, escola e faculdade, e eventos da velhice`.

---

### Task 4: Seção Família na aba Vida e tela final

**Files:**
- Create: `src/ui/screens/vida/Familia.tsx`, `src/ui/screens/vida/Familia.test.tsx`
- Modify: `src/ui/screens/Vida.tsx` (seção depois de Moradia), `src/ui/screens/FimDeJogo.tsx`, `src/ui/screens/FimDeJogo.test.tsx`

**Interfaces / comportamento** (usa `Secao`, `useGame`, ações das Tasks 2–3, `familyCostLines`):
- **Sem parceiro:** com `offer`, cartão `Você conheceu ${name} (${job}, ${formatBRL(price(monthlyNet))}/mês)` com botão `Começar a namorar`; sem oferta, texto `Ninguém novo este ano. A cada ano há ${formatPct(CHANCE_CONHECER)} de chance de conhecer alguém.`.
- **Namoro:** `Namorando ${name} (${job}) há ${anos} ano(s)`, botões `Terminar namoro` e o bloco de pedido: `select` da festa (com o preço de cada uma), `select` do regime (`Comunhão parcial (finanças juntas)` / `Separação de bens (finanças separadas)`) com a regra (?) explicando os dois, e botão `Pedir em casamento`.
- **Casado:** `Casado com ${name} (${job})`, `${formatBRL(price(monthlyNet))}/mês · finanças: juntas | separadas`; toggle `Tentar ter filho` (`aria-pressed`); botão `Divorciar`.
- **Filhos:** um item por filho em casa com idade, faixa e custo mensal, e `select` de escola (4–17) ou faculdade (18–21); filhos com o ex-cônjuge aparecem como `com o ex-cônjuge` e a pensão anual.
- Linha `Gasto família/ano: R$ X`: soma das linhas negativas de `familyCostLines(s, baseCostLines(s, incomeOfYear(s)), incomeOfYear(s))` — exporte de `lifestyle.ts` um `baseCostLines(s, netIncome, retired)` (as linhas sem a família) para a UI e para `annualCostLines` usarem.
- `FimDeJogo`: linha `Família` com `Casado com ${name}` / `Solteiro(a)` e `${n} filho(s)`.

- [ ] **Step 1: Testes que falham**: `aceita encontro e mostra namoro` (oferta 'Ana, analista' → botão `Começar a namorar` → texto `Namorando Ana (analista) há 0 ano(s)`); `pedir em casamento escolhendo festa e regime` (namoro de 1 ano, festa simples, comunhão → `Casado com Ana (analista)` e conta −R$ 5.000); `tentar filho alterna` (`aria-pressed` true/false); `escolher escola particular muda o custo mostrado` (filho de 10 anos: R$ 300,00/mês → R$ 1.400,00/mês); `tela final mostra a família` (`Casado com Ana` e `2 filho(s)`).
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint && npm run build` → verde.
- [ ] **Step 5:** Commit `feat(ui): seção Família na aba Vida e família na tela final`.
