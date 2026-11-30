# Revisão final: feat/plano-2-banco (bdad441..d0593cf)

Revisor: kfh-revisor-final (Opus). Só leitura. Rodei `npx vitest run` uma vez: 23 arquivos, 221 testes, todos verdes.

**Veredito: Não pronto.** Há 1 Important (de correção curta, uma regra de CSS). Nenhum Critical. Nenhum minor adiado do ledger bloqueia.

### Aderência à spec

- **6.4 (ciclo e tempo dentro do ano):** a conta pode ir até o cheque especial em qualquer compra (`bank.ts:51`). As compras no cartão vão para a fatura (`bank.ts:40-49`). No fechamento, o saldo negativo e o rotativo pagam 12 meses de juros compostos (`bank.ts:64,80`). A prévia passou a contar os juros (`Resumo.tsx:20-54`). A ordem do fechamento é saúde → banco → felicidade → fim de jogo. Ela difere da 6.4 só na posição da saúde, que já vinha do Plano 1 e foi mantida para não mudar a ordem do rng. Também está coberto pelo ruling "felicidade depois do fechamento".
- **6.7 (estresse financeiro):** a regra "rotativo −5" existe (`wellbeing.ts:63`, `config/wellbeing.ts:23`) e as duas regras de estresse anteriores continuam.
- **6.8:**
  - Conta negativa até o limite: ok.
  - Cheque especial: limite de 50% da renda mensal e juros de 8% ao mês, com o equivalente anual mostrado (`Conta.tsx:132-133`, `Comparacao.tsx`). A spec fala em "saldo negativo médio"; o código usa o saldo final. A 6.4 é mais específica ("o ano não tem meses") e dá razão ao código.
  - Eventos aleatórios de limite e de juros: ok (`bank.ts:130-149`).
  - Cartão: limite de 1× a renda mensal, fatura debitada da conta, o resto vira rotativo a 12% ao mês, aumentos aleatórios de limite: ok.
  - Comparação rotativo × cheque × empréstimo (e financiamento): ok.
  - Empréstimo pessoal: Selic + 10 p.p., prazo de 1 a 5 anos, teto de 50% da renda menos as parcelas, quitação antecipada sem juros futuros: ok.
  - Financiamento: SAC, entrada de 20%, prazo até 30 anos, Selic + 3 p.p., teto de 30% separado: ok.
  - Estouro: só carro e casa (o resto foi adiado ao Plano 3 por ruling); a casa sai com 20% de desconto e vira aluguel: ok.
- **Adiado com ruling, não cobrado:** garantias, juros do cheque acompanhando a Selic, ordem completa de venda forçada.
- **Fora da spec e fora do plano:** a venda normal de imóvel com 6% de corretagem (6.8) não existe. Ela também não está no "Fora deste plano". Sem impacto agora, porque não há ação de vender a casa, mas o texto de `Financiamento.tsx:235` fala em "vender" (ver os Minor).
- **Construído sem pedido da spec:** a regra do "cartão estourado" (ruling P11, assumida pelo plano). Tudo bem.
- **Global Constraints:**
  - Centavos inteiros: ok. `brl` arredonda, `takeLoan` e `financeHouse` validam `Number.isInteger`.
  - Motor sem React, `window` ou `Math.random`: ok.
  - Números na config: ok. As únicas exceções são `PRAZOS = [5,10,15,20,25,30]` em `Financiamento.tsx:217`, que estão no plano, e o 44px.
  - Textos de UI sem número fixo: ok. "~152%" e "50" agora vêm da config/`formatPct`.
  - Acessibilidade: ver o Important.

### Integração entre tasks

- **Fechamento × prévia:** `closingProjection` chama as mesmas `bankClose` e `forcedSale` com o mesmo `creditLimit(s)` que o `endYear` usa (`bank.ts:118-127`, `year.ts:98-107`). A única fonte de divergência no dinheiro são os gastos médicos (`year.ts:94`), que o plano excluiu de propósito.
- **Divergência pequena na felicidade:** a prévia usa `annualDebtPayments(state)` (`Resumo.tsx:21`), e o `endYear` usa `annualDebtPayments(st)` depois da venda forçada (`year.ts:111`). Quando a venda forçada quita o financiamento, a prévia pode cobrar "Parcelas acima de 30%" e o fechamento não. Ver os Minor.
- **Textos de regra × motor:**
  - `Conta.tsx` (juros no fechamento, pagar antes evita, venda forçada e depois falência) bate com `bankClose`/`forcedSale`.
  - `Cartao.tsx` bate, mas omite duas regras do motor: os juros do rotativo só começam no fechamento seguinte (ruling) e o "cartão estourado" cobra o excedente na conta. Ver os Minor.
  - `Moradia.tsx:25` bate.
  - `Resumo.tsx:52`: a condição do aviso do cartão é a mesma do `bankClose` (`cardInvoice > max(0, cash)` ou rotativo > 0).
- **Determinismo do rng:** a ordem é saúde (`healthLines`), vestibular, carreira, morte natural e só então `bankEvents` (`year.ts:157-165`). `bankClose`, `forcedSale` e `closingProjection` não usam rng. `bankEvents` sempre consome os três `chance` (o teto é testado depois do `&&`), e `uniform` só quando o terceiro acerta, o que é determinístico. `buyQualification` sorteia antes do `pay`, mas descarta o rng se o `pay` recusar. Preservado.
- **Contratos:** `Result`/`insufficientFunds` em `bank.ts`, com reexport em `lifestyle.ts`. `annualDebtPayments` em `loans.ts`, com reexport em `year.ts`. Não há ciclo. `paymentDue` é consumido igual pelo `openYear` (`year.ts:43`), por `annualDebtPayments`, `maxLoan` e `Dividas.tsx`. O SAC fecha em zero: no último ano, `round(principal/1)` é igual ao principal.
- **Save:** a v1 migra para a v2 com o banco padrão e `system: 'price'` nas dívidas. A `SAVE_KEY` não mudou. `netWorth`, `peakNetWorth` e o modal "Patrimônio" enxergam a fatura e o rotativo.

### Review Focus (cobertura)

1. **Cartão sem renda ou acima do disponível:** coberto (`bank.test.ts`, "cartão recusa acima do disponível e sem renda").
2. **Save v1 → v2:** coberto por `migrate` (`save.test.ts`). `loadGame` delega a ele.
3. **A prévia avisa falência ou venda forçada com juros:** coberto (`bank.test.ts` na projeção; `Resumo.test.tsx` com três casos). Ressalva: os gastos médicos ficam fora (Minor).
4. **Empréstimo inválido:** prazo, valor 0, valor não inteiro e valor acima do disponível estão cobertos. "Sem renda" está coberto indiretamente (`maxLoan(startGame) = 0` → "Valor acima do disponível: R$ 0,00."). A mensagem é clara.
5. **Venda forçada da casa financiada:** coberto (`bank.test.ts`).

### Riscos de jogo real

- **Sem saída:** não encontrei caminho novo. Com renda 0, os limites ficam em 0 e qualquer saldo negativo é falência. Isso já vinha do Plano 1 e a prévia avisa.
- **Dívida sem fim:** o rotativo tem teto no limite do cartão. O excedente vai para a conta e o `PAY_CARD` quita quando o saldo é positivo, o que acontece depois da abertura do ano com salário. Price e SAC terminam.
- **Conta que não fecha:** a venda forçada de uma casa financiada nunca gera saldo líquido negativo, porque o saldo devedor máximo é 80% do valor, igual ao produto da venda com desconto.
- **Save que quebra:** a v2 só valida `isObj(bank)`. É aceitável, porque só o próprio jogo grava.

### Triagem do ledger (item → bloqueia | pode ficar — motivo)

**Rulings**
- Garantias e Selic adiadas ao Plano 3 → pode ficar. Dependem de investimentos; o custo (limite sem garantia) é pequeno.
- Juros do rotativo só sobre o rotativo herdado → pode ficar. É coerente com a 6.4 "quem quitar antes não paga". Só falta dizer isso no texto do cartão (Minor 2).
- Compras voluntárias no cheque especial → pode ficar. É a 6.4 literal, e a prévia mitiga.
- Felicidade depois do fechamento → pode ficar. É a ordem da spec.
- P1 a P11 → pode ficar. Todos foram aplicados e conferidos no código. P11 ("cartão estourado") está correto no motor, mas não está explicado na UI (Minor 2).

**Minors adiados**
- T1, literal do banco padrão duplicado em `save.ts:23-26` e `state.ts:40-43` → pode ficar. Mesmas constantes; o risco é de divergência futura. Extrair `defaultBank()` no Plano 3, que mexe no banco.
- T1, save v2 só valida `isObj(bank)` → pode ficar. Só o próprio jogo grava o save.
- T1, falta teste de `migrate(v2)` idempotente → pode ficar. O código devolve o objeto como está.
- T2, faltam testes de `pay:'cartao'` em assinatura, qualificação, equipamento, cursinho e bootcamp → pode ficar. Todos passam por `charge → pay`, que é testado.
- T2, falta teste de `buyCar` no cartão recusado com estado intacto → pode ficar. `sold` é local e não vaza (`lifestyle.ts:44-46`).
- T2, `method` padrão redundante em `charge` → pode ficar. É cosmético.
- T3, faltam testes de `forcedSale` só com carro e de casa sem financiamento → pode ficar. Os ramos são simples e o caso combinado é testado.
- T3, tetos de `bankEvents` (o rng avança no teto) → pode ficar. Inspecionei: o `chance` é avaliado antes do teste do teto.
- T3, falta teste do saldo depois do cartão estourado → pode ficar.
- T3, falta teste de `bankEvents` só quando o jogo continua → pode ficar. O `if (!over)` é direto (`year.ts:161`).
- T3, falta teste de falência por cartão estourado → pode ficar. Recomendo como primeiro teste de ponta a ponta na próxima onda (ver abaixo).
- T4, faltam testes de `maxLoan` com parcelas existentes ou folga ≤ 0 e de `takeLoan` com id `d2` → pode ficar.
- T5, faltam testes de UI de Pagar cartão, Financiar e Quitar, e o seletor `closest()` está frouxo → pode ficar. Toda a lógica está no motor e é testada.
- T6, o teste do cartão na Vida só confere a mudança → pode ficar. **Mas** ele não teria pegado o Important abaixo.
- T6, falta teste do texto de Moradia e teste positivo do aviso de rotativo → pode ficar.

**Itens do ledger que bloqueiam: 0.**

### O que nenhuma task testou (ponta a ponta)

- Uma compra no cartão sem pagar, seguida de `endYear` duas vezes: rotativo → juros → cartão estourado → venda forçada ou falência pelo `endYear` real.
- `endYear` com casa financiada e conta além do limite: venda forçada com quitação pelo fluxo real, e não só por `forcedSale` isolado.
- Igualdade `closingProjection(s).state.cash` = `endYear(s)` antes da abertura, num estado sem gastos médicos. É o contrato prévia × fechamento.
- `migrate(v1)` seguido de `endYear`: o save antigo continua jogável com `bankEvents`.

### Problemas

#### Critical
Nenhum.

#### Important

1. **A forma de pagamento escolhida é invisível.** `src/ui/screens/vida/pagamento.tsx:306-307` e `src/ui/styles.css:57`.
   - **O problema:** "Pagar com conta" e "Pagar com cartão" só mudam o `aria-pressed`. Não existe regra de CSS para `[aria-pressed='true']`, e os dois botões ficam amarelos e idênticos.
   - **Por que importa:** quem enxerga não sabe se a próxima compra vai para a conta ou para o cartão. A compra no cartão pode virar rotativo a ~290% ao ano, e é justamente a lição que o banco quer ensinar. A única pista é o "Cartão disponível" mudar depois da compra. Também fere a Global Constraint de acessibilidade, porque o estado aparece só para leitor de tela. O teste da Task 6 não pega isso, porque usa o nome acessível.
   - **Correção:** uma regra no padrão de `.abas [role='tab'][aria-selected='true']`, por exemplo `.escolha-pagamento .btn[aria-pressed='false'] { background: #fff; color: var(--texto-suave); border: 1px solid #0003; }`. Opcionalmente, um texto visível "Forma de pagamento: cartão". Vale também um teste que confira que só um botão tem `aria-pressed=true`.

#### Minor

1. **A prévia ignora os gastos médicos.**
   - **Onde:** `src/engine/bank.ts:117-127` × `src/engine/year.ts:94`.
   - **Problema:** com saúde abaixo de 50, o fechamento cobra de R$ 3.000 a R$ 15.000 × `priceIndex` antes do banco. A prévia pode dizer que a conta fecha bem e o `endYear` levar à falência. A exclusão é decisão do plano e já vinha do Plano 1.
   - **Correção:** quando `health < GASTO_MEDICO.abaixo`, mostrar o aviso "Gastos médicos de até R$ X podem piorar o saldo" ou projetar com o pior caso.
2. **O texto de regra do cartão está incompleto.**
   - **Onde:** `src/ui/screens/banco/Cartao.tsx:78`.
   - **Falta dizer:** (a) que os juros do rotativo só começam no fechamento seguinte, conforme o ruling; (b) que o rotativo acima do limite do cartão é cobrado na conta, conforme P11. Também não mostra o equivalente anual, que a prévia mostra.
   - **Correção:** completar a frase a partir da config.
3. **A felicidade prevista conta parcelas que a venda forçada elimina.** `src/ui/screens/Resumo.tsx:21`. Usa `annualDebtPayments(state)`, enquanto o `endYear` usa o estado depois da venda (`year.ts:111`). Correção: `annualDebtPayments(p.state)`.
4. **Falta o aviso de "conta negativa" quando só o estouro do cartão deixa a conta negativa.** `src/ui/screens/Resumo.tsx:49`. A condição usa `state.cash < 0`. Se a conta está positiva e o cartão estourado a deixa negativa dentro do limite, não aparece o aviso de juros futuros nem o de felicidade "Conta no negativo". O aviso do cartão aparece. Correção: usar `p.cashAfter < 0`.
5. **A tela de dívidas descreve errado quando a parcela é cobrada.**
   - **Onde:** `src/ui/screens/banco/Dividas.tsx:12,19`.
   - **Problema:** diz "Parcelas saem da conta no fim do ano" e "parcela deste ano". Pela 6.4, a parcela sai na abertura do ano seguinte. Para um empréstimo recém-tomado, a "parcela deste ano" não é cobrada neste ano.
   - **Correção:** "Próxima parcela" e "saem na abertura do próximo ano".
6. **O texto de Moradia ignora o financiamento.** `src/ui/screens/vida/Moradia.tsx:22` ainda diz "Casa própria é paga à vista", mas agora existe financiamento na aba Banco. Correção: mencionar o financiamento.
7. **O texto do financiamento cita uma venda que não existe.** `src/ui/screens/banco/Financiamento.tsx:235`, "Se você vender ou perder a casa, o saldo é quitado". Não há ação de vender a casa (venda normal com 6% da 6.8). Correção: "Se o banco vender sua casa".
8. **O aviso de evento do banco pode mostrar um limite diferente do real.**
   - **Onde:** `src/engine/bank.ts:137,141`.
   - **Problema:** o valor anunciado de "limite aumentou para R$ X" usa a renda do ano que fechou. O limite real do ano seguinte usa a nova renda (reajuste, burnout), então o número anunciado pode não bater.
   - **Correção:** anunciar a fração ou o múltiplo ("X% da renda mensal"), ou recalcular depois do `openYear`.
   - **Outro problema:** "juros mudaram para Y%" pode sortear a taxa atual.
9. **Não é possível pagar o rotativo usando o cheque especial.** `src/engine/actions.ts:42-44`. Pagar o rotativo (~290%) com cheque (~152%) é o movimento certo que a comparação ensina. Ao mesmo tempo, quitar um empréstimo de 22% pelo cheque é permitido (`Dividas.tsx:13`). É coerente com o plano, mas a lição sai invertida. Considerar no Plano 3.
10. **A fatura some do extrato do ano.** `bank.ts:90` zera `cardLines`, então o relatório mostra só a linha "Fatura do cartão" somada. Considerar listar as compras do cartão no extrato.

### Avaliação
**Pronto para PR:** Não
**Razão:** O motor, a integração prévia × fechamento, o determinismo e os 5 itens do Review Focus estão corretos e testados (221 verdes). Falta só tornar visível a forma de pagamento escolhida na Vida (Important 1), uma correção de uma regra de CSS. Os Minor podem ir para a próxima onda.
