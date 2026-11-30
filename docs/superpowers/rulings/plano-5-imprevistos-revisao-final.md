# Revisão final — Plano 5 (imprevistos, oportunidades e seguros)

Branch `feat/plano-5-imprevistos`, base `daa35cb`, head `8b6cd6f`. `npx vitest run`: 34 arquivos, 407 testes, todos verdes.
Simulação descartável (fora da árvore, 300 sementes, até 50 anos, aceitando toda oportunidade): nada quebrou. Saíram 0,31 imprevisto por ano. O fator de aluguel máximo foi 1,61. O colecionável foi vendido, em média, por cerca de 1,75 a 2 vezes o preço pago. `setHousing` para a mesma casa alugada zera o `rentFactor` (confirmado).

### Aderência à spec

- **6.11, catálogo e chances:** as 11 linhas batem com a tabela da spec, mais a crise vinda de `FASE_CHANCE.crise`. Pet ficou fora por decisão registrada. A chance de demissão "varia por profissão" só pela exclusão do influenciador (Minor).
- **6.11, seguros de 1 ano:** existem os quatro. O legado aparece na tela final e não entra nos rankings. A cobrança, porém, tem um furo de jogo: ver Important 1.
- **6.4, passo 2:** o sorteio acontece na abertura, depois de renda, custos e parcelas. Os cartões aparecem e o Resumo avisa. "Precisam ser lidos e confirmados" não bloqueia o Fim do ano. Aceitável, porque a prévia mostra saldo, venda forçada e falência.
- **6.3:** a aba Eventos fica por último. Seguros estão na aba Vida e o catálogo abre pelo menu e pela aba. O **diário da vida** não recebe os imprevistos, embora o exemplo da própria spec seja um imprevisto ("R$ 3.200 de conserto no carro"). Com isso, a tela final (6.13, "principais acontecimentos") também os perde: ver Important 4.
- **6.9:** os cartões têm aceitar (+) e recusar (✕). O cartão não mostra taxa, chance, prêmios por colocação, lucro potencial nem prazo, que a spec lista explicitamente: ver Important 3.
- **6.10:** o plano de saúde cobra R$ 150 por filho em casa. OK.
- **ADR-001:** as linhas de seguro entram em `baseCostLines`, portanto na meta de 25× e na despesa do aposentado. Seguros que não se aplicam não entram. Coerente com o ADR.
- **Global Constraints:**
  - O rng principal e o da economia ficam intocados e não há `Math.random`. Os valores ficam na config com o comentário "valor inicial".
  - O contraste AA falha no cartão resolvido (Important 2).
  - O catálogo usa valores-base sem `price`, com aviso (Minor).

### Integração entre tasks

- **Terceiro rng:** `events.rngState` é usado por `openYearEvents`, `acceptOpportunity` e `collectiblesClose`. Nenhum desses caminhos toca `s.rngState` nem `economy.rngState`. Os testes `RNG_ESPERADO` continuam iguais.
- **Isolamento:** o teste de isolamento (events.test.ts:218) cobre um ano. Imprevistos mudam a saúde e o saldo, e isso pode mudar o *consumo* condicional do rng principal em anos seguintes (`medicalCost` em wellbeing). Isso é próprio do motor, não viola a regra.
- **Determinismo:** o mesmo estado gera os mesmos cartões e o mesmo resultado de aceite. Recarregar não muda o sorteio.
- **Save v1..v5:** a cadeia de migrações está correta. A semente dos eventos na migração usa `rngState ^ 0x85ebca6b`, como no `newGame`. A v5 exige `insurance` e `events`.
- **Abertura × prévia × fechamento:**
  - O dinheiro entra em `cash` e `currentYear` na hora, e `closingProjection` o enxerga (teste events.test.ts:161).
  - Os pendentes de saúde e felicidade entram em `healthLines` e `happinessLines`. São zerados no `endYear` antes do `openYear` seguinte, então não vazam nem duplicam.
  - No game over, o `return` acontece antes do `openYear`. Correto.
- **Seguros × aluguel × moradia:**
  - O `rentFactor` só volta a 1 em `setHousing`.
  - A venda forçada da casa (bank.ts:165) põe o jogador no aluguel econômico **com o fator antigo**.
  - `setHousing` para a mesma casa zera o fator de graça (Important 5).
- **Seguros × carro:** `sellCar` e a venda forçada desligam o seguro auto. `insuranceCostLines` filtra o que não se aplica.
- **Oportunidades × colecionáveis × patrimônio:**
  - `netWorth` soma os colecionáveis pelo preço pago.
  - `collectiblesClose` roda logo depois de `marketClose` e antes do banco, então a venda abate o cheque especial.
  - Os colecionáveis ficam fora da venda forçada, conforme o brief. Na falência, o patrimônio conta um item que o banco não vende (Minor).
- **Ciclo de imports:** `events → opportunities → bank/state` e `insurance → bank/state`. Não há ciclo.

**Review Focus:**

| # | Ponto | Situação |
|---|---|---|
| 1 | v4 → v5 | coberto (save.test.ts:73) |
| 2 | determinismo e isolamento | coberto (events.test.ts:201, :218) |
| 3 | proteção | coberto (events.test.ts:87–129; insurance.test.ts:29) |
| 4 | aceite duplo ou expirado | coberto (opportunities.test.ts:118) |
| 5 | conta negativa na prévia | coberto (events.test.ts:161) |

### Triagem do ledger (item → bloqueia | pode ficar — motivo)

**Julgamentos (rulings):**

| Item | Veredito | Motivo |
|---|---|---|
| Terceiro fluxo de rng | pode ficar | Isola corretamente; o custo é só um campo a mais no save. |
| Pet fora | pode ficar | O jogo não tem pet. |
| Seguros renovam automaticamente | pode ficar *isolado*, mas **errado em conjunto** com "ligar cobra o ano na hora" | Ver Important 1. Como os sorteios só ocorrem na abertura, o primeiro pagamento de saúde, auto e residencial não protege nada. |
| Demissão mantém o emprego | pode ficar | Simples e coerente. O INSS continua contando o ano cheio (Minor, Plano 6). |
| P1, ano 1 sem sorteio | pode ficar | Correto. |
| P2, rng injetável e contador | pode ficar | Feito. |
| P3, Files e `playerWorkIncome` | pode ficar | Feito. |
| P4, pendentes na prévia | pode ficar | Feito e testado. |
| P5 | pode ficar | Feito. "Seguros que não se aplicam não são cobrados", colecionáveis depois do `marketClose`, hackathon com um único float, `min(n, elegíveis)` e id com o ano. |
| P6, vida paga metade no acidente | pode ficar | Feito e testado. |
| P7, seguros na aba Vida | pode ficar | Feito. |

**Minors adiados, Task 1:**

| Item | Veredito | Motivo |
|---|---|---|
| Teste "não cobrado na abertura" não passa por `openYear` | pode ficar | `baseCostLines` chama `insuranceCostLines` diretamente. |
| `toBe(30000)` sem `price` | pode ficar | O `priceIndex` é 1 no teste. |
| v1→v5 sem asserção de insurance/events | pode ficar | O v4→v5 cobre os defaults. |

**Minors adiados, Task 2 (LEVAR À ONDA FINAL):**

| Item | Veredito | Motivo |
|---|---|---|
| `rentFactor` não zera em buy/sell/forcedSale | **bloqueia** só a parte da venda forçada (bank.ts:165) | É o único caminho que leva direto a um aluguel novo carregando o fator antigo, justamente para quem está quebrado. `buyHouse` e `sellHouse` vão para casa própria ou pais e passam por `setHousing` depois, então podem ficar. Entra junto com o Important 5. |
| Asserções fracas no teste de pendentes do ano novo | pode ficar | O comportamento está certo pelo código. |

**Minors adiados, Task 3:**

| Item | Veredito | Motivo |
|---|---|---|
| Venda do colecionável sem valor exato | pode ficar | — |
| `min(n, elegíveis)` não exercitado | pode ficar | O pool mínimo é 2 (colecionador e viagem) e o `Math.min` impede o `splice` vazio. Um teste custa pouco. |
| Custo 0 sem uso na config | **bloqueia** via UI | Gera o "Custo: R$ 0,00" errado na viagem (Important 3). |
| Colecionáveis fora da venda forçada | pode ficar | Conforme o brief. Registrar para o Plano 6. |

**Minors adiados, Task 4 (LEVAR À ONDA FINAL):**

| Item | Veredito | Motivo |
|---|---|---|
| `opacity 0.6` no cartão resolvido | **bloqueia** | `#1E2430` a 60% sobre `#F6F4EF` dá cerca de 4,1:1, abaixo de AA (4,5:1). Viola a Global Constraint (Important 2). |
| Seguro sem Ligado/Desligado visível | **bloqueia** | Não há CSS para `.btn[aria-pressed]` fora de `.escolha-pagamento`. Ligado e desligado ficam visualmente idênticos e o jogador não sabe o que está pagando (Important 2). |
| "Custo: R$ 0,00" em oportunidade sem custo | **bloqueia** | Na viagem é falso, porque ela custa metade da viagem nacional (Important 3). |
| Ganho da oportunidade a conferir no texto | **bloqueia** | A spec 6.9 pede prêmio, chance, lucro potencial e prazo (Important 3). |
| Testes de "Já resolvidos" e de legado negativo | pode ficar | Escrever junto com as correções da UI, se der. |
| Concern: catálogo sem `price` | pode ficar | Há aviso explícito. Minor: passar `state` e aplicar `price`. |

**Contagem:** 6 itens do ledger bloqueiam:
1. `rentFactor` na venda forçada.
2. Custo 0, que vira o "R$ 0,00" na UI.
3. `opacity`.
4. Estado visível do seguro.
5. "R$ 0,00" nos cartões.
6. Ganho no cartão.

Mais 1 julgamento, a renovação combinada com a cobrança ao ligar, considerado errado.

### Problemas

#### Critical

Nenhum.

#### Important

1. **O primeiro ano de seguro é cobrado sem efeito** (src/engine/insurance.ts:28-33 com src/engine/insurance.ts:35-40 e src/engine/year.ts:52,82).
   - **O que acontece:** ligar cobra o ano inteiro na hora. Os imprevistos do ano já foram sorteados na abertura, e na abertura seguinte o seguro é cobrado de novo, antes do sorteio. Saúde, auto e residencial ligados no ano Y não protegem nada em Y, e o jogador paga duas vezes antes da primeira proteção. Só o seguro de vida (legado na morte no fechamento de Y) tem efeito no ano da compra. Além disso, desligar e religar no mesmo ano cobra de novo.
   - **Por que importa:** é exatamente "seguro cobrado sem efeito". O texto da UI ("Pagos uma vez por ano ao ligar; protegem de imprevistos", src/ui/screens/vida/Seguros.tsx:15) induz ao erro.
   - **Correção proposta, a mais simples:** ligar não cobra. Marca o seguro e mostra "começa a valer na abertura do próximo ano; cobrado na renovação". A cobrança fica só em `insuranceCostLines`.
   - **Alternativa:** manter a cobrança ao ligar e gravar `insurancePaidYear[id] = s.year`, para que a abertura de `year+1` não cobre de novo. Pior, porque o pagamento cobre um período sem sorteio.
   - **Depois da correção:** ajustar o teste insurance.test.ts:41, o texto da Secao e o (?) com números (franquia de 10%, 70% do conserto, metade pelo plano).
2. **Acessibilidade dos cartões e dos seguros** (src/ui/screens/eventos/Cartoes.tsx:13; src/ui/screens/vida/Seguros.tsx:24-31).
   - **O que acontece:** com `opacity: 0.6`, o texto fica em cerca de 4,1:1 (abaixo de AA). O toggle do seguro só muda `aria-pressed`, sem diferença visual nem texto.
   - **Correção:** trocar a opacidade por `color: var(--texto-suave)` (#4A5160, que já passa AA) ou por um rótulo "Resolvido". No seguro, mostrar o texto `Ligado`/`Desligado` ou `Ligar`/`Desligar` no botão, ou estilizar `.btn[aria-pressed='false']` como em `.escolha-pagamento`.
3. **O cartão de oportunidade não informa o que a spec 6.9 pede e mostra custo errado** (src/ui/screens/eventos/Cartoes.tsx:16; src/config/opportunities.ts:12-14).
   - **O que acontece:**
     - A viagem mostra "Custo: R$ 0,00", mas custa metade de `LAZER.viagem_nacional`.
     - O freela mostra "R$ 0,00" e não diz o ganho de R$ 2–8 mil nem a felicidade −2.
     - O hackathon não mostra as chances (5/5/10%) nem os prêmios.
     - O colecionador não mostra o prazo de 3 anos nem a faixa de 0,5× a 3×.
   - **Por que importa:** o jogador decide às cegas, e a spec 6.9 lista esses campos.
   - **Correção:** um `resumoOportunidade(s, id)` gerado da config (custo real com `price`, faixa de ganho, chances e prazo), usado no cartão. Esconder "Custo" quando for 0 de fato.
4. **Imprevistos não entram no diário da vida** (src/engine/events.ts:44-123, sem `log`).
   - **O que acontece:** os cartões somem na abertura seguinte e o histórico fica só nas linhas do extrato. A spec 6.3 usa um imprevisto como exemplo do diário, e a tela final (6.13) lista "principais acontecimentos" a partir do log.
   - **Correção:** em `applyImprevisto`, acrescentar `log: [...s.log, { age: s.age, text: `${d.nome}: ${detalhe} ${cobriu}` }]`, e fazer o mesmo no cartão de crise. Não consome rng.
5. **O aumento de aluguel é anulado com um clique e não tem saída na venda forçada** (src/engine/lifestyle.ts:30-33; src/ui/screens/vida/Moradia.tsx:40-41; src/engine/bank.ts:165).
   - **O que acontece:**
     - "Alugar Econômica" estando já na Econômica zera o `rentFactor`, de graça (confirmado na simulação). O imprevisto de 10% ao ano vira irrelevante.
     - A Moradia mostra o aluguel sem o fator, então o jogador nem vê o aumento.
     - A venda forçada leva ao aluguel econômico com o fator do aluguel anterior.
   - **Correção:**
     - `setHousing` com a mesma moradia devolve `fail('Você já mora aqui.')`, ou faz no-op sem zerar o fator.
     - A Moradia mostra o aluguel atual com o fator e desabilita o botão da casa atual.
     - `forcedSale` grava `events.rentFactor: 1` ao mudar para o aluguel.
     - Teste para cada caso.

#### Minor

1. A chance de demissão não varia por profissão (spec 6.11). Só o influenciador é excluído (src/engine/events.ts:23). Fica para o Plano 6.
2. O cartão de imprevisto não diz a perda de saúde e de felicidade que virá no fechamento (src/engine/events.ts:109). Um acidente de −25 pode matar no fechamento sem aviso, porque a prévia só mostra felicidade e saldo. Correção barata: acrescentar "Saúde −X e felicidade −Y no fim do ano." ao texto. Recomendo levar à onda junto com o Important 4.
3. O cartão de demissão não mostra quanto se perdeu nem quanto o seguro-desemprego pagou (src/engine/events.ts:90-91).
4. Depois da demissão, `incomeOfYear` e `creditLimit` continuam contando o salário cheio, e o INSS conta o ano inteiro (src/engine/events.ts:82-91). É balanceamento, para o Plano 6.
5. **Oportunidades dominantes** (src/config/opportunities.ts:18-26):
   - O colecionador tem valor esperado de 1,75× em 3 anos (cerca de +20% ao ano, melhor que quase todo ativo).
   - O hackathon tem valor esperado de R$ 2.000 contra uma taxa de R$ 500.
   - O freela é ganho puro com −2 de felicidade.
   - Aceitar tudo é sempre a melhor escolha. Para o Plano 6 (balanceamento).
6. O colecionável conta no patrimônio, mas não na venda forçada nem na falência (src/engine/bank.ts, `forcedSale`). Conforme o brief. Registrar.
7. O catálogo "Imprevistos possíveis" usa valores-base sem `price` (src/ui/screens/ImprevistosPossiveis.tsx:10) e a tabela não tem `className="tabela"` (linha 22). São 5 colunas em 360px. Passar `state`, usar `price` e aplicar a classe, ou empilhar as colunas no mobile.
8. O (?) dos Seguros não traz números (spec 6.3: "com números"), em src/ui/screens/vida/Seguros.tsx:16. Entra junto com o Important 1.
9. O teste de isolamento do rng cobre só um ano (src/engine/events.test.ts:218). Aceitável.
10. O hackathon continua elegível para programador aposentado (src/engine/opportunities.ts:17).

### Avaliação

**Pronto para PR:** Não

**Razão:** o motor está integrado, é determinístico e cobre os 5 pontos do Review Focus, sem Critical. Ainda assim há 5 Important de jogo e de spec, todos de correção barata:
- seguro cobrado sem efeito no primeiro ano;
- contraste AA e estado do seguro invisível;
- cartão de oportunidade sem custo ou ganho reais;
- imprevistos fora do diário;
- aumento de aluguel anulável com um clique.

Eles devem entrar numa onda de correção antes do merge.
