# Decisões tomadas pelo Claude no Plano 6 (Acabamento)

- Ruling P1: TabBar segue button + aria-current (sem role=tab/aria-controls).
- Ruling P2: tutorial só em jogo novo; Task 1 ganha App.test.tsx, rankings.ts (clearRankings), GameContext.tsx e tutorial.css.
- Ruling P3: Modal corrige refoco e ganha Modal.test.tsx (Task 3).
- Ruling P4: PWA com globPatterns de svg/png/webmanifest, teste sem build via pwaConfig.ts, fallback manual se o plugin não aceitar vite 8; npm install só no worktree da Task 2.
- Ruling P5: .worktrees no gitignore/vitest/oxlint (commit de preparo).
- Ruling P6: bot definido passo a passo; linha de base antes de mexer; 100 sementes, 120 s; meta inalcançável → DONE_WITH_CONCERNS.
- Ruling T4a: JURO_REAL [0,03; 0,06] mantido — média brasileira de longo prazo ~5% (partida de 50–60 anos), anos recentes 7–10% são exceção — custo se errado: renda fixa rende menos que o real atual; reverter é um número.
- Ruling T4b: CUSTO_VIDA_SOZINHO_MENSAL 1.200 e ALUGUEL economica 1.000 mantidos — plausíveis em interior/periferia — custo: sair de casa fica mais fácil que numa capital.
- Ruling final-1: decisões do usuário não são balanceamento — restaurar −5 carro, −5 aluguel, −10 pais, −5 lazer e recalibrar só valores não decididos; metas podem relaxar até 8% falência 18–25 e 20% esgotamento <41 — custo: jogo um pouco mais duro.
- Ruling final-2: estudo em tempo integral mantido como regra; UI passa a sugerir meio período por padrão e avisa o risco; bot em tempo integral só mede — custo: quem escolhe tempo integral ainda pode falir cedo (avisado).
- Ruling final-3: onda inclui os minors de texto do tutorial/independência (ADR-001), foco do carrossel, emenda da spec 6.7 (envelhecimento/gasto médico) e documentos.
- Ruling final-4: aceito o bot novo (financia casa econômica, alterna lazer, assina streaming) — com as penalidades decididas, um jogador razoável precisa sair do aluguel; reflete a estratégia que a spec quer premiar — custo: a meta mede um jogador mais esperto.
- Ruling final-5: valores recalibrados (restaurante +4, viagem nacional +8, casa econômica R$ 150 mil, custo de vida sozinho R$ 1.700, envelhecimento −4/−6 como na spec) aceitos — plausíveis — custo: viagem nacional quase igual à internacional (+8 × +10).

## Minors adiados
- Task 3: complete (commits e7c03b1..7ac8871, review clean). ⚠️ verificação visual a 360px pendente — controlador faz no navegador depois da junção. minor (deferred): url absoluta do fundo (ok com base '/'); título de teste impreciso; comentário invertido em Modal.test.
- Task 2: complete (commits e7c03b1..c50b404, review clean). ⚠️ offline real no navegador pendente (controlador). minor (deferred): hrefs absolutos com base '/'; maskable só SVG; teste não confere purpose; npm audit 4 moderadas transitivas (build-time).
- Task 1: complete (commits e7c03b1..3d69a24, review clean). minor (deferred p/ T5): 'quatro seguros' literal; VERSAO_SAVE=5 local (exportar do motor); foco/setas no carrossel.
- Task 4: complete (commits e7c03b1..6401ce7, Important adjudicados por ruling). minor (deferred): margem apertada da meta de falência (2% vs 5%); FI mediana aos 78 apoiada no INSS; comentário do partTime no bot; literais 0,1/0,5 em events.test.
- Task 5: complete (commits e2543bb..986a96d, review clean). minor (deferred): teste v5 sem JSON congelado; migrate com 5 literal; derivação do tutorial sem teste.
- Final minors (deferred): estilo de aria-disabled no carrossel; viagem nacional +8 quase igual à internacional +10.
