# Decisões tomadas pelo Claude no Plano 4 (Família)

- Ruling: sorteios de família usam rng principal depois de bankEvents — preserva a ordem existente — custo: nenhum.
- Ruling: salário do cônjuge na comunhão não reduz a meta de independência (só as despesas do casal contam) — conservador e coerente com ADR-001 — custo: meta mais alta para casados.
- Ruling: depois do divórcio os filhos vão com o ex-cônjuge (sem custo direto) e o jogador paga pensão de 20% da renda de trabalho enquanto houver filho < 22 — spec 6.10 — custo: simplificação de guarda.
- Ruling: partilha na comunhão sai em dinheiro da conta (pode ficar negativa), não dividindo bens — simplicidade — custo: pode levar ao cheque especial.
- Ruling: pedido de casamento sempre aceito; regime escolhido no pedido — spec 6.10 — custo: menos drama.
- Ruling P1: familyCostLines recebe netIncome; UI usa baseCostLines exportado.
- Ruling P2: familyEvents devolve lines; endYear acrescenta em closing.
- Ruling P3: year.ts nos Files da T1; testes de save 3→4 nomeados.
- Ruling P4: incomeOfYear vira soma; teste afirma creditLimit, cardLimit e maxLoan.
- Ruling P5: RNG_ESPERADO (idade 18) atualizado com comentário — sorteio novo vem depois de todos os outros — custo: nenhum.
- Ruling P6: passo de filhos reservado vazio na T2; divorceChance exportado.
- Ruling P7: filhos envelhecem antes do nascimento (recém-nascido fica com 0).
- Ruling P8: teste do divórcio no fechamento seguinte; teste 'Casou neste ano' explícito.
- Ruling P9: contribuição do cônjuge na separação reduz a meta de independência (continua depois de aposentar; coerente com ADR-001) — custo: casados em separação atingem FI mais cedo.
- Ruling P10 (sugestões aplicadas): childrenAtHome em state.ts; price na ajuda da velhice; divórcio zera tryingChild; lazer em família não conta namoro; testes de UI com valores.
- Ruling final-1: partilha = metade do ganho acima de max(0, patrimônio na data), limitada à metade do patrimônio positivo; paga vendendo bens (forcedSale com limite 0), nunca por cheque especial — emenda o ruling do plano — custo: divórcio pode vender a casa.
- Ruling final-2: playerWorkIncome em bank.ts (só renda do jogador) é a base da pensão e do netIncome da meta; o Plano 5 reusa — custo: nenhum.
- Ruling final-3: onda inclui M3 (desligar tentar filho sempre), M4 (confirmação do divórcio com partilha estimada), M5 (childMonthlyCost exportado).

## Minors adiados
- Task 1: complete (commits 4469ff5..f361179, review clean). minor (deferred): annualExpenses passa incomeOfYear (inclui cônjuge) como netIncome — afeta só casado em comunhão morando com os pais (pensão só existe sem cônjuge); faltam testes pensão+comunhão e contribuição com pais.
- Task 2: complete (commits f361179..2003eb8, review clean). minor (deferred): sem teste de endYear com 'Partilha do divórcio' no lastReport; parâmetro reason sem uso; streak family:casado obsoleto 1 ano.
- Task 3: complete (commits 2003eb8..687f41d, review clean). minor (deferred): sem teste de nascimento com filhos existentes (idade 0); teste da velhice não distingue cash de netWorth.
- Task 4: complete (commits 687f41d..913d672, review clean). minor (deferred, LEVAR À ONDA FINAL): Familia.tsx duplica a faixa de custo do filho e a pensão (exportar do motor); (?) do regime na regra geral; sem teste de faculdade/SET_SCHOOL college.
- Final minors (deferred p/ Plano 6): partilha com limite 0 também quita saldo negativo anterior; divorceCore ignora bankrupt (raro); sem teste de venda de casa/carro na partilha; divorciando não zera se parceiro mudar; divórcio ~55% em 40 anos e cônjuge com salário eterno (balanceamento).
