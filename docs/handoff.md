# Handoff

## Decisões tomadas
- Spec é a autoridade: `docs/superpowers/specs/2026-11-29-life-money-design.md`.
- Falência: manter a regra do motor (spec 6.8) e corrigir pela informação (custo mensal ao sair dos pais, limite do cheque especial, aviso de risco, alerta na matrícula particular sem FIES).
- `RankingEntry.id` é o id estável da partida (nome|idade|rngState); `addEntry` ignora id repetido.
- Contraste: dois pares de cores (texto em fundo claro e em fundo escuro) com contraste >= 4,5:1; alvos >= 44px; inputs com color-scheme claro.
- Balanceamento difícil (esgotamento antes dos 41) vai para o Plano 6.
- Detalhes dos rulings: `.superpowers/sdd/2026-11-29-life-money-plano-1-nucleo/progress.md`.

## Estado atual
- Plano 1 (núcleo jogável) concluído e na `main` (merge 9b9f176), enviado a https://github.com/Kaique-fhs/life-money.
- Pronto: ciclo do ano, carreiras e estudo, estilo de vida, felicidade, saúde, rankings (spec 6.1-6.7, 6.13 parcial, 6.14).
- 178 testes passam, build ok.
- `feat/plano-1-nucleo` apagado localmente; ainda existe no remoto.
- Não verificado: tela de 360px no navegador (não deu para redimensionar a janela).

## Próximos passos
- Escrever o Plano 2 - Banco com `writing-plans` (spec 6.8: cartão, rotativo, cheque especial completo, garantias, empréstimo, financiamento imobiliário), partindo do código real.
- Ordem dos planos seguintes: 3 Economia e investimentos; 4 Família; 5 Imprevistos e oportunidades; 6 Acabamento (tutorial, PWA, arte, acessibilidade, balanceamento).
- Pendência importante para o Plano 2: o aviso de risco de falência compara o saldo antes dos juros (o fechamento aplica ~152% antes do limite), então avisa tarde. O teste `src/ui/screens/Resumo.test.tsx:391-396` trava esse comportamento. O Plano 2 deve criar `projectedCashAfterInterest` no motor, usar na prévia e atualizar esse teste.

## Dúvidas em aberto
- Minors adiados para o Plano 2/6: texto "abaixo de 50" literal; "~152%" fixo no texto; ordem de imports em `year.ts`; linha em branco em `styles.test.ts`; prévia não projeta custos/saúde.
- Minors adiados por task:
  - T2: newSeed sem teste; Math.round em negativos; years<=0; fixedRng([]).
  - T3: bordas de IR/INSS sem teste.
  - T5: bootcamp vira false ao formar em computação; viral exige job full; partTime sem anosMeioPeriodo cai em anos.
  - T6: setHousing para mesma moradia; teste de inflação sem custo de vida/transporte.
  - T7: bordas de idade 22/24 sem teste.
  - T8: estresse de parcelas não conta o último ano; faltam testes de venda forçada da casa, juros do cheque especial e peakNetWorth; incomeOfYear acoplado ao prefixo do label.
  - T9: qualificação aceita sem_formacao; equipamento não exige ser influenciador; ENROLL_PRIVATE com vestibular pendente usa msg de curso em andamento.
  - T10: isEntry não valida enums career/reason.
  - T11: onClose inline no Modal re-foca; dispatch sem jogo não mostra aviso; key=índice.
  - T12: "Saldo do ano" redundante.
  - T13: Transporte recalcula custo do carro com Math.round em vez do helper; estado hipotético herda bootcamp/viral; faltam testes de FIES/meio período/cursinho na UI.
  - T14: loadEntries a cada render; tabpanel sem aria-labelledby/aria-controls; Fragment desnecessário.
- Sugestões do pré-voo não aplicadas: `.superpowers/sdd/2026-11-29-life-money-plano-1-nucleo/preflight.md`.
- Revisão final completa: `.superpowers/sdd/2026-11-29-life-money-plano-1-nucleo/final-review.md`.
