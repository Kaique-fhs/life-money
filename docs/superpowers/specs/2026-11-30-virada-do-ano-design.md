# Virada do ano (D2) — design

Data: 2026-11-30 · Status: rascunho para aprovação

## Intenção

Ao clicar em "Fim do ano", o Kaique quer entender o que aconteceu: "você investiu 10 reais em tais empresas, poxa deu certo, deu errado". Hoje o modal "Extrato dos N anos" (`src/ui/screens/ExtratoAno.tsx`) mostra listas soltas de linhas de dinheiro, pontos e textos do diário, sem antes/depois, sem resultado por investimento e sem o que vem a seguir.

Escolhas dele: **abordagem B** (o motor registra o ano) e **layout D2** (mockup em `.superpowers/brainstorm/27528-1796065305/content/virada-ac.html`, coluna D2):

1. **Destaques do ano** no topo (3–4 manchetes verdes/vermelhas/neutras).
2. **"O que você fez nos N anos"**: tópicos recolhíveis — cada um mostra o resultado numa linha e abre o detalhe ao tocar. Investimentos já vem aberto.
3. **"Nos N+1 anos"**: sempre aberto, em quadradinhos (economia, curso, parcelas, salário) + avisos.
4. Botão **"Começar os N+1 anos"**.

## Metas

- O relatório do ano (`YearReport`) passa a guardar, de forma exata:
  - `inicio` e `fim`: conta, patrimônio, felicidade e saúde (antes e depois do fechamento);
  - `investimentos`: para cada ativo que você tinha no fechamento — id, nome, valor antes, valor depois, retorno do ano (%). Ativo que "virou pó" aparece com depois = 0;
  - `marcos`: acontecimentos da vida com ícone e tom (bom/ruim/neutro) — nota do ENEM, entrada/matrícula em curso, formatura, emprego/promoção, casamento, filho, divórcio, esgotamento, independência financeira.
- Tela nova da virada do ano no layout D2, substituindo o modal atual, com os componentes visuais do jogo (Botao, Secao/ícone, etc.).
- Tópicos de "O que você fez": **Investimentos** (total do ano em R$ + cada ativo com selo "deu certo"/"deu errado" e %), **Dinheiro** (conta antes → depois; detalhe: o que entrou e o que saiu, linha a linha, a partir do `money` atual), **Carreira e estudo** (marcos desse grupo), **Família** (só aparece se houver marco de família), **Felicidade e saúde** (antes → depois; detalhe: as linhas de pontos atuais).
- "Nos N+1 anos", calculado do estado novo: economia do ano que começa (IPCA, Selic, fase), curso em andamento (`nome anos feitos/total`) ou "Sem curso", parcelas de dívidas a pagar no ano, salário líquido mensal; avisos quando houver parcela, conta negativa ou felicidade perto do esgotamento.
- Destaques: até 4, escolhidos por uma função pura e testada: maior ganho e maior perda entre os investimentos (se houver), marcos de tom bom/ruim, e queda/alta forte de felicidade ou saúde.

## Fora do escopo

- Histórico de relatórios de anos anteriores (reabrir pelo Diário) — fica para depois.
- Mudar qualquer regra do jogo, valor ou sorteio. Só registrar o que já acontece.
- Dicas educativas por ativo além de uma frase curta opcional.

## Antimetas

- Número que não bate com o que de fato aconteceu (ex.: retorno do ativo diferente do aplicado pelo motor).
- Quebrar saves existentes: um save antigo com `lastReport` sem os campos novos continua abrindo; a tela cai num modo simples (mostra o que existe).
- Mudar a ordem de consumo de números aleatórios (o balanceamento e os testes por semente dependem disso).

## Restrições

- Motor puro em `src/engine/`; o fechamento é `endYear` em `src/engine/year.ts`; o mercado fecha em `marketClose` (`src/engine/invest.ts`), que já calcula valor novo por ativo e guarda `market.lastReturn`.
- Campos novos do `YearReport` são **opcionais** no tipo, para o save antigo continuar válido sem subir `SAVE_VERSION`.
- Visual: componentes de `src/ui/components/`, tokens de `styles.css`, contraste ≥ 4,5:1, toque ≥ 44px, 360px sem estourar.
- Pedido do Kaique: padronizar com componentes reaproveitáveis.

## Abordagens consideradas

- **A. Só na tela (foto antes/depois):** barato, mas some ao recarregar e mistura compra/venda com rendimento. Descartada pelo Kaique.
- **B. O motor registra o ano:** escolhida. Exata, testável, sobrevive ao recarregar.

Layouts considerados: A (dois blocos), B (por tópico), C (manchetes + abas), D1 (manchetes + dois blocos abertos), **D2 (manchetes + dois blocos com tópicos recolhíveis) — escolhido**.

## Decisões de como fazer (minhas, corrigíveis)

- `marketClose` passa a devolver também a lista por ativo (antes, depois, retorno); `endYear` a coloca no relatório. Nenhum sorteio novo.
- Os `marcos` nascem onde o motor já escreve o diário desses acontecimentos (ENEM, estudo, carreira, família, esgotamento, independência), com tom definido no próprio motor.
- Destaques e agrupamento de dinheiro são funções puras da interface, testadas sem render.
- Tópico recolhível vira componente reaproveitável `Topico` (resumo numa linha, detalhe abre/fecha, acessível por teclado, `aria-expanded`).
- Modo simples para relatório antigo: sem `inicio`/`investimentos`/`marcos`, mostra só Dinheiro e Felicidade/saúde com as linhas que existem.

## Verificação

- Testes do motor: o retorno registrado por ativo é igual ao aplicado (mesma semente); antes/depois batem com o estado; marcos aparecem nos casos certos; nenhum sorteio a mais (testes de balanceamento e por semente seguem verdes).
- Testes da interface: destaques escolhidos corretamente; tópicos abrem/fecham; "Nos N+1 anos" com e sem curso/dívida; relatório antigo não quebra.
- Capturas em 360 e 1280px de uma virada real.
