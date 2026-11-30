# Life Money — Plano 5: Imprevistos, oportunidades e seguros — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seguros anuais (saúde, auto, residencial, vida); de 0 a 2 imprevistos por ano com chance, efeito e proteção da spec 6.11, mostrados como cartões que o jogador lê e confirma; de 1 a 3 oportunidades por ano com aceitar/recusar; demissão e aumento de aluguel; legado do seguro de vida na tela final; aba Eventos e tela "Imprevistos possíveis" no menu.

**Architecture:** Novo **terceiro fluxo de rng** (`events.rngState`) só para imprevistos e oportunidades, sorteados na **abertura do ano** (spec 6.4, passo 2) sem tocar no rng principal nem no da economia. `src/engine/insurance.ts`, `src/engine/events.ts`, `src/engine/opportunities.ts` e configs próprios. Efeito em dinheiro entra na conta na hora (linha do ano); efeito em saúde e felicidade fica pendente e entra nos extratos do fechamento.

**Tech Stack:** o mesmo. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-11-29-life-money-design.md` — leia 6.3, 6.4, 6.9 (oportunidades), 6.10 (plano de saúde cobre filhos) e 6.11 antes de cada task. ADR em vigor: `docs/ams/adr/ADR-001-*.md`.

### Fora deste plano (com motivo)

- **Pet doente:** o jogo não tem pet; o catálogo não lista o evento (decisão do plano).
- **Crise econômica:** já existe como fase da economia (Plano 3). Aqui ela só vira cartão no ano em que começa e aumenta a chance de demissão.

## Global Constraints

- Interface inteira em português do Brasil. Valores em R$ formatados em pt-BR: `R$ 1.234,56`, com espaço normal (não NBSP), e negativos como `-R$ 1.234,56`.
- Dinheiro é **sempre inteiro em centavos** (`Cents`) no motor e nos testes; texto só por `formatBRL`/`formatPct`.
- Motor sem React, `window`, `localStorage` ou `Math.random`. **Imprevistos e oportunidades usam só `rngFrom(s.events.rngState)`**; a ordem do rng principal e do rng da economia não muda (os testes `RNG_ESPERADO` existentes continuam com o mesmo número).
- Todo número de balanceamento em `src/config/*.ts`, comentado como *valor inicial*. Texto de UI sem número fixo vindo da config (o catálogo "Imprevistos possíveis" é gerado a partir da config).
- Nomes e textos próprios; nada copiado do app das fotos nem do BitLife.
- Mobile-first: 360px até desktop; alvos ≥ 44px; contraste AA.
- Testes descritos em prosa são escritos com asserções reais nos valores citados.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Helper de testes: `comRenda(cash, rendaAnual = brl(60000))` de `src/engine/testFixtures.ts`.

## Review Focus

1. **Save do Plano 4 (version 4)**: continua, migrado para version 5 com seguros desligados e sem cartões. Teste na Task 1.
2. **Determinismo e isolamento do rng**: o mesmo estado dá os mesmos imprevistos; o rng principal e o da economia ficam iguais com ou sem imprevistos. Teste na Task 2.
3. **Proteção certa**: com o seguro, o custo cai na proporção da tabela; sem ele, custo cheio; seguro auto sem carro é recusado. Testes nas Tasks 1 e 2.
4. **Cartão de oportunidade aceito duas vezes, ou depois de expirar**: recusado sem cobrar de novo. Teste na Task 3.
5. **Imprevisto que deixa a conta negativa**: entra no cheque especial e aparece na prévia; nada quebra. Teste na Task 2.

---

## Estrutura de arquivos

- Create `src/config/insurance.ts`, `src/config/events.ts`, `src/config/opportunities.ts`.
- Create `src/engine/insurance.ts`, `src/engine/events.ts`, `src/engine/opportunities.ts` (+ testes).
- Modify `src/engine/types.ts`, `state.ts`, `lifestyle.ts`, `year.ts`, `actions.ts`, `src/storage/save.ts`.
- Create `src/ui/screens/Eventos.tsx`, `src/ui/screens/eventos/{Cartoes,Seguros}.tsx`, `src/ui/screens/ImprevistosPossiveis.tsx` (+ testes).
- Modify `src/ui/components/TabBar.tsx`, `src/ui/App.tsx`, `src/ui/screens/Menu.tsx`, `src/ui/screens/Resumo.tsx`, `src/ui/screens/FimDeJogo.tsx`.

---

### Task 1: Seguros, terceiro fluxo de rng e save v5

**Files:**
- Create: `src/config/insurance.ts`, `src/engine/insurance.ts`, `src/engine/insurance.test.ts`
- Modify: `src/engine/types.ts`, `src/engine/state.ts`, `src/engine/lifestyle.ts` (`baseCostLines`, `sellCar`), `src/engine/bank.ts` (venda forçada do carro desliga o seguro auto), `src/engine/actions.ts`, `src/engine/actions.test.ts`, `src/storage/save.ts`, `src/storage/save.test.ts` (version 4 → 5, desconhecida → 6), `src/engine/state.test.ts`, `src/engine/family.test.ts` (asserção de `version` 4 → 5)

**Interfaces:**
- `config/insurance.ts` (valores iniciais): `export type InsuranceId = 'saude' | 'auto' | 'residencial' | 'vida';` `SEGUROS: Record<InsuranceId, { nome: string; protege: string }>` (`Plano de saúde` / `metade da perda de saúde e do custo de doença, acidente e filho doente`; `Seguro auto` / `custo de batida de carro, com franquia`; `Seguro residencial` / `conserto (parte) e enchente ou incêndio (tudo)`; `Seguro de vida` / `legado para a família e custo de morte na família`); `PLANO_SAUDE_MENSAL = 45000`; `PLANO_SAUDE_POR_FILHO_MENSAL = 15000`; `SEGURO_AUTO_FRACAO = 0.04` (do valor do carro, ao ano); `SEGURO_RESIDENCIAL_FRACAO = 0.001` (do valor da casa própria, ao ano) com `SEGURO_RESIDENCIAL_MIN_ANUAL = 30000` (inquilino paga o mínimo); `SEGURO_VIDA_MENSAL = 5000`; `SEGURO_VIDA_COBERTURA = 50000000` (legado, passa por `price`).
- `types.ts`: `GameState.version: 5`; `insurance: Record<InsuranceId, boolean>`; `events: { rngState: number; cards: EventCard[]; pendingHealth: ScoreLine[]; pendingHappiness: ScoreLine[]; rentFactor: number; collectibles: Collectible[] }` com `export interface EventCard { id: string; kind: 'imprevisto' | 'oportunidade' | 'aviso'; title: string; text: string; opportunity?: OpportunityId; resolved: boolean }` e `export interface Collectible { id: string; price: Cents; yearsLeft: number }` (`OpportunityId` e os campos de oportunidade são usados na Task 3, mas os tipos nascem aqui). `OpportunityId = 'hackathon' | 'colecionador' | 'freela' | 'viagem_promocao'`.
- `state.ts`: `defaultInsurance()` (tudo false) e `defaultEvents(rngState)` (`rngState = (rngFrom(seed).state() ^ 0x85ebca6b) >>> 0` em `newGame`; na migração, `(data.rngState ^ 0x85ebca6b) >>> 0`), `cards: []`, pendentes vazios, `rentFactor: 1`, `collectibles: []`.
- `insurance.ts`:
  - `insuranceAnnualCost(s, id): Cents` — saúde: `price((PLANO_SAUDE_MENSAL + PLANO_SAUDE_POR_FILHO_MENSAL × childrenAtHome(s).length) × 12)`; auto: `Math.round(car.value × SEGURO_AUTO_FRACAO)` (0 sem carro); residencial: `Math.max(price(MIN), Math.round(valorCasaPropria × FRACAO))`; vida: `price(SEGURO_VIDA_MENSAL × 12)`.
  - `toggleInsurance(s, id, method: PayMethod = 'conta'): Result` — desligar é grátis; ligar cobra o ano inteiro na hora via `pay` (como assinatura), linha `Seguro: ${nome}`; auto sem carro → `Você não tem carro.`; residencial morando com os pais → `Seguro residencial é para quem tem casa ou aluga.`.
  - `insuranceCostLines(s): LedgerLine[]` — seguros ligados **e que ainda se aplicam** (auto só com carro; residencial só com casa própria ou aluguel) renovam na abertura: `Seguro: ${nome}` com o custo anual; `baseCostLines` acrescenta essas linhas (assim entram na meta de independência).
  - Vender o carro desliga o seguro auto (em `sellCar` e na venda forçada em `bank.ts`). `insurance.ts` não importa `lifestyle.ts` nem `events.ts` (sem ciclo).
- `Action` nova: `{ type: 'TOGGLE_INSURANCE'; id: InsuranceId; pay?: PayMethod }`.
- `save.ts`: v4 → v5 com os defaults; aceita v5 exigindo `isObj(insurance) && isObj(events)`.

- [ ] **Step 1: Testes que falham**
  - `novo jogo versão 5, seguros desligados, fluxo de eventos próprio` (`events.rngState` diferente de `rngState` e de `economy.rngState`).
  - `migra v4 para v5` e `migra v1 até v5` (cash e rngState iguais).
  - `plano de saúde custa R$ 450/mês mais R$ 150 por filho em casa` (2 filhos → R$ 9.000/ano).
  - `seguro auto é 4% do valor do carro; sem carro é recusado`; `residencial com os pais é recusado; inquilino paga o mínimo`.
  - `ligar cobra o ano na hora; ligado renova na abertura`; `vender o carro desliga o seguro auto`.
  - `RNG_ESPERADO` existente continua igual.
  - `seguro auto ligado sem carro não é cobrado na abertura` (carro vendido à força).
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint` → verde.
- [ ] **Step 5:** Commit `feat(seguros): seguros anuais, fluxo de rng dos eventos e save v5`.

---

### Task 2: Imprevistos

**Files:**
- Create: `src/config/events.ts`, `src/engine/events.ts`, `src/engine/events.test.ts`
- Modify: `src/engine/year.ts`, `src/engine/lifestyle.ts` (fator do aluguel; `setHousing` volta `rentFactor` a 1), `src/engine/wellbeing.ts` (pendentes), `src/engine/actions.ts`, `src/engine/actions.test.ts`, `src/engine/year.test.ts`

**Interfaces:**
- `config/events.ts` (valores iniciais, centavos; a ordem da lista é a ordem de sorteio): `export type ImprevistoId = 'doenca' | 'acidente' | 'batida' | 'celular' | 'conserto' | 'enchente' | 'demissao' | 'aluguel' | 'filho_doente' | 'morte_familia' | 'multa';` `IMPREVISTOS: { id: ImprevistoId; nome: string; chance: number; condicao: string; custo?: [Cents, Cents]; saude?: [number, number]; felicidade?: number; protecao: string }[]`, com os valores da spec 6.11:
  - doenca 0,08, custo [500000, 3000000], saúde [−20, −10];
  - acidente 0,03, [2000000, 8000000], saúde [−25, −25];
  - batida 0,05 (se tiver carro), [500000, 4000000], felicidade −3;
  - celular 0,06, [300000, 600000], felicidade −2;
  - conserto 0,07 (casa própria), [300000, 2000000];
  - enchente 0,01 (casa própria ou aluguel), [3000000, 15000000];
  - demissao 0,05 (só com `career.job === 'full'`, carreira diferente de `influenciador` e sem `retired`), meses [3, 12], felicidade −10;
  - aluguel 0,10 (inquilino), aumento [0.1, 0.2];
  - filho_doente 0,06 **por filho em casa**, [200000, 1500000], felicidade −3;
  - morte_familia 0,02, [500000, 1500000], felicidade −15;
  - multa 0,02, [200000, 3000000].
  - Também: `MAX_IMPREVISTOS_ANO = 2`; `DEMISSAO_CRISE_FATOR = 1.8`; `FRANQUIA_AUTO = 0.1`; `RESIDENCIAL_CONSERTO_COBRE = 0.7`; `PLANO_SAUDE_REDUZ = 0.5`; `SEGURO_DESEMPREGO = { meses: 5, fracao: 0.8, teto: 242400 }` (parcela mensal = `min(fração × líquido mensal, price(teto))`, até `meses` parcelas e nunca mais que os meses parado).
- `events.ts`:
  - `drawImprevistos(s, rng): ImprevistoId[]` — percorre `IMPREVISTOS` na ordem e, para cada um cuja condição vale, faz **sempre** um `rng.chance` (filho_doente: um sorteio por filho em casa); para de acrescentar depois de `MAX_IMPREVISTOS_ANO`, mas continua sorteando até o fim da lista (consumo fixo).
  - `applyImprevisto(s, id, rng): { state; card: EventCard; lines: LedgerLine[] }` — sorteia o valor com `rng.uniform` arredondado e `price` sobre o custo-base; aplica a proteção:
    - saúde (doença, acidente, filho_doente) com plano: custo × 0,5 e perda de saúde × 0,5 (arredondada);
    - batida com seguro auto: paga só a franquia (10%);
    - conserto com residencial: paga 30%; enchente com residencial: paga 0;
    - acidente com seguro de vida: o seguro paga metade do custo que sobrar depois do plano de saúde (cobertura de invalidez, spec 6.11);
    - morte_familia com seguro de vida: custo 0;
    - demissão: `meses = rng.int(3, 12)`; linha `Demissão: ${meses} meses sem salário` `−Math.round(playerWorkIncome(s) × meses / MESES_RENDA_CLT)` — `playerWorkIncome(s)` já existe em `bank.ts` (Plano 4): soma só as linhas `Salário líquido` e `Receita líquida` (sem o cônjuge) e linha `Seguro-desemprego` `+parcelas`;
    - aluguel: `rentFactor ×= 1 + uniform(faixa)`, sem dinheiro na hora (o aluguel novo vale a partir da próxima abertura).
    - Dinheiro vai para `currentYear` e `cash` na hora (pode ficar negativo, entra no cheque especial); saúde e felicidade vão para `events.pendingHealth`/`pendingHappiness` com o nome do imprevisto; o cartão (`kind: 'imprevisto'`) descreve o que aconteceu, o custo pago e o que o seguro cobriu (`O plano de saúde pagou metade.`).
  - `openYearEvents(s): GameState` — **não faz nada no ano 1** (o jogador começa aos 18 sem dinheiro nem limite); do ano 2 em diante usa `rngFrom(s.events.rngState)`; zera os cartões do ano anterior; se a economia do ano entrou em crise (fase `crise` e a anterior não era), cartão `aviso` `Crise econômica` com o efeito; sorteia e aplica os imprevistos; grava o novo `events.rngState`. Demissão na crise: chance × `DEMISSAO_CRISE_FATOR`.
- `lifestyle.ts`: a linha `Aluguel` usa `Math.round(price(ALUGUEL_MENSAL[tier] × 12, s) × s.events.rentFactor)`.
- `year.ts`: `openYear` chama `openYearEvents` **depois** de lançar renda e custos (no fim).
- `wellbeing.ts`: `happinessLines` acrescenta `s.events.pendingHappiness` e `healthLines` acrescenta `s.events.pendingHealth` (assim a prévia e o fechamento veem os mesmos números); o `endYear` zera os dois pendentes logo depois de calcular saúde e felicidade.
- `Action` nova: `{ type: 'DISMISS_CARD'; id: string }` (marca `resolved`; id inexistente → `Cartão não encontrado.`).

- [ ] **Step 1: Testes que falham**
  - `drawImprevistos com fixedRng([0]) sorteia os dois primeiros com condição válida`; e `consome um sorteio por item com condição`: com `rngFrom(42)` real, conte os `float()` consumidos envolvendo o rng num contador (wrapper que incrementa a cada chamada) e afirme que o número é igual ao de itens com condição válida (mais um por filho em casa), com ou sem acertos.
  - `doença com plano de saúde paga metade do custo e da perda` (fixedRng fixo; custo e saúde exatos).
  - `batida com seguro auto paga 10%`; `conserto com residencial paga 30%`; `enchente com residencial não paga nada`.
  - `demissão tira os meses de salário e paga o seguro-desemprego até 5 parcelas`; `crise aumenta a chance de demissão`.
  - `aumento de aluguel vale a partir da próxima abertura e zera ao mudar de casa`.
  - `imprevisto que deixa a conta negativa aparece na prévia` (`closingProjection` com o saldo novo).
  - `saúde e felicidade pendentes entram no extrato do fechamento e somem depois`.
  - `rng principal e da economia ficam iguais com ou sem imprevistos` (dois estados que só diferem em `events.rngState`).
  - `ano 1 não sorteia nada` (`startGame` tem `events.cards` vazio e o `events.rngState` inicial).
  - `prévia de felicidade vê a felicidade pendente de um imprevisto`.
  - `DISMISS_CARD marca o cartão e recusa id inexistente`.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. Testes antigos de `openYear` do ano 2 em diante que contam linhas exatas: ajuste só se um imprevisto mudar a lista, montando o estado com `events.rngState` de uma semente sem acertos (procure e cite qual) — não mude a ordem de nada. **Step 4:** verde.
- [ ] **Step 5:** Commit `feat(imprevistos): sorteio anual com proteção dos seguros, demissão e aumento de aluguel`.

---

### Task 3: Oportunidades

**Files:**
- Create: `src/config/opportunities.ts`, `src/engine/opportunities.ts`, `src/engine/opportunities.test.ts`
- Modify: `src/engine/events.ts` (sorteio das oportunidades no fim de `openYearEvents`), `src/engine/year.ts` (colecionáveis no fechamento, **logo depois de `marketClose`**), `src/engine/state.ts` (`netWorth` soma colecionáveis pelo preço pago), `src/engine/actions.ts`, `src/engine/actions.test.ts`

**Interfaces:**
- `config/opportunities.ts` (valores iniciais): `OPORTUNIDADES: Record<OpportunityId, { nome: string; texto: string; condicao: string; custo: Cents; ... }>`:
  - `hackathon` (programador ou estudando computação): taxa 50000; resultado com **um único `rng.float()`** contra faixas acumuladas: `u < 0.05` → 1º lugar (2000000), `u < 0.10` → 2º (1000000), `u < 0.20` → 3º (500000), senão nada; taxa e prêmios passam por `price`;
  - `colecionador` (qualquer um): preço 300000, prazo 3 anos, multiplicador na venda `[0.5, 3]`;
  - `freela` (quem tem emprego): ganho `[200000, 800000]`, felicidade −2 (cansaço);
  - `viagem_promocao` (qualquer um): viagem nacional pela metade do preço, conta como lazer do ano.
  - `OPORTUNIDADES_ANO = [1, 3]`.
- `opportunities.ts`:
  - Sorteio no fim de `openYearEvents` (também a partir do ano 2): `n = Math.min(rng.int(1, 3), elegíveis)`; escolhe `n` oportunidades distintas entre as que têm condição válida, sorteando o índice com `rng.int` (sem repetir); cria cartões `kind: 'oportunidade'` com `opportunity`. **Todo** id de cartão (imprevisto, aviso, oportunidade) é `${s.year}-${n}`, para um clique antigo não acertar um cartão novo.
  - `acceptOpportunity(s, cardId, rng: Rng = rngFrom(s.events.rngState)): Result` — cartão inexistente, já resolvido ou de outro ano → `Esta oportunidade não está mais disponível.`; viagem com `viagem_nacional` já no lazer do ano → `Você já fez essa viagem este ano.` (antes de cobrar); cobra via `pay` (conta); resolve na hora com o `rng` (hackathon: prêmio; freela: ganho e felicidade pendente; colecionador: cria `Collectible`; viagem: acrescenta `viagem_nacional` ao lazer do ano e cobra metade); grava `rng.state()` em `events.rngState`; `resolved: true`; diário com o resultado.
  - `declineOpportunity(s, cardId): Result` — só marca `resolved`.
  - No fechamento: cada colecionável `yearsLeft − 1`; quando chega a 0, vende por `Math.round(price × uniform(mult))` com o rng dos eventos, linha `Venda: item de colecionador` (vai para `closing`).
- `Action` novas: `{ type: 'ACCEPT_OPPORTUNITY'; id: string }`, `{ type: 'DECLINE_OPPORTUNITY'; id: string }`.

- [ ] **Step 1: Testes que falham**
  - `sorteia de 1 a 3 oportunidades distintas e respeita a condição` (hackathon não aparece para quem não é de computação).
  - `hackathon com fixedRng que acerta o 1º lugar paga R$ 20.000 menos a taxa`.
  - `freela dá o ganho e tira 2 de felicidade no fechamento`.
  - `colecionador vira item, aparece no patrimônio e vende sozinho depois de 3 anos`.
  - `viagem em promoção conta como lazer e custa metade`.
  - `aceitar duas vezes ou depois de expirar é recusado sem cobrar`.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** verde.
- [ ] **Step 5:** Commit `feat(oportunidades): cartões anuais com aceitar e recusar`.

---

### Task 4: Aba Eventos, catálogo de imprevistos e legado

**Files:**
- Create: `src/ui/screens/Eventos.tsx`, `src/ui/screens/eventos/Cartoes.tsx`, `src/ui/screens/vida/Seguros.tsx`, `src/ui/screens/ImprevistosPossiveis.tsx`, `src/ui/screens/Eventos.test.tsx`
- Modify: `src/ui/screens/Vida.tsx` (seção Seguros), `src/ui/components/TabBar.tsx` (`Tab` ganha `'eventos'`, aba `🎲 Eventos` por último), `src/ui/App.tsx` (aba e sobreposição `imprevistos`), `src/ui/screens/Menu.tsx` (botão `Imprevistos possíveis`), `src/ui/screens/Resumo.tsx`, `src/ui/screens/FimDeJogo.tsx` e testes.

**Comportamento:**
- **Eventos:** cartões do ano não resolvidos primeiro. Imprevisto e aviso têm botão `Entendi` (`DISMISS_CARD`); oportunidade tem `Aceitar (+)` e `Recusar (✕)` com o custo e o que pode ganhar. Depois, os cartões já resolvidos, apagados. Botão `Ver imprevistos possíveis`.
- **Seguros** (seção na **aba Vida**, spec 6.3, com `Secao`, dentro do provider de forma de pagamento que a Vida já tem): cada seguro com preço anual (`insuranceAnnualCost`), o que protege, `não se aplica` quando não há carro/casa, e um toggle `aria-pressed` que manda `pay: forma`. A aba Eventos tem um atalho de texto `Seguros ficam na aba Vida.`.
- **Imprevistos possíveis** (modal, pelo menu e pela aba): tabela gerada de `IMPREVISTOS` e `SEGUROS`: nome, chance por ano (`formatPct`), condição, efeito (faixa de custo em R$, saúde, felicidade) e o que protege; mais uma linha para a crise (`FASE_CHANCE.crise`).
- **Resumo:** se há cartões não resolvidos, `Você tem N acontecimento(s) para ver na aba Eventos.`.
- **Fim de jogo:** se morreu com seguro de vida ligado, linha `Legado deixado à família: R$ X` (`price(SEGURO_VIDA_COBERTURA)`); não entra nos rankings.

- [ ] **Step 1: Testes que falham**: `mostra cartão de imprevisto e o Entendi o resolve`; `aceita oportunidade e o cartão some da lista de pendentes`; `liga o plano de saúde e o preço aparece`; `catálogo lista doença com 8% e o plano de saúde como proteção`; `resumo avisa acontecimentos pendentes`; `fim de jogo mostra o legado do seguro de vida`.
- [ ] **Step 2:** FAIL. **Step 3:** Implemente. **Step 4:** `npx vitest run && npx tsc -b && npm run lint && npm run build` → verde.
- [ ] **Step 5:** Commit `feat(ui): aba Eventos com cartões e seguros, catálogo de imprevistos e legado`.
