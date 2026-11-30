# Decisões tomadas pelo Claude no Plano 2 (Banco)

- Ruling: garantias e juros pela Selic adiados ao Plano 3 (dependem de investimentos/economia) — spec 6.8 vs ordem do roteiro — custo: limite sem garantia até o Plano 3.
- Ruling: juros do rotativo incidem só sobre o rotativo herdado de anos anteriores (fatura não paga vira rotativo sem juros no mesmo fechamento) — spec 6.4 "quem quitar antes não paga juros" — custo: 1 ano de carência a mais no rotativo.
- Ruling: compras voluntárias podem usar o cheque especial (spec 6.4 "a conta pode ir até o limite") — muda a regra do Plano 1 (recusa com saldo < custo) — custo: falência mais fácil, mitigada pela prévia.
- Ruling: felicidade passa a ser calculada depois do fechamento bancário (spec 6.4 ordem: juros antes de felicidade) — custo: testes de ordem ajustados.
- Ruling P1: teste de lazer no cartão usa restaurantes (R$ 2.400 cabe no limite de R$ 5.000).
- Ruling P2: Task 2 remove todos os pré-checks s.cash < cost; Result/insufficientFunds vão para bank.ts (lifestyle reexporta) — evita ciclo.
- Ruling P3: annualDebtPayments vai para loans.ts, year.ts reexporta — evita ciclo year↔loans.
- Ruling P4: entrada = valor da casa é compra à vista, sem dívida.
- Ruling P5: mensagens de empréstimo/financiamento montadas da config.
- Ruling P6: firstSacPayment exportado de loans.ts (sem triplicar a fórmula).
- Ruling P7: helper comRenda em src/engine/testFixtures.ts (Task 2).
- Ruling P8: prévia de felicidade usa closingProjection(...).state.
- Ruling P9: Moradia.tsx entra na Task 6 com texto novo do limite.
- Ruling P10: teste de eventos usa fixedRng(...0.25) → overdraftRate 0,07 (prova o sorteio).
- Ruling P11: "cartão estourado" é decisão do plano (spec silente) — custo: regra a mais.
- Ruling final-1: onda única corrige o Important + minors baratos (prévia usa p.state nas parcelas, aviso de conta negativa por p.cashAfter, "próxima parcela", texto de Moradia sobre financiamento, regra do cartão com carência e estouro) — custo: nenhum.
