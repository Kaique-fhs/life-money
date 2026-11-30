# ENEM, SiSU, começo aos 17 e indicador de tempo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o vestibular pelo ENEM + SiSU, começar o jogo aos 17, separar Trabalho e Estudo na tela e mostrar um indicador de tempo semanal.

**Architecture:** O motor ganha `career.enem` e duas ações (`TAKE_ENEM`, `APPLY_SISU`) num módulo novo `engine/enem.ts`; o vestibular convive até a Task 6, que o remove e migra o save. O tempo é uma função pura `timeBudget(state)` em `engine/tempo.ts`, só lida pela UI. A tela de carreira vira um contêiner com sub-abas Trabalho e Estudo.

**Tech Stack:** React 19, TypeScript 7, Vite 8, vitest 5 + Testing Library, oxlint.

**Spec:** `docs/superpowers/specs/2026-11-30-enem-e-estudo-design.md` · **ADR:** `docs/ams/adr/ADR-002-trocar-o-vestibular-pelo-enem-e-sisu-e-comecar-o-jogo-aos-17-anos.md`

## Global Constraints

- Textos de interface e de registro em português do Brasil.
- Dinheiro em centavos (`Cents`); custos sempre com `price(valor, state)` (inflação).
- Nenhuma dependência nova.
- Toda aleatoriedade vem de `rngFrom(state.rngState)` e grava `rngState` de volta (jogo determinístico por semente).
- Ações retornam `Result` (`engine/bank.ts`): falha não muda o estado nem cobra.
- Ao fim de cada task: `npm test`, `npm run build` e `npx oxlint src` sem erro (rodar na raiz do projeto).
- Commits com a linha final `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Números da regra (copiados da spec): média 500, +40 por ano de preparo, preparo máximo 3, desvio 100, nota 0..1000 inteira; cortes Licenciatura 500, Computação 570, Medicina 665, variação ±25; FIES exige melhor nota ≥ 450; idade inicial 17, maioridade 18.
- Tempo (horas/semana): semana 168, sono 56, necessidades 28 (estoque 84); emprego integral 44, meio período 20; graduação integral 40, meio período 20; ensino médio 25; cursinho 12; filho 10 cada; parceiro 5; academia 4, clube 3; restaurantes 3, viagem nacional 2, viagem internacional 3; aviso "pouco tempo livre" abaixo de 10.

## Review Focus

1. Save antigo (versão 5) com vestibular pendente abre e vira inscrição no ENEM com o mesmo cursinho — teste na Task 6.
2. SiSU sem nota, com 1ª = 2ª opção ou repetido no mesmo ano: erro claro, estado e `rngState` intactos — testes na Task 1.
3. SiSU aprovando Medicina com "meio período" marcado: curso integral (Medicina não permite) e emprego vira `'none'` — teste na Task 1.
4. Cursinho pago no cartão sem limite: falha e não inscreve — teste na Task 1.
5. Tempo livre negativo (emprego integral + filhos + cursinho): número negativo certo, alerta visível, nunca `NaN` — testes nas Tasks 3 e 5.

---

### Task 1: Motor do ENEM e do SiSU (convivendo com o vestibular)

**Files:**
- Create: `src/engine/enem.ts`, `src/engine/enem.test.ts`
- Modify: `src/config/careers.ts` (constantes), `src/engine/types.ts` (`career.enem`), `src/engine/state.ts` (valor inicial), `src/engine/actions.ts` (ações + FIES), `src/engine/year.ts` (passo 7), `src/storage/save.ts` (versão 6)

**Interfaces:**
- Produces (config): `ENEM_MEDIA = 500`, `ENEM_GANHO_PREPARO = 40`, `ENEM_PREPARO_MAX = 3`, `ENEM_DESVIO = 100`, `SISU_CORTE: Record<CursoSisu, number> = { licenciatura: 500, computacao: 570, medicina: 665 }`, `SISU_VARIACAO = 25`, `FIES_NOTA_MINIMA = 450`.
- Produces (types): `export type CursoSisu = Exclude<CourseId, 'bootcamp'>`; `export interface EnemState { inscrito: { cursinho: boolean } | null; preparo: number; ultimaNota: number | null; melhorNota: number | null; sisuNoAno: boolean }`; `GameState.career.enem: EnemState`; `defaultEnem(): EnemState` em `state.ts` (tudo vazio/zero/false).
- Produces (`engine/enem.ts`):
  - `notaMediaEsperada(preparo: number): number` → `500 + 40 × min(preparo, 3)`.
  - `sortearNota(preparo: number, rng: Rng): number` → média + 100 × z, com z = (soma de 12 `rng.uniform(0,1)`) − 6; arredonda e limita a 0..1000.
  - `chanceSisu(nota: number, curso: CursoSisu): number` → `clamp((nota − (corte − 25)) / 50, 0, 1)`.
  - `resolveEnem(s: GameState, rng: Rng): { state: GameState; nota: number | null }` → se inscrito: preparo = min(preparo + (cursinho ? 1 : 0), 3), nota = `sortearNota(preparo novo)`, grava última e melhor nota, limpa `inscrito`.
- Produces (actions): `{ type: 'TAKE_ENEM'; cursinho: boolean; pay?: PayMethod }` e `{ type: 'APPLY_SISU'; primeira: CursoSisu; segunda: CursoSisu | null; partTime: boolean }`.

**Ajustes da varredura prévia:**
- Também entram em Files os testes que fixam `version` 5: `src/storage/save.test.ts`, `src/engine/state.test.ts`, `src/engine/family.test.ts`, `src/engine/insurance.test.ts`; e `src/engine/actions.test.ts` (FIES sem nota). Atualize para 6 e dê `melhorNota` ≥ 450 onde o teste usa FIES.
- `migrate` ganha o ramo `version === 6` e a cadeia v1..v5 termina em `v5ToV6`.
- APPLY_SISU com `study` ou `pendingStudy` falha com `'Você já tem um curso em andamento.'` (teste novo; `rngState` intacto).
- TAKE_ENEM com `pendingVestibular` falha com `'Você já vai prestar vestibular este ano.'` enquanto os dois convivem.

- [ ] **Step 1: Testes que falham** em `enem.test.ts`:
  - `notaMediaEsperada(0) === 500`, `(1) === 540`, `(5) === 620`.
  - `sortearNota` com 2.000 sorteios de uma semente fixa: média entre 490 e 510; todos inteiros entre 0 e 1000.
  - `chanceSisu(500, 'licenciatura') === 0.5`; `chanceSisu(700, 'medicina') === 1`; `chanceSisu(600, 'medicina') === 0`.
  - TAKE_ENEM sem cursinho: `enem.inscrito` vira `{ cursinho: false }` e o saldo não muda. Com cursinho: cobra `price(CURSINHO_CUSTO)`. Uma segunda inscrição no ano falha com `'Você já está inscrito no ENEM deste ano.'`. Com `study` ou `pendingStudy` falha com `'Você já tem um curso em andamento.'`. Cursinho no cartão sem limite falha e `enem.inscrito` continua `null`.
  - `endYear` com inscrição e cursinho: `preparo === 1`, `ultimaNota` entre 0 e 1000, `melhorNota` é o máximo, `inscrito === null`, o registro tem `Sua nota no ENEM: <nota>.` e `sisuNoAno` volta a `false`.
  - APPLY_SISU sem nota falha com `'Faça o ENEM para ter uma nota.'`; com 1ª = 2ª falha com `'Escolha cursos diferentes.'`; uma segunda vez no ano falha com `'Você já se inscreveu no SiSU este ano.'`; em todos esses casos `rngState` não muda.
  - APPLY_SISU com nota 1000 na 1ª opção Licenciatura, `partTime: true` e emprego integral: `study = { courseId: 'licenciatura', mode: 'publica', fies: false, partTime: true, yearsDone: 0, yearsTotal: 6 }`, `job === 'part'` e registro `SiSU: aprovado em Licenciatura (nota 1000, corte N).`.
  - APPLY_SISU com nota 1000 em Medicina, `partTime: true` e emprego integral: `study.partTime === false`, `yearsTotal === 6`, `job === 'none'`.
  - APPLY_SISU com nota 0: nenhum estudo, `sisuNoAno === true` e registro começando com `SiSU: não passou`.
  - APPLY_SISU com nota abaixo do corte da 1ª e acima da 2ª (nota 640, 1ª Medicina, 2ª Licenciatura): entra em Licenciatura.
  - ENROLL_PRIVATE com `fies: true` e `melhorNota` 449 (ou `null`) falha com `'O FIES exige nota do ENEM de 450 ou mais.'`; com 450 passa.
  - `migrate` de um save versão 5 devolve versão 6 com `career.enem` igual a `defaultEnem()`.
- [ ] **Step 2:** `npx vitest run src/engine/enem.test.ts` deve falhar (módulo inexistente).
- [ ] **Step 3: Implementar** as interfaces acima. Regras do APPLY_SISU: sorteia o corte do ano de cada opção com `rng.uniform(base − 25, base + 25)`, uma vez por opção, em ordem; aprovado se `ultimaNota ≥ corte`. O `partTime` vale só se `CURSOS[curso].anosMeioPeriodo !== null`; `yearsTotal` segue a mesma regra do `resolveVestibular` atual. Ao aprovar, se `job !== 'none'` o emprego vira `'part'` (curso em meio período) ou `'none'` (integral). Marca `sisuNoAno = true` tanto ao passar quanto ao não passar. No `endYear`, passo 7: `resolveEnem` antes do vestibular, com o registro da nota, e `sisuNoAno = false`. Em `save.ts`: `v5ToV6` acrescenta `career.enem = defaultEnem()` e `version: 6`; o estado novo nasce com `version: 6`. O vestibular continua funcionando nesta task.
- [ ] **Step 4:** `npm test`, `npm run build` e `npx oxlint src` passam.
- [ ] **Step 5: Commit** `feat(motor): ENEM com nota e preparo e SiSU com duas opções`.

### Task 2: Começar aos 17 com jovem aprendiz

**Files:**
- Modify: `src/config/wellbeing.ts` (`IDADE_INICIAL = 17`, novo `IDADE_MAIORIDADE = 18`), `src/engine/state.ts` (registro inicial), `src/engine/actions.ts` (`takeJob`), `src/engine/year.ts` (passagem para 18), `src/engine/events.ts:132` (comentário), testes que assumem 18 anos no início.
- Test: `src/engine/actions.test.ts`, `src/engine/year.test.ts` (ou o arquivo de testes do ano que já existe)

**Interfaces:**
- Produces: `IDADE_MAIORIDADE` em `config/wellbeing.ts`.

**Ajustes da varredura prévia:**
- Também entram: `src/ui/screens/NovoJogo.tsx` (texto "18 anos" fixo → usar `IDADE_INICIAL` e o 3º ano do ensino médio) e os testes que assumem 18 no início (`state.test`, `year.test`, `balance.test`, `App.test`, `Resumo.test`, `retirement.test`).
- `year.test.ts` `RNG_ESPERADO` muda porque o sorteio de encontro só roda dos 18 em diante: recapture o valor e diga o motivo no comentário do teste e no relatório.
- O aviso da promoção aos 18 usa o mesmo `addLog` do `endYear`, para entrar no relatório do ano.

- [ ] **Step 1: Testes que falham:**
  - `startGame(...)`: `age === 17` e primeiro registro `Você tem 17 anos e está no 3º ano do ensino médio.`.
  - TAKE_JOB aos 17: `job === 'part'`.
  - `endYear` de quem tem 17 anos e emprego `'part'`, sem estudo: aos 18, `job === 'full'` e registro `Você fez 18 anos: seu emprego passou a tempo integral.`.
  - O mesmo com `study.partTime === true`: continua `'part'` e sem esse registro.
- [ ] **Step 2:** rodar e ver falhar.
- [ ] **Step 3: Implementar.** Promoção no `endYear` logo depois de `st.age = s.age + 1`, só quando `st.age === IDADE_MAIORIDADE`. Revisar todos os usos de `IDADE_INICIAL` e os testes que fixam 18 como idade inicial. `IDADE_CONHECER` e as outras idades continuam absolutas.
- [ ] **Step 4:** `npm test` (inclusive `balance.test.ts`), `npm run build` e `npx oxlint src` passam. Se o balanceamento sair da faixa, reportar os números antes e depois, sem mexer em limites nesta task.
- [ ] **Step 5: Commit** `feat(motor): jogo começa aos 17 com emprego de jovem aprendiz`.

### Task 3: Orçamento de tempo no motor

**Files:**
- Create: `src/config/tempo.ts`, `src/engine/tempo.ts`, `src/engine/tempo.test.ts`

**Interfaces:**
- Produces (config): `TEMPO` com as chaves `semana, sono, necessidades, empregoIntegral, empregoMeio, estudoIntegral, estudoMeio, ensinoMedio, cursinho, filho, parceiro, assinatura: Partial<Record<SubscriptionId, number>>` (academia 4, clube 3) e `lazer: Record<LeisureId, number>`, mais `POUCO_TEMPO_LIVRE = 10`.
- Produces (motor): `type FatiaTempo = 'trabalho' | 'estudo' | 'familia' | 'lazer'`; `interface ItemTempo { fatia: FatiaTempo; nome: string; horas: number }`; `timeBudget(s: GameState): { estoque: number; itens: ItemTempo[]; usado: number; livre: number }`, com estoque = semana − sono − necessidades.
- Itens: emprego (se `job !== 'none'`: nome `Emprego: <carreira>`; integral 44, meio 20); graduação em andamento (`study`: `Graduação: <curso>`; 40 ou 20); ensino médio enquanto `age < IDADE_MAIORIDADE`; cursinho se `enem.inscrito?.cursinho`; parceiro se `family.partner`; cada filho; academia e clube se assinados; cada lazer de `leisureThisYear`.

**Interfaces consumidas:** `career.enem` (Task 1) e `IDADE_MAIORIDADE` (Task 2). Filhos: conte todos de `family.children`, exceto os que moram com outra pessoa, se o tipo tiver esse campo.

- [ ] **Step 1: Testes que falham:**
  - Jogo novo (17 anos, sem nada): `estoque === 84`, item `Ensino médio` 25 h, `livre === 59`.
  - Emprego integral + 2 filhos + parceiro + cursinho, aos 30: `usado === 44 + 20 + 5 + 12 = 81`, `livre === 3`.
  - Emprego integral + graduação em meio período + 3 filhos + academia: `livre` negativo e igual a `84 − (44 + 20 + 30 + 4)` = −14. Nenhum campo é `NaN`.
- [ ] **Step 2:** rodar e ver falhar.
- [ ] **Step 3: Implementar** (função pura, sem efeito no estado).
- [ ] **Step 4:** `npm test`, `npm run build` e `npx oxlint src` passam.
- [ ] **Step 5: Commit** `feat(motor): orçamento de tempo semanal`.

### Task 4: Tela de Trabalho e Estudo

**Files:**
- Create: `src/ui/screens/carreira/Trabalho.tsx`, `src/ui/screens/carreira/Estudo.tsx`, `src/ui/screens/carreira/Carreira.test.tsx`
- Modify: `src/ui/screens/Carreiras.tsx` (vira contêiner), `src/ui/screens/vida/CartaoCurso.tsx` (só particular e bootcamp, com trava do FIES), `src/ui/screens/vida/EstadoCarreira.tsx`, `src/ui/screens/ComoJogar.tsx`, `src/ui/screens/Vida.test.tsx`, `src/ui/screens/vida/CartaoCurso.test.tsx`, `src/storage/save.ts`, `src/ui/styles.css`
- Delete: `src/storage/seguindo.ts` e a chamada `clearSeguindo()` em `save.ts`

**Interfaces:**
- Consumes: Task 1 (`TAKE_ENEM`, `APPLY_SISU`, `notaMediaEsperada`, `chanceSisu`, `SISU_CORTE`, `FIES_NOTA_MINIMA`, `career.enem`).
- Produces: `Carreiras` com `SubAbas` de rótulo `Carreira`, abas `💼 Trabalho` e `🎓 Estudo`; `Trabalho({ onVerEstudo }: { onVerEstudo(): void })`; `Estudo()`.

**Ajustes da varredura prévia:** a nota média esperada com o cursinho marcado é `notaMediaEsperada(min(preparo + 1, 3))`; sem ele, `notaMediaEsperada(preparo)`. O mockup da spec é só ilustrativo.

- [ ] **Step 1: Testes que falham** (`Carreira.test.tsx`, com `renderWithGame`):
  - Abre em Trabalho. A seção "Disponíveis agora" tem os botões `Aceitar emprego: Sem formação` e `Aceitar emprego: Influenciador`. A seção "Precisam de graduação" lista Professor, Programador e Médico com o requisito e um botão `Ver em Estudo`, que troca para a aba Estudo.
  - Com emprego: aparecem experiência, `Pedir demissão` e a seção `Crescer com cursos extras`; sendo influenciador, também `Comprar equipamento`.
  - Estudo, jogo novo: botão `Inscrever no ENEM`, checkbox `Fazer cursinho` e o texto da nota média esperada (500, e 540 com o cursinho marcado). O passo SiSU mostra `Faça o ENEM para ter uma nota.` e não tem o botão `Inscrever no SiSU`.
  - Estudo com `ultimaNota: 532`: cada curso mostra o corte e a chance (`chanceSisu`); há selects `1ª opção` e `2ª opção` (a 2ª com "Nenhuma"), o checkbox `Estudar e trabalhar (meio período)` e o botão `Inscrever no SiSU`; ao clicar, o resultado (`SiSU: ...`) aparece.
  - Particular com FIES e `melhorNota` `null`: o checkbox `Usar FIES` fica desativado e mostra `O FIES exige nota do ENEM de 450 ou mais.`.
  - Os testes de carreira do `Vida.test.tsx` e o `CartaoCurso.test.tsx` passam a usar o fluxo novo; os que testavam "seguir profissão" e vestibular saem.
- [ ] **Step 2:** rodar e ver falhar.
- [ ] **Step 3: Implementar** com os componentes existentes (`Secao`, `Opcao`, `Numeros`, `SubAbas`, `EstadoCarreira`, `Aprendizado`, `Influenciador`, `EscolhaPagamento`, que já vem do `Vida`). `EstadoCarreira` troca a linha do vestibular por `📝 Inscrito no ENEM deste ano (com cursinho)` e mostra `Última nota do ENEM: N` quando existir. No `ComoJogar`, o cartão de carreiras passa a explicar ENEM, nota e SiSU, mantendo a frase do risco de estudar em tempo integral (há teste). Sai o `storage/seguindo.ts`.
- [ ] **Step 4:** `npm test`, `npm run build` e `npx oxlint src` passam.
- [ ] **Step 5: Commit** `feat(ui): Carreira e estudo em abas de Trabalho e Estudo com ENEM e SiSU`.

### Task 5: Indicador de tempo na tela

**Files:**
- Create: `src/ui/components/Tempo.tsx`, `src/ui/components/Tempo.test.tsx`
- Modify: `src/ui/components/Painel.tsx`, `src/ui/screens/Carreiras.tsx`, `src/ui/screens/carreira/Trabalho.tsx`, `src/ui/screens/carreira/Estudo.tsx`, `src/ui/styles.css`

**Interfaces:**
- Consumes: Task 3 (`timeBudget`, `ItemTempo`, `POUCO_TEMPO_LIVRE`).
- Produces: `BarraTempo()` (barra dividida em Trabalho, Estudo, Família, Lazer e Livre, cada fatia com rótulo e horas escritos, e a lista de itens por fatia) e `TempoDetalhe({ onClose })` (modal "Seu tempo" com `BarraTempo`).

**Ajustes da varredura prévia:** números negativos na tela usam o sinal de menos `−` (U+2212), nos componentes e nos testes.

- [ ] **Step 1: Testes que falham:**
  - O Painel tem o botão `⏳ Livre 59 h/sem` num jogo novo. Ao clicar, abre o diálogo `Seu tempo`, com `Ensino médio` e `25 h`.
  - Com livre negativo (estado da Task 3, −14): o chip mostra `⏳ Livre −14 h/sem` e o detalhe, um alerta `Sem tempo livre (−14 h por semana).`. Com livre entre 0 e 9, aparece `Pouco tempo livre.`.
  - `BarraTempo` aparece no topo de Carreira e estudo.
  - Em Trabalho, cada emprego disponível tem o fato `44 h/sem`, ou `20 h/sem` aos 17. Em Estudo, o cursinho mostra `+12 h/sem`.
- [ ] **Step 2:** rodar e ver falhar.
- [ ] **Step 3: Implementar.** A largura de cada fatia é proporcional às horas sobre o estoque, sem fatia Livre quando ela é negativa. A identidade de cada fatia vem do texto, não só da cor, e o texto usa as cores de texto do tema. O `styles.test.ts` continua passando.
- [ ] **Step 4:** `npm test`, `npm run build` e `npx oxlint src` passam.
- [ ] **Step 5: Commit** `feat(ui): indicador de tempo semanal no painel e na carreira`.

### Task 6: Tirar o vestibular, migrar o save e ajustar o bot

**Files:**
- Modify: `src/engine/types.ts`, `src/engine/actions.ts`, `src/engine/careers.ts`, `src/engine/year.ts`, `src/engine/state.ts`, `src/config/careers.ts`, `src/engine/bot.ts`, `src/storage/save.ts`, testes de motor que usam o vestibular (`actions.test.ts`, `careers.test.ts`) e `src/engine/balance.test.ts` só se precisar recalibrar.

**Interfaces:**
- Removes: `TAKE_VESTIBULAR`, `career.pendingVestibular`, `resolveVestibular`, `vestibularChance`, `CURSINHO_BONUS`, `CURSOS[].chance`.

**Ajustes da varredura prévia:**
- O critério de busca vira: nenhuma referência de código a `TAKE_VESTIBULAR`, `pendingVestibular`, `resolveVestibular`, `vestibularChance` ou `CURSINHO_BONUS` fora da migração e dos testes dela.
- Ordem do bot no ano: primeiro SiSU (se tiver nota e não houver SiSU no ano), depois ENEM (se não tiver estudo nem matrícula). Cursinho só com `preparo < 3`.
- Em `lifestyle()`, a condição do vestibular sai sem substituta (o `job === 'none'` já cobre quem entra em curso integral).

- [ ] **Step 1: Testes que falham:**
  - `migrate` de um save versão 5 com `pendingVestibular: { courseId: 'medicina', cursinho: true, partTime: false }` devolve versão 6 sem `pendingVestibular` e com `enem.inscrito` igual a `{ cursinho: true }`.
  - Bot com a semente 7: em algum momento até os 25 anos ele tem `ultimaNota`, e a partida continua determinística.
  - `grep -ri "vestibular" src` não acha nada fora de textos de registro antigo e dos testes de migração.
- [ ] **Step 2:** rodar e ver falhar.
- [ ] **Step 3: Implementar.** A estratégia do bot: sem graduação, sem estudo e sem inscrição, faz o ENEM com cursinho se tiver dinheiro (senão sem); com nota e sem SiSU no ano, se inscreve com 1ª Licenciatura, 2ª nenhuma e `partTime: e.meioPeriodo`. O corte das assinaturas em `lifestyle()` passa a olhar `enem.inscrito` no lugar de `pendingVestibular`. O resto da estratégia não muda.
- [ ] **Step 4:** `npm test`, `npm run build` e `npx oxlint src` passam. Se `balance.test.ts` sair da faixa, recalibrar só a estratégia do bot e registrar no relatório o antes e o depois de cada métrica.
- [ ] **Step 5: Commit** `refactor(motor): remove o vestibular e migra o save para o ENEM`.
