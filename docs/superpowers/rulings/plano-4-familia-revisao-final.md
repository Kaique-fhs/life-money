# Revisão final — Plano 4 (Família) — feat/plano-4-familia 0fa9658..913d672

Revisor: kfh-revisor-final (Opus). Só leitura. `npx vitest run` no HEAD 913d672: 30 arquivos, 354 testes, todos verdes.
Simulações descartáveis feitas no scratchpad, fora da árvore (cenários A, B, D e E citados abaixo).

**Veredito: Não pronto** (2 Important).

### Aderência à spec

Cobertos pela spec 6.10 e 6.7, com código e teste:
- Encontro aleatório, namoro com custo e felicidade, pedido depois de 1 ano, festa simples ou grande, regime escolhido no pedido.
- Comunhão: salário do cônjuge na renda e nos limites. Separação: contribuição de metade da moradia e do custo de vida, fora dos limites.
- Divórcio com chance que sobe com estresse e infelicidade, partilha na comunhão, pensão de 20%.
- Filhos por faixa, escola e faculdade, saída aos 22 anos. −5 com 2 filhos em casa econômica.
- Felicidade: velhice, casamento +10, nascimento +15, divórcio −25, lazer em família em dobro.
- Tela final com a família (6.13).

Adiados pelo plano, de forma legítima: plano de saúde cobrindo filhos e filho doente (Plano 5).

Divergências:
- A spec 6.10 diz que o salário do cônjuge na comunhão conta "na meta". O ruling diz que não, para ficar coerente com o ADR-001. O ruling está certo, mas a spec 6.10 não foi emendada. O ADR-001 só emenda 6.8 e 6.13 (Minor M7).
- Review Focus 3 pede "nunca da metade de um patrimônio negativo". O código divide sim quando o patrimônio na data do casamento era negativo (Important I1).
- A spec diz "depois de 1 a 3 anos". Só existe o mínimo de 1 ano, o que é aceitável.
- Nada foi construído fora do pedido.

Global Constraints:
- Centavos inteiros: ok.
- Motor sem `Math.random`, window ou React: ok.
- Sorteios só depois de `bankEvents`: ok (`year.ts:192-196`).
- Números na config com "valor inicial": ok.
- Nomes da lista: ok.
- Textos de UI montados com números da config (`NAMORO_MIN_ANOS`, `CHANCE_CONHECER`, `PENSAO_FRACAO`, `IDADE_MAX_FILHO`): ok.
- Trailer: o commit 2003eb8 traz "Sonnet 5.5" (aceito no ledger).

Review Focus:
1. Save v3→v4: coberto (`save.test.ts`, v1, v2 e v3 até a v4, recusa de v4 sem `family`).
2. Comunhão nos limites: coberto para `creditLimit`, `cardLimit` e `maxLoan`. O teto de 30% do financiamento só é coberto de forma indireta, via `incomeOfYear`.
3. Partilha e pensão: cobertas para os casos positivos. Falta o caso de patrimônio negativo na data do casamento, e esse caso falha (I1).
4. Filho de 22 anos sai e a pensão termina: coberto.
5. Ações inválidas: coberto (pedir sem namoro e antes de 1 ano, divorciar solteiro, filho sem casar, `SET_SCHOOL` com índice inválido).

### Integração entre tasks

- **Renda do cônjuge × limites × meta:** `incomeOfYear` passou a somar `Salário do cônjuge` (T1). Os limites consomem isso corretamente. Mas `familyCostLines` recebe `netIncome` como "renda de trabalho do jogador" para a pensão, e dois consumidores passam `incomeOfYear`, que agora inclui o cônjuge:
  - `retirement.ts:13` (`annualExpenses`, a meta);
  - `Familia.tsx:41,46` (pensão e gasto mostrados).

  `openYear` (`year.ts:50`) passa só a renda do jogador. O ledger da T1 adiou isso como "pensão só existe sem cônjuge". A premissa é falsa: quem se divorcia com filho menor e casa de novo em comunhão tem pensão e cônjuge ao mesmo tempo (I2).
- **Custos da família × `annualCostLines` × `baseCostLines` × UI:**
  - `annualCostLines = base + familyCostLines(base)`: ok. A contribuição na separação lê os rótulos `Custo de vida`, `Aluguel` e `Condomínio e IPTU`, que batem com `baseCostLines`.
  - A UI duplica a faixa e o custo do filho (`Familia.tsx:21`) em vez de usar o motor (M5).
- **Ordem do rng:** a família vem depois de `bankEvents` e antes de `advanceEconomy`. O consumo é condicional, mas depende só do estado, então é determinístico.
  - O teste de idade 70 prova que a ordem anterior foi preservada.
  - `RNG_ESPERADO` (idade 18) foi atualizado com comentário, conforme o ruling P5.
- **Flags de felicidade:**
  - `marriedThisYear` (ação) e `divorcedThisYear` (ação) são lidos no mesmo fechamento.
  - Divórcio e nascimento sorteados vêm depois da felicidade e entram no fechamento seguinte.
  - O zeramento em `year.ts:139` vem logo depois da felicidade.
  - Há testes para os dois casos.
- **Dinheiro da família no fechamento:**
  - A partilha e a ajuda da velhice entram em `closing` e mexem em `cash` depois de `bankClose`, `forcedSale` e da checagem de independência. `peakNetWorth` e `netWorthHistory` são calculados depois, então ficam coerentes.
  - O efeito colateral é que um débito grande cai no cheque especial e só é visto pelo banco no fechamento seguinte, com juros antes da venda forçada (I1).
- **Save v1..v4:** a cadeia `v1→v2→v3→v4` está correta, e v4 exige `family`.

### Triagem do ledger (item → bloqueia | pode ficar — motivo)

Rulings:
- Sorteios da família no rng principal depois de `bankEvents` → **pode ficar**. Correto e testado.
- Salário do cônjuge não reduz a meta → **pode ficar**. Coerente com o ADR-001. Falta emendar o texto da spec 6.10 (M7).
- Filhos vão com o ex e o jogador paga pensão de 20% → **pode ficar**. É a regra da spec.
- Partilha sai em dinheiro da conta e pode deixar a conta negativa → **bloqueia**. O custo real não é "pode levar ao cheque especial": no fechamento seguinte os juros de ~152% ao ano vêm antes da venda forçada.
  - Simulação A: R$ 1 milhão em CDB, divórcio, jogador sem agir.
  - Resultado: conta −R$ 480 mil, juros de −R$ 728.721, venda forçada e **falência aos 50**.
  - É um sorteio de 2% ao ano sem culpa do jogador (I1).
- Pedido de casamento sempre aceito → **pode ficar**.
- P1 a P8 e P10 → **podem ficar**. Foram aplicados e conferem com o código.
- P9 (contribuição na separação reduz a meta) → **pode ficar**. É coerente com o ADR-001. O custo é o FI mais cedo para quem casa em separação, e um divórcio depois disso pode desequilibrar o aposentado (balanceamento, Plano 6).

Minors adiados:
- T1, `annualExpenses` passa `incomeOfYear`, com cônjuge → **bloqueia**. A premissa do ledger é falsa. Simulação D: recasado em comunhão com engenheira(o), pensão ativa e sem salário próprio. `annualExpenses` deu R$ 87.700, quando o correto seria R$ 63.000: a meta sobe R$ 617 mil e a UI mostra uma pensão errada (I2).
- T1, faltam testes de pensão com comunhão → **bloqueia**, junto com a correção de I2. O teste de contribuição morando com os pais → **pode ficar**: os rótulos já são cobertos.
- T2, sem teste de `endYear` com `Partilha do divórcio` no `lastReport` → **corrigir na onda**, junto com I1, que mexe nesse caminho. Sozinho, não bloquearia.
- T2, parâmetro `reason` sem uso → **pode ficar**. Inofensivo.
- T2, streak `family:casado` obsoleto por 1 ano → **pode ficar**. Um novo casamento leva no mínimo 2 fechamentos, e o streak cai antes.
- T3, sem teste de nascimento com filhos existentes → **pode ficar**. O código envelhece antes do nascimento de forma explícita (`family.ts:134`).
- T3, teste da velhice não distingue `cash` de `netWorth` → **pode ficar**. Baixo risco.
- T4, `Familia.tsx` duplica a faixa e o custo do filho → **corrigir na onda** (M5). A duplicação da pensão some com a correção de I2.
- T4, o (?) do regime fica na regra geral → **pode ficar**. A regra explica os dois regimes.
- T4, sem teste de UI de faculdade (`SET_SCHOOL college`) → **pode ficar**. O motor cobre `college` em `family.test.ts`.
- T2, trailer "Sonnet 5.5" no 2003eb8 → **pode ficar**. É cosmético, e reescrever o histórico custa mais.

### Problemas

#### Critical
Nenhum.

#### Important

**I1 — Partilha do divórcio pode zerar o jogador e divide patrimônio negativo.** `src/engine/family.ts:94` e `src/engine/family.ts:89-102` (`divorceCore`), chamado em `src/engine/year.ts:193-196`.

Por que importa:
- (a) A partilha é debitada de `cash` no fechamento, depois de `bankClose` e `forcedSale`. No ano seguinte, `bankClose` cobra juros do cheque especial (8% ao mês composto, ~152% ao ano) sobre todo o saldo negativo **antes** da venda forçada.
  - Um divórcio sorteado com o patrimônio investido leva à falência quem não reage durante o ano (simulação A).
  - Um sorteio de 2% a 12% ao ano não deveria encerrar o jogo.
- (b) Com `netWorthAtMarriage` negativo (FIES na data do casamento), `max(0, NW − NW0)/2` cobra partilha mesmo com o patrimônio atual negativo.
  - Simulação B: patrimônio de −R$ 70 mil vira −R$ 75 mil.
  - Isso contraria o Review Focus 3.

Correção proposta:
- Base: `ganho = netWorth(s) − Math.max(0, p.netWorthAtMarriage)` e `share = Math.round(Math.max(0, Math.min(ganho, netWorth(s))) / 2)`.
- Liquidação: liquidar investimentos e imóveis de aluguel até cobrir a partilha, no próprio divórcio. Dá para reaproveitar a ordem de `forcedSale` com limite 0, sem vender a moradia e sem marcar falência. O que faltar vira dívida "Acordo de partilha" a juros baixos, em vez de cheque especial.
- Testes: patrimônio negativo na data; `endYear` com `Partilha do divórcio` no `lastReport`; partilha maior que a conta não leva à falência no ano seguinte.

**I2 — Base da pensão inclui o salário do novo cônjuge.** `src/engine/retirement.ts:13`, `src/ui/screens/vida/Familia.tsx:41` e `:46`, consumindo `src/engine/bank.ts:18-22`. O contrato está em `src/engine/family.ts:52`: a pensão é 20% da renda de trabalho **do jogador**.

Por que importa:
- Divorciado com filho menor que casa de novo em comunhão: a meta de independência sobe 25 × 20% do salário do cônjuge. Simulação D: +R$ 617 mil.
- A seção Família mostra uma pensão e um "Gasto família/ano" maiores que os cobrados em `openYear` (`year.ts:50`, que usa só a renda do jogador).
- O mesmo vale, por um ano, depois de um divórcio por ação na comunhão: a linha do salário do ex continua em `currentYear`.

Correção proposta:
- Exportar de `bank.ts` uma `workIncomeOfYear(s)` (os mesmos prefixos, sem `Salário do cônjuge`) e usá-la como `netIncome` em `annualExpenses` e em `Familia.tsx`.
- `incomeOfYear` continua com o cônjuge, para os limites.
- Teste: recasado em comunhão com `alimony` → pensão igual à de `openYear`, e `annualExpenses` sem os 20% do cônjuge.

#### Minor

- **M1 — Chance de divórcio alta para um evento que custa metade do ganho.** `src/config/family.ts` (`DIVORCIO`). A base de 2% dá 55% de chance em 40 anos de casamento; com estresse ou infelicidade constante (7%), 94%. **Pode ficar** para o balanceamento (Plano 6), mas convém registrar lá. Depois de I1, o dano fica limitado.
- **M2 — Cônjuge sem idade, com salário eterno.** `src/engine/family.ts` (`partnerAnnualNet`, `familyCostLines`).
  - O salário do cônjuge na comunhão nunca para, nem com o jogador aos 90 anos.
  - Casar é estratégia dominante: na comunhão com engenheira(o), +R$ 123,5 mil contra R$ 12 mil ao ano de despesas; na separação, metade da moradia de graça.
  - **Pode ficar** para o Plano 6. A sugestão é aposentar o cônjuge em `IDADE_INSS` do jogador.
- **M3 — `TRY_CHILD` com `on: false` é recusado depois dos 45.** `src/engine/family.ts:122`. O botão "Tentar ter filho" fica preso como pressionado e mostra erro ao desligar. Correção: só validar a idade quando `on === true`. **Corrigir na onda** (uma linha).
- **M4 — "Divorciar" sem confirmação e sem estimativa da partilha.** `src/ui/screens/vida/Familia.tsx:101`. Um clique irreversível pode custar metade do ganho. Correção: mostrar "Partilha estimada: R$ X" e pedir confirmação. **Corrigir na onda** (mais importante depois de I1).
- **M5 — UI duplica a regra de custo e faixa do filho.** `src/ui/screens/vida/Familia.tsx:21-33`. Correção: exportar do motor `childMonthlyCost(c)` e o rótulo da faixa, e usar em `childLine` e na UI. **Corrigir na onda.**
- **M6 — Pensão some quando o jogador se aposenta ou fica sem emprego.** 20% de renda zero. Aposentar elimina a pensão mesmo com filho menor. **Pode ficar**: a spec diz "20% do salário". Registrar como decisão.
- **M7 — Spec 6.10 diz que o salário do cônjuge conta "na meta", e o ruling diz o contrário.** Correção: emendar a spec 6.10 (ou uma nota no ADR-001) para o texto bater com o código. **Pode ficar** fora do código, mas faça antes do próximo plano.
- **M8 — `tryingChild` continua ligado depois de um nascimento.** Com 60% ao ano, o resultado são filhos em série até o jogador desligar. **Pode ficar**: o jogador controla. A sugestão é avisar na UI ou desligar depois do nascimento.
- **M9 — Comentário desatualizado.** `src/engine/year.ts:46` cita só os prefixos `Salário líquido`/`Receita líquida`; agora existe também `Salário do cônjuge`. **Pode ficar.**
- **M10 — Teto de 30% do financiamento com o cônjuge sem asserção direta.** Review Focus 2 cita esse teto, mas só `maxLoan` foi afirmado. **Pode ficar**: o caminho passa pelo mesmo `incomeOfYear`.

### Avaliação
**Pronto para PR:** Não
**Razão:** I1 permite que um sorteio de divórcio leve à falência quem tem o patrimônio investido, e cobra partilha de patrimônio negativo, o que contraria o Review Focus 3. I2 infla a meta e mostra uma pensão errada para quem casa de novo. As duas correções são pequenas e locais (`family.ts`, `bank.ts`, `retirement.ts`, `Familia.tsx`), com testes; dá para incluir M3, M4 e M5 na mesma onda.
