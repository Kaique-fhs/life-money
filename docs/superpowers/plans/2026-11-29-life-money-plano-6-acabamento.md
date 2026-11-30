# Life Money — Plano 6: Acabamento — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tutorial "Como jogar", menu completo (Configurações), PWA instalável e offline, visual próprio com fundo urbano e acessibilidade a 360px, balanceamento por simulação e a limpeza das pendências menores dos Planos 1–5.

**Architecture:** As Tasks 1–4 são **independentes** e rodam **em paralelo**, cada uma num worktree próprio criado a partir do branch `feat/plano-6-acabamento` (`.worktrees/p6-<nome>`; Tasks 1, 3 e 4 com `node_modules` ligado por junção ao da raiz; a Task 2 roda `npm install` no próprio worktree, com `node_modules` separado). Antes de criar os worktrees, o controlador faz um commit de preparo: `.worktrees/` no `.gitignore`, `test.exclude` do vitest com `.worktrees/**` e `ignorePatterns` do oxlint com `.worktrees`. Cada uma é revisada sozinha e depois juntada no branch do plano, na ordem 1 → 2 → 3 → 4, com a suíte rodada a cada junção. A Task 5 (pendências) roda depois, sozinha, sobre o resultado.

**Tech Stack:** o mesmo; a Task 2 acrescenta `vite-plugin-pwa` (única dependência nova).

**Spec:** `docs/superpowers/specs/2026-11-29-life-money-design.md` — 6.3, 6.15, 6.16, 3 (PWA), 2 (antiobjetivos). ADR em vigor: `docs/ams/adr/ADR-001-*.md`. Pendências: `docs/superpowers/rulings/plano-*.md`.

## Global Constraints

- Interface inteira em português do Brasil; valores com `formatBRL`/`formatPct`; texto sem número fixo vindo da config (o tutorial tira os números da config).
- Motor puro, centavos inteiros, rng só pelos fluxos que já existem; nenhum sorteio novo neste plano.
- Arte, ícones e nomes **próprios** (SVG feito à mão neste projeto); nada das fotos de `0 - ideia/` nem do BitLife.
- Mobile-first: funciona de 360px até desktop; alvos ≥ 44px; contraste AA (pares de cor em `styles.test.ts`).
- Cada task só toca os arquivos da sua lista (para as junções em paralelo não conflitarem). Se precisar de outro arquivo, pare com NEEDS_CONTEXT.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Primeira partida mostra o tutorial uma vez só** (só em jogo novo, nunca ao carregar save); o menu sempre o reabre. Teste na Task 1.
2. **Offline depois do primeiro acesso** (service worker gerado no build; manifest válido com nome, cores e ícones). Teste na Task 2 (arquivos no `dist`).
3. **360px**: nenhuma barra de rolagem horizontal; as 5 abas cabem; números grandes não estouram. Teste na Task 3 (CSS) e verificação no navegador.
4. **Balanceamento**: com uma estratégia razoável simulada em 100 sementes, a mediana da idade de fim de jogo passa dos 60 anos e a falência aos 18–25 fica abaixo de 5%. Teste na Task 4.
5. **Pendências da Task 5 não quebram saves**: save v5 continua carregando. Teste na Task 5.

---

### Task 1: Tutorial "Como jogar" e Configurações (paralela)

**Files (só estes):** Create `src/ui/screens/ComoJogar.tsx`, `src/ui/screens/ComoJogar.test.tsx`, `src/ui/screens/Configuracoes.tsx`, `src/ui/tutorial.css` (estilos só do carrossel, importado por `ComoJogar.tsx`), `src/storage/prefs.ts`, `src/storage/prefs.test.ts`. Modify `src/ui/screens/Menu.tsx`, `src/ui/App.tsx` (só o bloco das sobreposições e o primeiro acesso), `src/ui/App.test.tsx`, `src/storage/rankings.ts` (`clearRankings()`), `src/storage/rankings.test.ts`, `src/ui/GameContext.tsx` (sinal de jogo novo).

- `prefs.ts`: chave `lifemoney.prefs.v1` com `{ tutorialVisto: boolean }`; `loadPrefs()`, `savePrefs()` tolerantes a erro (como `save.ts`).
- `ComoJogar`: carrossel acessível (botões `Anterior`/`Próximo`, `aria-live="polite"`, indicador `3 de 19`) com os cartões da spec 6.15, nesta ordem: Objetivo, Felicidade, Saúde, Ciclo do ano, Carreiras e estudo, Salário e educação, Seguros, Inflação e Selic, Banco, Empréstimo e financiamento, Renda fixa, Ações e dividendos, FIIs, Imóveis, Cripto, Ouro, Família, Imprevistos, Aposentadoria. Cada cartão: título e 2–4 frases curtas com números **lidos da config** (ex.: Felicidade cita `FELICIDADE_MINIMA_ANO` e as perdas de `SEM_CARRO`, `ALUGUEL`, `SEM_MORADIA`, `SEM_LAZER`; Banco cita `formatPct(compound(CHEQUE_ESPECIAL_JUROS_MES, 12))` e o rotativo; Aposentadoria cita `META_INDEPENDENCIA`, `RETIRADA_SEGURA`, `IDADE_INSS`). Botão `Fechar`.
- `App`: abre `ComoJogar` **só quando um jogo novo é criado** (`startNewGame`, nunca ao carregar um save) e `tutorialVisto` é false; grava `tutorialVisto: true` ao fechar. Os testes de `App.test.tsx` que criam personagem passam a fechar o tutorial (ou montam `prefs` com `tutorialVisto: true`).
- `Menu`: botões `Novo jogo`, `Rankings`, `Imprevistos possíveis` (já existe), `Como jogar`, `Configurações`.
- `Configuracoes`: `Rever tutorial`, `Apagar rankings` (com confirmação em duas etapas, como o `Novo jogo`) e a versão do save.
- Os testes do tutorial comparam com o valor **lido da config** (nunca um número literal), porque a Task 4 pode mudar a config.
- Testes: `mostra o tutorial na primeira partida e não de novo`; `não abre ao carregar um save`; `menu abre o tutorial`; `carrossel anda e mostra 19 cartões`; `cartão de felicidade usa o mínimo da config`; `apagar rankings pede confirmação`; `prefs com JSON quebrado volta ao padrão`.
- Commit `feat(ui): tutorial Como jogar e Configurações`.

### Task 2: PWA instalável e offline (paralela)

**Files (só estes):** Modify `package.json`, `package-lock.json`, `vite.config.ts`, `index.html`. Create `src/pwaConfig.ts` (as opções do PWA, importadas por `vite.config.ts`), `public/icone.svg`, `public/icone-192.png`, `public/icone-512.png`, `public/icone-mascara.svg`, `src/pwa.test.ts`.

- `vite-plugin-pwa` com `registerType: 'autoUpdate'`, manifest `{ name: 'Life Money', short_name: 'Life Money', lang: 'pt-BR', start_url: '.', display: 'standalone', background_color: '#0F1626', theme_color: '#0F1626', icons: [...] }` e precache de todos os arquivos do build **incluindo `svg`, `png` e `webmanifest`** (`workbox.globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}']`), para o fundo e os ícones funcionarem offline. Se o `vite-plugin-pwa` não aceitar o vite 8 instalado, use a alternativa sem dependência: `public/manifest.webmanifest` + `public/sw.js` escrito à mão (cache-first da lista de arquivos do build gerada por um plugin Vite pequeno em `vite.config.ts`), e registre a escolha no relatório.
- Ícone próprio: moeda estilizada amarela (`#FFC83D`) com um "L" e um gráfico subindo, em SVG desenhado à mão; os PNG são gerados a partir do SVG por um script descartável (não vai para o repo) ou desenhados direto — documente como foram gerados no relatório.
- `index.html`: `theme-color`, `apple-touch-icon`, `description`.
- Teste (`src/pwa.test.ts`, **sem rodar o build**): importa `src/pwaConfig.ts` e afirma os campos do manifest e os `globPatterns`; confere com `fs` que os ícones existem em `public/`. Verificação manual: `npm run build && npm run preview`, abrir, ficar offline e recarregar (anote no relatório).
- Commit `feat(pwa): manifest, ícones próprios e funcionamento offline`.

### Task 3: Visual próprio e acessibilidade a 360px (paralela)

**Files (só estes):** Modify `src/ui/styles.css`, `src/ui/styles.test.ts`, `src/ui/components/TabBar.tsx`, `src/ui/components/Modal.tsx`. Create `public/fundo-cidade.svg`, `src/ui/components/Modal.test.tsx`.

- Fundo urbano próprio: silhueta de prédios em SVG (`public/fundo-cidade.svg`) sobre o gradiente atual, fixo no rodapé, com opacidade baixa (não atrapalha o contraste).
- Tipografia: números grandes e tabulares no painel (`clamp()` para não estourar a 360px); `overflow-wrap: anywhere` nos valores.
- TabBar: 5 abas cabem em 360px (ícone em cima, texto pequeno embaixo); **continuam `button` com `aria-current="page"`** (testes existentes clicam por `getByRole('button', ...)`; não troque por `role="tab"`); foco visível (`:focus-visible` com contorno amarelo).
- Modal: corrija o efeito que refoca o botão Fechar a cada rerender (`onClose` nas dependências: guarde o `onClose` numa ref e foque só ao montar); foco preso dentro do modal enquanto aberto, `Esc` fecha, foco volta ao elemento que abriu.
- `prefers-reduced-motion`: sem transições.
- Testes em `styles.test.ts`: contraste dos pares novos; regra de `:focus-visible`; `max-width`/`overflow-x: hidden` no `body`. Testes do Modal em `Modal.test.tsx`: `Esc fecha`, `foco volta a quem abriu`, `rerender não rouba o foco de um campo dentro do modal`.
- Verificação no navegador a 360px (redimensionar a janela ou usar o modo de dispositivo): anote no relatório.
- Commit `feat(ui): fundo urbano próprio, abas que cabem em 360px e acessibilidade dos modais`.

### Task 4: Balanceamento por simulação (paralela)

**Files (só estes):** Create `src/engine/balance.test.ts`, `src/engine/bot.ts`. Modify `src/config/*.ts` (só valores, nunca nomes) e os testes que afirmam valores de config que mudarem.

- `bot.ts`: `playYear(s): GameState` — estratégia "jogador razoável" puramente sobre ações do motor, nesta ordem a cada ano: dispensa cartões de imprevisto (`DISMISS_CARD`) e recusa oportunidades; enquanto não tem curso nem formação, presta vestibular de licenciatura com cursinho só se o saldo pagar (repete todo ano até passar), senão aceita emprego sem formação; formado, aceita o emprego da carreira; faz lazer `restaurantes` **só se `cash` cobrir o custo**; sai da casa dos pais para o aluguel econômico quando a sobra do ano cobre o custo total (`moveOutMonthlyCost × 12`) com folga de 20%; liga academia e plano de saúde quando sobra; investe 20% da sobra positiva em Tesouro Selic; compra carro popular à vista quando o saldo passa de 2× o preço; quita o rotativo (`PAY_CARD`). Sem sorteio próprio.
- Itens de balanceamento herdados dos Planos 4 e 5 (só valores de config): chance de divórcio (~55% em 40 anos), oportunidades que sempre compensam (colecionador rende ~1,75× em 3 anos), chance de demissão igual para todas as profissões (pode virar valor por carreira só se já houver campo de config; senão registre no relatório).
- **Antes de mexer em qualquer valor**, rode a simulação com a config atual e anote a tabela (linha de base) no relatório.
- `balance.test.ts` (timeout de 120 s): roda **100** sementes até o fim e afirma as metas do Review Focus 4 (mediana da idade final > 60; falência entre 18 e 25 anos < 5%; esgotamento antes dos 41 < 15%; independência financeira atingida por 10% a 60% das partidas). Imprime uma tabela-resumo no relatório.
- Ajuste **só valores de config** até as metas passarem; registre cada valor mudado, o antes e o depois, e o porquê no relatório. Não mude regras. Se uma meta for inalcançável só com valores, pare com DONE_WITH_CONCERNS e a tabela (o controlador decide). Testes que quebrarem por afirmarem valor de config: ajuste para ler a constante (lista fechada: os que `grep` encontrar com o valor antigo); testes `RNG_ESPERADO` só mudam se o número de sorteios mudar — nesse caso atualize com comentário.
- Commit `chore(balanceamento): simulação de 200 partidas e ajuste dos valores iniciais`.

### Task 5: Pendências dos Planos 1–5 (depois das Tasks 1–4 juntadas)

**Files:** os que as pendências citarem.

- Leia `docs/superpowers/rulings/plano-2..5*.md` (minors adiados) e o ledger do Plano 1 em `.superpowers/sdd/2026-11-29-life-money-plano-1-nucleo/progress.md` (e `docs/handoff.md`). Corrija os que ainda valem e custam pouco; para os demais, escreva por que ficaram (uma linha cada) em `docs/superpowers/rulings/plano-6-pendencias.md`.
- Obrigatórios: textos desatualizados pelo ADR-001 (`Carteira.tsx` "só com a conta positiva"); campos de valor que não limpam depois da operação (Investir); duplicação da faixa de custo do filho e da pensão na UI (exportar do motor); `próxima parcela R$ 0,00` em dívida em carência; `loadEntries` a cada render nos Rankings.
- Teste: `save v5 do Plano 5 continua carregando` e a suíte inteira verde.
- Atualize `docs/handoff.md` com o estado final (todos os planos prontos) e o que ficou para depois.
- Commit `fix: pendências menores dos planos 1 a 5`.
