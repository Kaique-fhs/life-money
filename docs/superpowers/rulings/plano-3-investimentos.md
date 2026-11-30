# Decisões tomadas pelo Claude no Plano 3 (Economia e investimentos)

- Ruling: economia e mercado usam segundo fluxo de rng (economy.rngState) — preserva a ordem do rng principal e os testes existentes — custo: dois estados de rng no save.
- Ruling: economia do próximo ano sorteada no fim do ano (depois de bankEvents), aplicada na abertura — spec 6.4 "abertura anuncia IPCA e Selic" — custo: nenhum.
- Ruling: juros do cheque acompanham a Selic por delta/12 com limites 4%–12% ao mês — spec 6.8 "juros acompanham a Selic" — custo: balanceamento.
- Ruling: venda de ativos é na hora, sem prazo de resgate; só imóvel paga corretagem — spec 6.4 (ano sem meses) — custo: menos realismo de liquidez.
- Ruling: rendimentos do mercado entram antes do fechamento bancário; a prévia não projeta retornos aleatórios — spec 6.4 ordem — custo: prévia conservadora.
- Ruling: garantias vendidas na venda forçada não reduzem o limite no mesmo fechamento — simplicidade — custo: banco um pouco mais generoso no ano.
- Ruling: aposentado não tem saque automático; vive vendendo ativos (com informação da retirada de 4%) — spec 6.13 — custo: jogador precisa agir.
- Ruling: imóvel para alugar compra por unidade ao preço da casa do mesmo tipo; casa onde mora também valoriza — spec 6.9 — custo: balanceamento.
- Ruling P1: T1 cria todos os tipos e defaults (AssetId via ASSET_IDS em types.ts, Holding, Rental, market, Housing.cost, retired, inss, netWorthHistory) — tsc passa a cada task.
- Ruling P2: garantias vendidas entre si pela ORDEM_VENDA_FORCADA e depois catálogo; teste reescrito com cdb fora da garantia.
- Ruling P3: teste de rng principal compara com valor capturado no HEAD anterior (não tautológico).
- Ruling P4: corpos dos testes de migração escritos; migrate aceita v3; testes antigos a ajustar nomeados nas T1/T3/T5.
- Ruling P5: saleBreakdown em src/engine/sale.ts é a única conta de venda (ativo, imóvel, casa, venda forçada).
- Ruling P6: venda forçada parcial ajusta centavo a centavo até cobrir; teste de borda.
- Ruling P7: marketClose aceita rng injetável; oráculo com fixedRng([0.5]).
- Ruling P8: testes de buyRental/sellRental/propertyReturn/valorização da casa/ações; 13x vira MESES_RENDA_CLT; retornos de cripto na config.
- Ruling P9: Review Focus 5 com testes (aposentado paga despesas; prévia com venda forçada de investimentos).
- Task 3: review — 1 Important (rótulos de imóvel com tier cru) → fix round 1. Ruling: '<tier>' do brief era marcador do nome legível — custo: nenhum.
- Ruling T5: aceito — o teste fixa o requisito real (morte no ano com FI → fiAge gravado) e o '!over' antigo era inócuo; não há caminho alcançável que distinga — custo: nenhum.
- Ruling final-1: I1 — meta = 25× despesa de aposentado; com os pais, custo de aposentado = CUSTO_VIDA_PAIS_APOSENTADO_MENSAL (R$ 1.500) + transporte, sem aluguel — custo: calibragem no Plano 6.
- Ruling final-2: I3 — vender ativo em garantia permitido com conta negativa (emenda spec 6.8) — custo: bloqueio da garantia vira fricção.
- Ruling final-3: onda inclui I2 + minors baratos (teste do laço do centavo, guarda value>0, concordância 'imóvel econômico').

## Minors adiados
- Task 1: complete (commits 2162248..9d503af, review clean). minor (deferred): teste v3 sem market; clamp do overdraftRate nos limites sem teste.
- Task 2: complete (commits 9d503af..e5b67c2, review clean). minor (deferred): sellAsset não usa net do helper; guarda value>0 em sale.ts sem teste.
- Task 3: minor (deferred): venda de imóvel/casa repete bloco (extrair helper); sellHouse quita só o 1º imobiliário, sem teste de saldo negativo; marketClose.notes vazio; sem teste de marketClose na crise.
- Task 4: complete (commits 02f4b69..b8de07f, review clean). minor (deferred, LEVAR À ONDA FINAL): holding value 0 → linha R$ 0 e NaN se cost 0 (bank.ts:121-127); teste do centavo não prova laço; concordância 'imóvel econômica'.
- Task 5: minor (deferred): imports fora de ordem em year.ts.
- Task 6: complete (commits a93b4a6..df89224, review clean). minor (deferred): campo de valor não limpa após operação; sem teste de venda parcial/imóveis/Grafico<2; Vender ativo em garantia não desabilitado.
- Task 7: complete (commits df89224..879947a, review clean). '⚠️ ativos' = investedWealth > 0 — interpretação certa (carro/casa já estavam no texto antigo). minor (deferred): linha em branco dupla em Economia.tsx; teste com '6%' literal; cartão de economia repete formato.
- Final minors (deferred p/ Plano 6): laço +1 centavo talvez inalcançável e sem teste (bank.ts:178, mantido como defesa); texto 'só com a conta positiva' em Carteira.tsx:47 desatualizado pelo ADR-001; calibragem da meta de independência não simulada.
