# Revisão final do branch — Plano 3 (economia e investimentos)

Branch `feat/plano-3-investimentos`, base `7dba02e`, head `879947a` (9 commits, 55 arquivos).
Revisor: kfh-revisor-final. Só leitura. Não rodei a suíte inteira: as revisões de task já a deram verde. Rodei só testes de simulação no scratchpad, fora da árvore: 150 partidas longas, rastreio de uma partida, medição da idade da independência e o caso de NaN da venda forçada.

**Veredito: Não pronto.** São 3 achados Important; não há Critical.

---

### Aderência à spec

| Spec | Situação |
|---|---|
| 6.4, ordem do fim do ano | Rendimentos (`marketClose`) → fatura e juros (`bankClose`) → venda forçada → independência → felicidade → fim de jogo → eventos do banco → economia do próximo ano (`year.ts:103-192`). A saúde rodar antes vem do Plano 2 (`7dba02e:year.ts:92`), não deste branch. Rendimentos antes da fatura é o Ruling "rendimentos antes do fechamento bancário" e favorece o jogador. Coerente. |
| 6.4, a abertura anuncia IPCA e Selic | A economia do ano N+1 é sorteada no fim do ano N e aplicada no `openYear` (`year.ts:35`). A nota vai para o diário. OK. |
| 6.8, garantias | Bloqueio de venda (`invest.ts:32`), limite de +70% (`bank.ts:32-34`) e liberação só com saldo positivo (`invest.ts:58`). Tudo tem teste. Ver **I3**: a regra literal cria uma armadilha para o aposentado. |
| 6.8, ordem da venda forçada | Garantias, renda fixa, ouro, FII, ação, cripto, imóveis alugados (desconto de 20%), carro e casa (`bank.ts:107-160`). Venda parcial só do necessário, com o IR descontado e o ajuste de centavo. A ordem "carro antes da casa" não está na spec, mas já vinha do Plano 2. OK. |
| 6.8, juros acompanham a Selic | `advanceEconomy` move por delta/12 com limite de 4%–12% (`economy.ts:29`). OK. |
| 6.9 | 15 ativos com nomes fictícios próprios; IR de 15% sobre o lucro; dividendos e FIIs isentos; imóveis com aluguel de 7/6/5/3% e corretagem de 6%; cripto ×10 ou zera; ouro sobe na crise e com o IPCA. O "prazo de resgate" ficou fora (Ruling e seção "Fora deste plano"). Oportunidades vão para o Plano 5. OK. |
| 6.12 | IPCA de 3–6% com choque de 10% (8–12%); Selic = IPCA anterior + 4–7%; crise 8% e euforia 8%. OK. |
| 6.13 | 25×, botão Aposentar, INSS aos 65 proporcional a 40 anos e limitado ao teto, tela final com idade da independência, gráfico e acontecimentos. A regra está implementada ao pé da letra, mas fica degenerada com quem mora com os pais (**I1**). |
| 6.14 | Ranking "Independência mais cedo" lê `fiAge` (`rankings.ts:77`). Por causa do I1, o ranking fica trivial (todo mundo chega aos 21). |

Nada foi construído além do pedido. O que a spec pede e não há neste branch está declarado no plano.

### Integração entre tasks

- **Dois fluxos de rng.** O principal só é tocado por saúde, renda, carreira, morte natural e eventos do banco. `marketClose` e `advanceEconomy` encadeiam `economy.rngState` (`invest.ts:136`, `economy.ts:33`). `closingProjection` não consome rng nenhum. Há teste de rng principal contra um valor capturado e um teste de rng igual com e sem investimentos. Na simulação, `endYear(migrate(JSON(s)))` deu o mesmo resultado que `endYear(s)` em todos os pontos amostrados de 150 partidas: o determinismo sobrevive ao save. Nenhum teste da suíte cobre esse round-trip no meio do jogo (M6).
- **Save v1/v2→v3.** `migrate` encadeia as versões e usa os helpers do `state.ts`, sem literal duplicado. A casa própria ganha `cost = value`. Um save v3 é validado só por `economy`, `market` e `bank`, o que basta porque a v3 nasceu completa na T1.
- **`saleBreakdown` como conta única (Ruling P5).** É usada por `sellAsset`, `sellRental`, `sellHouse` e pela venda forçada de ativos e de imóvel alugado. A venda forçada da casa não a usa e não cobra IR sobre o lucro (M4).
- **Contrato de `incomeOfYear`.** A linha do INSS tem rótulo próprio de propósito, para não contar como renda de trabalho (`year.ts:45`). O efeito é que um aposentado do INSS fica com limite 0 de cheque, cartão, empréstimo e financiamento (M2).
- **`fiAge`.** É gravado em `year.ts:127` (inclusive no ano em que o jogo acaba), lido em `retire`, em `Independencia.tsx`, em `FimDeJogo.tsx` e em `rankings.ts`. Contrato consistente.
- **`NOME_CASA`** foi exportado da config e reusado para "imóvel": a concordância sai errada (M3).

### Triagem do ledger (item → bloqueia | pode ficar — motivo)

**Rulings**
- Segundo fluxo de rng para economia e mercado → pode ficar. Preserva os testes antigos e a simulação confirma o determinismo.
- Economia sorteada no fim do ano e aplicada na abertura → pode ficar. Bate com a spec 6.4.
- Cheque acompanha a Selic por delta/12, entre 4% e 12% → pode ficar. É balanceamento.
- Venda na hora, só imóvel paga corretagem → pode ficar. Desvio de 6.9 ("prazo") declarado e justificado pela 6.4.
- Rendimentos antes do fechamento; a prévia não projeta retornos → pode ficar. A prévia é conservadora, o que é seguro.
- Garantia vendida não reduz o limite no mesmo fechamento → pode ficar. Somado a `creditLimit(s)`, calculado antes do `marketClose`, uma garantia em cripto que cai 95% ainda vale o limite cheio naquele ano (M5). É generoso, mas não quebra nada.
- Aposentado sem saque automático → pode ficar **desde que o I3 seja resolvido**. Sem isso, "o jogador precisa agir" vira "o jogador não consegue agir".
- Imóvel para alugar ao preço da casa; casa onde mora valoriza → pode ficar.
- P1–P9 (pré-voo) → podem ficar. Estão aplicados e testados.
- Ruling T5 (o teste do fiAge não discrimina o código antigo) → pode ficar. O requisito está fixado.
- T3, ruling '<tier>' como marcador do nome legível → pode ficar. A correção, porém, reusou `NOME_CASA` (feminino), daí o M3.
- T3, concern "sellHouse pode deixar a conta negativa" → pode ficar. É realista, e o cheque e a venda forçada tratam no fim do ano.

**Minors adiados**
- T1: teste v3 sem `market` → pode ficar. `save.test.ts:65` já cobre a v3 sem `economy`, e o código exige os dois.
- T1: clamp do `overdraftRate` nos limites sem teste → pode ficar. Teste barato, opcional.
- T2: `sellAsset` não usa o `net` do helper → pode ficar. Com taxa 0, `amount − ir` é igual a `net`.
- T2: guarda `value > 0` em `sale.ts` sem teste → **entra na onda** junto com o I2. É a mesma família de borda.
- T3: blocos de venda de imóvel e casa repetidos → pode ficar. Refatoração.
- T3: `sellHouse` quita só o 1º imobiliário, sem teste de saldo negativo → pode ficar. Só existe uma casa, logo um financiamento.
- T3: `marketClose.notes` vazio → pode ficar. Se a correção do I2 remover posição zerada, use `notes` para avisar ("X zerou").
- T3: sem teste de `marketClose` na crise → pode ficar. Barato, recomendado.
- **T4 (LEVAR À ONDA FINAL): holding com value 0 → linha de R$ 0 e NaN se cost 0 (`bank.ts:121-137`) → bloqueia.** Confirmei por execução: `cash` vira `NaN`, `bankrupt` dá `false` (porque `NaN < -limit` é falso) e o jogo continua. No save, `cash` vira `null`, `hasBaseShape` recusa e a partida se perde. Ver I2.
- **T4: o teste do centavo não prova o laço → entra na onda** (barato). É o núcleo do Review Focus 3: hoje o `+= 1` de `bank.ts:129` não tem teste que falhe sem ele.
- **T4: concordância "imóvel econômica" → entra na onda** (barato e visível em botão). Ver M3.
- T5: imports fora de ordem em `year.ts` → pode ficar.
- T6: o campo de valor não limpa depois da operação → pode ficar. É UX.
- T6: sem teste de venda parcial, de imóveis e de `Grafico` com menos de 2 pontos → pode ficar.
- T6: botão Vender de ativo em garantia não desabilitado → pode ficar. O motor recusa com mensagem clara, que aparece no aviso.
- T7: linha em branco dupla em `Economia.tsx:5` → pode ficar.
- T7: teste com '6%' literal → pode ficar. Está em teste, não em texto de interface.
- T7: cartão de economia repete o formato → pode ficar.

**Total: 1 item do ledger bloqueia** (value 0 / NaN na venda forçada). Outros 3 entram na onda por serem baratos (guarda de `sale.ts`, teste do laço do centavo, concordância).

### Problemas

#### Critical

Nenhum.

#### Important

**I1. A independência é trivial para quem mora com os pais, e o aposentado nos pais passa a ter custo de vida zero.** `src/engine/retirement.ts:11-14` com `src/engine/lifestyle.ts:84`.
- **Evidência:** `annualExpenses` usa `annualCostLines`, em que o custo de vida "com os pais" é 10% da renda (`CUSTO_VIDA_PAIS_FRACAO_RENDA = 0.1`). Simulei 40 seeds com salário mínimo, morando com os pais e pondo todo o saldo em Tesouro Selic: as 40 chegam à independência aos **21 anos**. A meta é R$ 61.904,75, ou 25 × R$ 2.476,19. Depois de `RETIRE`, `incomeOfYear` = 0, então o custo de vida vira 0: o próximo `currentYear` sai **vazio** e `annualExpenses` = 0.
- **Por que importa:** esvazia o objetivo central de 6.13 (25× as despesas *de uma vida*) e o ranking 6.14 "Independência mais cedo", que vira 21 para todos. Também contraria o Review Focus 5 ("as despesas continuam saindo"): para esse perfil, nada sai.
- **Correção proposta:** decidir com `kfh-decidir` e registrar em ADR, porque muda regra. Opção mais simples: em `annualExpenses` (e no custo de vida de quem não tem renda), usar como piso o custo de morar sozinho, `price(CUSTO_VIDA_SOZINHO_MENSAL * 12, s)` ou `moveOutMonthlyCost(s, 'economica') * 12`. Assim a meta passa a ser "pagar a própria vida". Outra opção: exigir que o jogador não more com os pais para atingir a independência. Testes: meta com piso morando com os pais, e aposentado nos pais com custo de vida > 0.

**I2. Posição com valor 0 nunca some, não pode ser vendida e, com custo 0, gera NaN no caixa.** `src/engine/invest.ts:108`, `src/engine/invest.ts:33`, `src/engine/bank.ts:127-137`.
- **Evidência:** `marketClose` faz `Math.max(0, round(value × (1 + r)))`. Uma posição pequena em cripto com −95% arredonda para 0 e continua no mapa. `sellAsset` recusa qualquer valor (`amount > h.value`), então "Vender tudo" dá "Valor inválido." para sempre. Na venda forçada, value 0 com cost > 0 lança "Venda forçada: … R$ 0,00". Value 0 com cost 0 (o custo chega a 0 por arredondamento em vendas parciais) dá `fracaoLucro = NaN`, depois `bruto = NaN` e `cash = NaN`. Executei: linhas `amount: null`, `cash NaN`, `bankrupt false`. Com o caixa em NaN, a checagem de falência nunca dispara e o save salvo é recusado por `migrate`.
- **Correção proposta:** (a) em `marketClose`, quando o novo `value` for 0, remover a posição e avisar em `notes` ("BitNova zerou."); (b) em `forcedSale`, `if (h.value <= 0) { remover; continue; }` antes da conta; (c) em `sellAsset`, remover a posição de valor 0 sem mexer em nada, ou não exibi-la na Carteira. Testes: cripto que zera some da carteira; venda forçada com `{ value: 0, cost: 0 }` mantém `cash` finito.

**I3. Aposentado com conta negativa e todos os ativos em garantia fica sem saída.** `src/engine/invest.ts:32` (não vende em garantia), `src/engine/invest.ts:58` (só libera com a conta positiva), `src/engine/actions.ts:76` (aposentado não pega emprego).
- **Evidência:** no rastreio da seed 2, um aposentado com garantias de alto valor entra no negativo por gastos médicos. O limite de 70% da garantia impede a venda forçada, os juros do cheque (~150% ao ano) compõem de −R$ 6.860 para −R$ 142 milhões em 11 anos, e o jogo acaba em falência. O jogador tinha ativos, mas nenhuma ação disponível para usá-los: não pode vender a garantia nem liberá-la, e não pode trabalhar.
- **Por que importa:** o Review Focus 5 pede "o jogador pode vender ativos; ninguém fica sem botão". Esse caminho não tem teste. A spec 6.8 diz "liberada quando o saldo estiver positivo", então a correção emenda a regra e precisa de decisão e ADR.
- **Correção proposta:** permitir `releaseAsset` quando `cash ≥ −creditLimit(estado sem essa garantia)`, ou seja, liberar desde que não estoure o limite. Alternativa: permitir vender a garantia com o produto indo direto para abater o saldo negativo. Teste: aposentado com conta negativa e só ativos em garantia consegue liberar ou vender e sair do negativo.

#### Minor

- **M1** `src/engine/careers.ts:115,127`: um aposentado pode se matricular num curso. A matrícula em meio período põe `job: 'part'` e a formatura põe `job: 'full'`, mantendo `retired: true`. Volta a ter salário com o selo "Aposentado", o que contorna o bloqueio de `TAKE_JOB`. Correção: bloquear matrícula de aposentado, ou desfazer `retired` quando ele volta a trabalhar.
- **M2** `src/engine/bank.ts:18-23` com `year.ts:46`: o INSS não conta em `incomeOfYear`. Aposentado do INSS tem limite 0 de cheque e cartão, não consegue empréstimo nem financiamento, e a linha "Parcelas acima de 30% da renda" (`wellbeing.ts:59`) dispara com qualquer dívida. Avaliar no Plano 4/5.
- **M3** `src/engine/invest.ts:146,156`, `src/engine/bank.ts:143`, `src/ui/components/Painel.tsx:19`, `src/ui/screens/investir/Imoveis.tsx:23,24,35,36`: aparece "imóvel econômica" e "imóvel para alugar econômica", com concordância errada em texto de botão. Correção: criar `NOME_IMOVEL` (econômico/padrão/premium/de luxo) em `config/lifestyle.ts` e ajustar os testes que procuram o texto.
- **M4** `src/engine/bank.ts:151-158`: a venda forçada da casa não cobra IR sobre o lucro e manda o jogador para aluguel econômico. Já `sellHouse` cobra IR e manda para os pais. A divergência é aceitável (o plano diz "casa como hoje" e a spec diz "passa a pagar aluguel"), mas foge do P5 ("toda venda usa `saleBreakdown`").
- **M5** `src/engine/year.ts:121`: o limite usado na venda forçada é `creditLimit(s)`, calculado antes do `marketClose`. Uma garantia que despenca no ano ainda vale o limite cheio. Coerente com o Ruling; registrar.
- **M6** Sem teste de ponta a ponta entre tasks: nenhuma partida de vários anos com investimentos, e nenhum round-trip de save no meio do jogo seguido de `endYear` igual. A simulação passou (0 NaN, 0 valores negativos, round-trip estável), mas nada na suíte fixa isso. Sugestão: um teste com 30 anos, compra, garantia e aposentadoria, checando `Number.isSafeInteger` no caixa e nas posições e `migrate(JSON(s))` → `endYear` idêntico.
- **M7** `src/engine/bank.test.ts:121-129`: os pares do teste "não deixa faltar 1 centavo" não exigem o laço de `bank.ts:129`. Achar um par em que o `ceil` inicial deixe `net < need` e incluí-lo.
- **M8** `src/engine/invest.ts:111`: o índice arredondado a 4 casas pode chegar a 0 depois de várias quedas de 95% e ficar 0 para sempre (gráfico chapado). É raríssimo.
- **M9** `src/ui/screens/investir/Independencia.tsx:18`: a regra diz "um múltiplo das suas despesas anuais" sem o número. A spec explica 25×. Mostrar `${META_INDEPENDENCIA}×` pela constante.
- **M10** `src/ui/screens/investir/Imoveis.tsx:18`: "O aluguel bruto sai do valor do imóvel" é ambíguo. Melhor: "O aluguel bruto é uma porcentagem do valor do imóvel por ano".
- **Riscos verificados e descartados:** rendimento explosivo (posição máxima de R$ 18,9 bilhões em 150 partidas, longe de 2^53 centavos; índice máximo de 2,7e9); valor negativo em carteira (nenhum: todo retorno é > −1 e o custo restante é ≥ 0); venda forçada que não fecha (sempre termina em saldo ≥ −limite ou em falência, salvo o NaN do I2).

### Avaliação

Integração, determinismo, migração de save e ordem do fim do ano estão sólidos, e os 5 itens do Review Focus têm teste. Falta o caminho "aposentado com tudo em garantia" do Focus 5 (I3).

**Pronto para PR:** Não

**Razão:** I1 torna a independência trivial (aos 21 anos com salário mínimo, morando com os pais) e zera as despesas do aposentado nos pais. I2 é um NaN alcançável que corrompe o caixa e o save. I3 é uma armadilha sem saída para o aposentado. I1 e I3 mudam regra da spec e pedem `kfh-decidir` + ADR antes do código.
