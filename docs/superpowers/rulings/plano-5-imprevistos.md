# Decisões tomadas pelo Claude no Plano 5 (Imprevistos, oportunidades e seguros)

- Ruling: terceiro fluxo de rng (events.rngState) para imprevistos/oportunidades — preserva rng principal e da economia — custo: mais um estado no save.
- Ruling: pet doente fora (jogo não tem pet) — custo: catálogo menor que a spec.
- Ruling: seguros renovam automaticamente na abertura enquanto ligados (como assinaturas) — custo: jogador precisa desligar.
- Ruling: demissão mantém o emprego e tira só os meses do ano — simplicidade — custo: menos drama.
- Ruling P1: nenhum imprevisto/oportunidade no ano 1 (começo sem dinheiro nem limite).
- Ruling P2: acceptOpportunity recebe rng injetável; teste de consumo com contador sobre rngFrom real.
- Ruling P3: Files completados (bank.ts, wellbeing.ts, family.test.ts); playerWorkIncome reusado do Plano 4; demissão só job full, não influenciador, não aposentado.
- Ruling P4: pendentes de saúde/felicidade entram em happinessLines/healthLines (prévia = fechamento).
- Ruling P5: seguros que não se aplicam não são cobrados; colecionáveis logo depois do marketClose; hackathon com um float e faixas acumuladas; viagem recusada se já feita; n = min(sorteio, elegíveis); id de cartão com o ano.
- Ruling P6: seguro de vida paga metade do custo restante do acidente (spec 6.11).
- Ruling P7: seguros na aba Vida (spec 6.3), não em Eventos.
- Ruling final-1: ligar seguro não cobra na hora; vale e é cobrado a partir da próxima abertura (carência), desligar vale para a renovação — emenda o ruling 'renova como assinatura' — custo: seguro não protege no ano em que é contratado (realista).
- Ruling final-2: setHousing para a mesma moradia é no-op; venda forçada para aluguel zera rentFactor (contrato novo).
- Ruling final-3: onda inclui I2–I5 + minors baratos (perda de saúde/felicidade no cartão, catálogo com price, regra dos seguros com números).

## Minors adiados
- Task 1: complete (commits 7467792..ebd91f3, review clean). minor (deferred): teste 'não cobrado na abertura' não passa por openYear; toBe(30000) sem price; v1→v5 sem asserção de insurance/events.
- Task 2: complete (commits ebd91f3..9204425, review clean). minor (deferred, LEVAR À ONDA FINAL): rentFactor não zera em buyHouse/sellHouse/forcedSale da casa; asserções fracas no teste de pendentes do ano novo.
- Task 3: complete (commits 9204425..bb85c26, review clean). minor (deferred): venda do colecionável sem valor exato em teste; min(n, elegíveis) não exercitado; custo 0 sem uso na config; colecionáveis fora da venda forçada (conforme brief).
- Task 4: complete (commits bb85c26..8b6cd6f, review clean). minor (deferred, LEVAR À ONDA FINAL): opacity 0.6 inline no cartão resolvido (contraste); seguro sem texto Ligado/Desligado visível; 'Custo: R$ 0,00' em oportunidade sem custo; ganho da oportunidade a conferir no texto; testes de 'Já resolvidos' e legado negativo.
- Balanceamento (oportunidades sempre compensam, demissão igual por profissão, crédito com salário cheio após demissão) → Plano 6.
- Final minors (deferred p/ Plano 6): sem teste de que seguro ligado não protege no ano e protege no seguinte; fórmula da viagem repetida em resumoOportunidade.ts; regex frouxa no teste da regra dos seguros; parâmetro _method morto em toggleInsurance.
