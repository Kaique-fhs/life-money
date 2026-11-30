# SDD ledger — plan: docs/superpowers/plans/2026-11-29-life-money-plano-1-nucleo.md

Spec: docs/superpowers/specs/2026-11-29-life-money-design.md
Branch: feat/plano-1-nucleo (base main 04c1b77)

Ruling: repositório git criado pelo controlador (git init, commit dos docs em main, branch feat/plano-1-nucleo) em vez de worktree — repo novo e vazio, branch já isola — custo se errado: nenhum, dá para mover depois.
Ruling: Task 1 NÃO roda `git init` (já feito); `.gitignore` já existe e ignora `0 - ideia/` (fotos de app de terceiros não versionadas) e `.superpowers/` — custo se errado: fotos fora do repo, ficam só no disco.

Remote: origin = https://github.com/Kaique-fhs/life-money (público, informado pelo usuário). main e feat/plano-1-nucleo enviados. Ruling: push do branch de feature ao fim de cada task aceita (o usuário deu o repo); nunca push/merge em main sem pedir — custo se errado: commits visíveis no repo público.

## Pré-voo
(ver preflight.md)

## Tasks
Pré-voo: kfh-revisor-codigo, tabela em preflight.md (2 bloqueia, 11 corrigir, 8 sugestão). Todos os bloqueia/corrigir corrigidos no texto do plano antes da Task 1:
Ruling F2: configs careers/lifestyle/wellbeing nascem nas Tasks 5/6/7 (Create), T3 só economy+taxes — dependem dos tipos da T4 — custo se errado: nenhum.
Ruling F5/F10: App envolve GameProvider; método startNewGame(name, avatar) chama startGame(..., newSeed()) — custo: renome simples.
Ruling F1: T1 sem git init, defineConfig de vitest/config, types no tsconfig.app.
Ruling F3: recusa por saldo em toda ação que cobra na hora + vestibular duplicado; testes na T9.
Ruling F4: loadGame valida forma mínima; teste {version:1}.
Ruling F5b/F17: testes de UI ajustados (valores únicos, nó de texto único, clicar aba).
Ruling F7: T14 modifica Painel.tsx.
Ruling F8: advanceStudy avança antes de mover pendingStudy (yearsDone=0); teste novo.
Ruling F11: experiência LINEAR, conforme spec 6.5 (a spec manda): professor exp2 = 468000, programador exp8 = 1176000, exp10 = 1200000 — custo se errado: só balanceamento.
Ruling F11b: custos proporcionais a valor de bem sem price(); teste com priceIndex 1,045.
Ruling F16: setHousing/buyHouse com casa própria retornam erro.
Sugestões (8) não aplicadas; ficam em preflight.md para a revisão final.
Task 1: dispatched (BASE 1232ad1, implementer aa1e605ed127ebff8)
Task 1: complete (commits 1232ad1..546a719, review clean; 4 Minor: lint/oxlint do template, engines Node>=22.12, vite/client em types, estética .gitignore — anotados para revisão final). ⚠️ verificados pelo controlador: trailer Opus 5.5 ok, npm test 1/1, build ok.
Task 2: dispatched (BASE 546a719)
Task 2: complete (commits 546a719..ad51b33, review clean; Minor: newSeed sem teste, Math.round em negativos, years<=0, fixedRng([]) — p/ revisão final)
Task 3: dispatched (BASE ad51b33)
Task 3: complete (commits ad51b33..532e922, review clean; Minor: bordas de IR/INSS sem teste — p/ revisão final). Controlador rodou suíte.
Task 4: dispatched (BASE 532e922)
Task 4: complete (commits 532e922..9c67e18, review clean)
Task 5: dispatched (BASE 9c67e18)
Ruling T5: extra de plantão do médico × priceIndex só; penalidades sobre o total; residência não conta experiência — spec 6.1 "renda extra estável" — custo: balanceamento.
Ruling T5: influenciador sem demanda/qualificação, um sorteio por renda anual — spec 6.1 renda volátil — custo: balanceamento.
Task 5 concern (tuitionThisYear inclui FIES): resolvido pelo plano — T6 só lança 'Mensalidade' para particular sem FIES; T8 usa a mensalidade para somar ao principal do FIES. Nota p/ T9: curso_online aplica na hora (não entra em inProgress).
Task 5: review — 1 Important (annualNetIncome zera meio período com current null) → fix round 1 enviado ao implementador.
Task 5: minor (deferred): bootcamp vira false ao formar em computação; viral exige job full; partTime sem anosMeioPeriodo cai em anos.
Task 5: fix round 1/5 (1 addressed, 0 open; commits 952a65e..15c4d29)
Task 5: complete (commits 9c67e18..15c4d29, review clean after 1 fix round)
Task 6: dispatched (BASE 15c4d29)
Task 6: complete (commits 15c4d29..b72dd2b, review clean). minor (deferred): setHousing p/ mesma moradia; teste inflação sem custo de vida/transporte.
Task 7: dispatched (BASE b72dd2b)
Task 7: review approved, mas ⚠️ confirmado como gap real vs spec 6.7 (faixas de idade 'até' inclusivo: 40→-2, 60→-4) → fix round 1. minor (deferred): bordas 22/24 sem teste.
Task 7: fix round 1/5 (1 addressed, 0 open; a364e71..4902b26)
Task 7: complete (commits b72dd2b..4902b26, review clean after 1 fix round)
Task 8: dispatched (BASE 4902b26)
Ruling T8: renda do ano = linha de renda da abertura; limite = round(0,5 × renda anual / 12) sem monthlyGross — evita consumir o rng do influenciador no fechamento e mantém determinismo — custo se errado: limite ~8% maior para CLT (13º).
Ruling T8: ordem do rng fixada (abertura: demanda→renda; fechamento: saúde→vestibular→carreira→morte).
Task 8 concerns: (1) estresse de parcelas não conta parcela do último ano — minor deferred; (2) FIES sem juros na carência — conforme spec; (3) falência antes de morte — ordem do plano; (4) formatura FIES por yearsDone+1>=yearsTotal — aceito; (5) events sem 'Fim' — aceito, FimDeJogo mostra motivo; (6) passos 7-9 pulados em gameOver — aceito.
Task 8: complete (commits 4902b26..2ecf837, review clean). minor (deferred): faltam testes de venda forçada da casa, juros do cheque especial, peakNetWorth; incomeOfYear acoplado ao prefixo do label.
Task 9: dispatched (BASE 2ecf837)
Task 9 concerns: (1) ENROLL_PRIVATE recusa com vestibular pendente — aceito; (2) TAKE_JOB 'full' durante estudo meio período — Ruling: conflita com spec 6.1 ('o salário cai para meio período') → vira achado do fix loop; (3) qualificação exige job full — aceito; (4) ordem formação antes de estudo — aceito.
Task 9: review — 1 Important (TAKE_JOB full durante estudo meio período, spec 6.1) → fix round 1. minor (deferred): qualificação aceita sem_formacao; equipamento não exige ser influenciador; ENROLL_PRIVATE com vestibular pendente usa msg de curso em andamento.
Task 9: fix round 1/5 (1 addressed, 0 open; 50cb24d..b0eb0ab)
Task 9: complete (commits 2ecf837..b0eb0ab, review clean after 1 fix round)
Task 10: dispatched (BASE b0eb0ab)
Task 10: complete (commits b0eb0ab..2bdd409, review clean). minor (deferred): isEntry não valida enums career/reason.
Task 11: dispatched (BASE 2bdd409)
Task 11 concerns: TDD fora de ordem (compensado com mutação) — anotado; oxlint-disable em useGame — aceito; demais aceitos.
Task 11: complete (commits 2bdd409..bde3e21, review clean). minor (deferred): onClose inline no Modal re-foca; dispatch sem jogo não mostra aviso; key=índice. Ruling: contraste verde #1F9D6B/vermelho sobre cartão < AA (restrição global) — plan-mandated vs constraint; corrigir na onda final escurecendo as cores de texto (manter tons para fundos) — custo: ajuste de CSS.
Task 12: dispatched (BASE bde3e21)
Task 12: complete (commits bde3e21..c06546b, review clean). Ruling: na T14, App passa onShowRankings e FimDeJogo ganha botão 'Ver extrato do último ano' (lastReport) — o extrato final some quando o jogo acaba. minor (deferred): 'Saldo do ano' redundante.
Task 13: dispatched (BASE c06546b)
Task 13: complete (commits c06546b..40be4ab, review clean). minor (deferred): Transporte recalcula custo do carro com Math.round em vez do helper; estado hipotético herda bootcamp/viral; faltam testes de FIES/meio período/cursinho na UI.
Task 14: dispatched (BASE 40be4ab)
Task 14: complete (commits 40be4ab..c382e7c, review clean). minor (deferred): loadEntries a cada render; tabpanel sem aria-labelledby/aria-controls; Fragment desnecessário.
Revisão final: dispatched
Verificação visual (controlador, Chrome, localhost:5199): criação de personagem → Resumo → Fim do ano → extrato → aba Vida ok; recarregar mantém Ano 2 (save ok); sem erros no console. Não deu para reduzir a janela a 360px (resize sem efeito) — largura mobile não verificada no navegador. Achado visual: campo Nome aparece escuro sobre cartão claro (color-scheme dark herdado do template) — enviar para a onda de correção final.
Revisão final (kfh-revisor-final, Opus): Não pronto — 3 Important (falência sem aviso/saída; ranking duplicado após fechar aba; contraste AA/alvos 44px) + 2 do ledger (Ruling contraste; testes T8 de juros/venda casa/peak). Arquivo: final-review.md.
Ruling final-1: manter a regra de falência do motor (spec 6.8) e corrigir pela informação: mostrar custo mensal total ao sair dos pais, limite do cheque especial na UI, aviso de risco de falência na prévia, alerta na matrícula particular sem FIES — custo se errado: jogador ainda pode falir, mas avisado.
Ruling final-2: RankingEntry.id passa a ser o id estável da partida (nome|idade|rngState) e addEntry ignora id repetido — custo: nenhum.
Ruling final-3: dois pares de cores (texto em fundo claro e em fundo escuro) com contraste ≥4,5:1; checkboxes com alvo ≥44px; color-scheme claro nos inputs — custo: só CSS.
Ruling final-4: incluir na onda os minors baratos (custo de vida nunca positivo, FELICIDADE_MINIMA_ANO no lugar de 50, comentário INSS 2025 como valor inicial); balanceamento (esgotamento antes dos 41) vai para o Plano 6 — custo: jogo difícil até lá.
Onda final: 4 commits c382e7c..dc0fa5e; re-revisão: 5/5 ADDRESSED; 1 Important novo residual.
Final: parked — aviso de risco de falência compara saldo antes dos juros (o fechamento aplica ~152% antes do limite), então avisa tarde; teste Resumo.test.tsx:391-396 trava o comportamento — Ruling: não há segunda onda; real e carregado para o Plano 2 (Banco), que reescreve cheque especial e terá a projeção de fim de ano (projectedCashAfterInterest) no motor — custo se errado: jogador pode falir com aviso de "conta negativa" em vez de "risco de falência" até o Plano 2.
Final minors (deferred p/ Plano 2/6): texto "abaixo de 50" literal; "~152%" fixo no texto; ordem de imports em year.ts; linha em branco em styles.test.ts; prévia não projeta custos/saúde; balanceamento (esgotamento antes dos 41).
