# Plano 6, Task 5: pendências menores dos Planos 1 a 5

Fontes: rulings dos Planos 2 a 5, ledger do Plano 1, handoff e os "minor (deferred)" do Plano 6.
Regra desta task: não muda regra de jogo nem balanceamento (a simulação de `balance.test.ts` continua valendo).

## Corrigidas nesta task

- Carteira: texto da garantia atualizado pelo ADR-001 (vende com a conta negativa; libera com a conta positiva).
- Investir e Carteira: o campo de valor limpa depois de investir ou vender com sucesso.
- Dívidas: dívida em carência mostra "em carência, sem parcela" no lugar de "próxima parcela R$ 0,00"; texto diz que a parcela sai na abertura do próximo ano (Plano 2, minor 5).
- Rankings: `loadEntries` lido uma vez (useMemo); abas ligadas ao painel por `aria-controls` e `aria-labelledby` (Plano 1, T14).
- Tutorial: "quatro seguros" vira contagem e lista derivadas de `SEGUROS`.
- Save: `SAVE_VERSION` exportada de `engine/types.ts`, usada em `state.ts`, `types.ts` e Configurações (sem `VERSAO_SAVE` local). Teste "save v5 do Plano 5 continua carregando".
- Texto do financiamento: "o banco vender a casa" no lugar de "vender ou perder" (Plano 2, minor 7).
- Independência: mostra `META_INDEPENDENCIA`× no lugar de "um múltiplo" (Plano 3, M9); Imóveis: texto do aluguel sem ambiguidade (Plano 3, M10).

## Corrigidas na Task 4 (balanceamento)

- Divórcio frequente (P4 M1): `DIVORCIO.base` de 0,02 para 0,01.
- Oportunidades dominantes (P5): `COLECIONADOR_MULT` de [0,5; 3] para [0,4; 1,9] e taxa do hackathon igual ao valor esperado do prêmio.

## Já corrigidas em ondas anteriores (conferidas no código)

Duplicação de faixa e custo do filho e da pensão na UI (`childMonthlyCost`, `playerWorkIncome`), confirmação do divórcio, `TRY_CHILD` ao desligar, concordância de imóvel (`NOME_IMOVEL`), textos de Moradia e do cartão, avisos da prévia em `Resumo` (`p.state`, `p.cashAfter`), catálogo de imprevistos com `price` e `className="tabela"`.

## Ficam para depois (uma linha cada)

- Prévia ignora gastos médicos (P2): projetar o pior caso mudaria o aviso de falência, que é regra de jogo e de balanceamento.
- Aviso de evento do banco com limite diferente do real, rotativo pago com cheque, fatura sumindo do extrato (P2 8 a 10): mudam mecânica ou exigem redesenho do extrato.
- Garantias e Selic no cheque, banco padrão duplicado em `save.ts` e `state.ts`, testes de borda de banco e UI do Plano 2: custo/benefício baixo, lógica já coberta pelo motor.
- Matrícula de aposentado, INSS fora de `incomeOfYear`, `marketClose` com índice a 0, venda forçada sem IR (P3 M1, M2, M4, M5, M8): mudam regra; M4 e M5 já registrados como coerentes com rulings.
- Teste de ponta a ponta de 30 anos e de duplicação de pares do centavo (P3 M6, M7): exigem simulação nova; a de `balance.test.ts` cobre o determinismo e a ausência de NaN.
- Cônjuge sem idade, pensão zerada na aposentadoria, `tryingChild` após nascimento, spec 6.10 sem emenda (P4 M2, M6 a M8): balanceamento ou regra; a spec 6.10 deve ganhar a emenda pelo controlador, fora desta task.
- Demissão por profissão, colecionável fora da venda forçada, hackathon para aposentado, aviso de saúde e felicidade no cartão (P5 1 a 6, 10): balanceamento ou regra.
- Minors de teste do Plano 1 (T2, T3, T5 a T13: bordas, enums de ranking, Math.round em negativos, onClose inline do Modal, key por índice): sem bug visível; só reforço de teste de baixo valor.
- Prévia sem custos e saúde, "~152%" fixo: o texto já deriva da config (`compound`); a prévia sem saúde cai no primeiro item.
- Venda forçada depois dos juros do cheque especial (Plano 6, preocupação 2 da Task 4): no fechamento, os juros do cheque são cobrados antes da venda forçada dos investimentos, então um estudante com Tesouro que cobriria o imprevisto paga os juros do cheque antes e pode quebrar. Inverter a ordem muda regra de jogo e a simulação de `balance.test.ts`, por isso fica para uma decisão do usuário.
- Plano 6: url absoluta do fundo e hrefs absolutos (base '/'), maskable só SVG, `npm audit` (4 moderadas transitivas de build), setas no carrossel (o foco nas pontas foi corrigido com `aria-disabled`), margem de falência 2% vs 5%, FI mediana aos 78 apoiada no INSS, comentário do partTime no bot, literais 0,1/0,5 em `events.test`: sem efeito para o jogador ou ligados à calibração da Task 4.
