# Visual de jogo (direção B) — base nova e Banco piloto

Data: 2026-11-30 · Status: rascunho para aprovação

## Intenção

O Kaique acha a aparência do Life Money "ainda crítica" por dois motivos, nas palavras dele: falta **cara de jogo** e há **campos tortos**. A tela do Banco (aba Empréstimo) é o pior caso: campo de valor com aparência nativa do navegador, select minúsculo, rótulos na mesma linha do campo, simulação como texto solto e cartão claro largo demais sobre fundo escuro.

Ele escolheu, entre três mockups, a **direção B: painel de jogo escuro** — cartões escuros com relevo, botões "apertáveis" (sombra embaixo que afunda ao clicar), fonte arredondada, ouro (`#FFC83D`) como destaque. Mockup de referência: `.superpowers/brainstorm/14259-1796056325/content/estilo-banco.html` (coluna B).

E escolheu o **caminho 1**: trocar a base visual do jogo inteiro de uma vez (nada de tela clara e tela escura convivendo) e refazer o Banco por completo como tela piloto.

## Metas

1. Todas as telas passam a usar a base B: cartões escuros com relevo, botões apertáveis, campos/selects/abas no padrão novo, fontes Baloo 2 (títulos, botões, números grandes) e Nunito (texto).
2. Nenhum campo torto em lugar nenhum: todo `input` (inclusive `type="number"`) e todo `select` com a mesma altura, borda, fundo e rótulo **acima** do campo.
3. Banco refeito com peças novas, reaproveitáveis depois em Vida e Investir:
   - **Campo de dinheiro**: prefixo "R$" dentro do campo, valor grande.
   - **Seletor de prazo**: botões lado a lado em vez de `select`.
   - **Painel de simulação**: parcela por ano, total pago, custo dos juros e barra de uso do limite disponível.
   - **Aviso de conta no vermelho**: aparece quando o saldo da conta está negativo.
   - **Atalhos de valor** (no Empréstimo): +500, +1.000, "Cobrir a conta" (preenche o valor que zera o saldo negativo) e "Máximo" (preenche o disponível).
   - Ícone no topo de cada seção do Banco (quadrado dourado com emoji), como no mockup.
4. Contraste AA (≥ 4,5:1) mantido em todos os pares de texto e fundo, com o teste `src/ui/styles.test.ts` atualizado para os tokens novos.

## Fora do escopo (não-metas)

- Reestruturar Vida, Investir, Eventos e Resumo além do que a base nova muda sozinha. Elas ganham o visual B pelos estilos compartilhados; peças novas (campo de dinheiro, seletor de prazo) só entram nelas numa rodada futura.
- Tema claro ou alternância de tema.
- Animações além do "afundar" do botão e transições curtas de estado.
- Mudar qualquer regra do jogo. Os atalhos de valor são conveniência de interface: só preenchem o campo, o jogador ainda confirma, e o motor continua validando como hoje.

## Antimetas (falha mesmo se "funcionar")

- Qualquer texto abaixo de 4,5:1 de contraste.
- Campo, botão ou rótulo desalinhado ou estourando a largura em tela de 360px.
- Jogo deixar de abrir offline (PWA): fontes não podem vir do Google Fonts em tempo de execução.
- Alvo de toque menor que 44px.
- Animação ignorando `prefers-reduced-motion` (a regra global atual deve continuar valendo).

## Restrições

- Stack atual: React 19 + Vite + CSS puro em `src/ui/styles.css` (sem biblioteca de UI). Continua assim.
- Os testes usam Testing Library por rótulo e papel acessível. Os nomes acessíveis atuais ("Valor (R$)", "Pedir empréstimo", abas por nome) continuam valendo; onde um `select` vira seletor de botões, o teste muda para o papel novo (ver "Seletor de prazo").
- Nenhum ADR em `docs/ams/adr/` trata de visual; nada a respeitar ou emendar.
- O jogo está publicado no GitHub Pages; base de caminho `/life-money/` (o fundo usa `url('/fundo-cidade.svg')` hoje — não mexer nisso aqui).

## Abordagens consideradas

1. **Base nova no jogo todo + Banco completo** — escolhida. Um visual só em produção, e os campos tortos somem em todas as telas. Custo: as telas pensadas para cartão claro precisam de ajuste de cor nas superfícies internas.
2. **Tema só no Banco (classe escopada)** — mais rápido e sem risco para outras telas, mas o jogo ficaria metade escuro, metade claro até migrar o resto, e os campos tortos continuariam fora do Banco. Descartada pelo Kaique.
3. **Adotar biblioteca de UI ou Tailwind** — descartada por mim: o projeto é CSS puro com tokens e um teste de contraste que lê o CSS; trocar a stack é custo sem ganho para este objetivo.

## Decisões de como fazer

### Tokens (em `:root` de `styles.css`)

O cartão deixa de ser claro. Proposta de valores (o construtor pode ajustar tons desde que o teste de contraste passe):

| Token | Papel | Valor proposto |
|---|---|---|
| `--painel` | barra do topo e de baixo | `#0F1626` (mantém) |
| `--card` | fundo do cartão | `#1C2747` (topo do gradiente `#1f2b4f` → `#18223f`) |
| `--card-borda` | borda do cartão | `#31427A` |
| `--card-sombra` | relevo embaixo do cartão | `#0A0F22` |
| `--superficie` | campos, blocos internos (numero, opcao, cartao, curso, lista-bloco) | `#0E1530` |
| `--superficie-borda` | borda de campos e blocos | `#3B4F8F` |
| `--texto` | texto principal sobre cartão | `#EEF2FF` |
| `--texto-suave` | texto secundário | `#9FB0D8` |
| `--amarelo` | destaque, botão principal | `#FFC83D` (mantém) |
| `--amarelo-sombra` | relevo do botão principal | `#B8860B` |
| `--texto-sobre-amarelo` | texto em botão/aba dourada | `#2A1D00` |
| `--azul` / `--azul-sombra` | opção escolhida (seletor de prazo) | `#5B8CFF` / `#2C4FB0` |
| `--verde` / `--vermelho` | dinheiro positivo / negativo sobre fundo escuro | partem de `--verde-sobre-escuro` e `--vermelho-sobre-escuro` |

Os pares `-sobre-claro` deixam de existir (ou ficam só onde ainda houver fundo claro, se houver). `.money.pos/.neg` passam a usar os pares escuros em qualquer lugar. Hoje a cor do texto em cima do amarelo é `#1E2430` fixo em vários pontos; passa a ser `var(--texto-sobre-amarelo)`.

O teste de contraste ganha os pares novos: `--texto` e `--texto-suave` sobre `--card` e sobre `--superficie`; `--verde` e `--vermelho` sobre `--card` e `--superficie`; `--texto-sobre-amarelo` sobre `--amarelo`; branco sobre `--azul`.

### Fontes

Baloo 2 (700/800) e Nunito (500/700/800) empacotadas no build via pacotes `@fontsource/baloo-2` e `@fontsource/nunito`, importados no `main.tsx`. Assim o Vite inclui os arquivos e o service worker do PWA os põe em cache. `font-display: swap`; a pilha de fallback continua sendo a do sistema.

- Nunito: corpo do texto (`body`).
- Baloo 2: `h1`–`h3`, `.btn`, abas, números grandes (`.painel .money`, simulação, campo de dinheiro).

### Peças compartilhadas restiladas (valem para todas as telas)

- **Cartão** (`.card`): gradiente `--card`, borda 2px `--card-borda`, sombra `0 6px 0 var(--card-sombra)`, raio 18px.
- **Botão principal** (`.btn`): fundo `--amarelo`, texto `--texto-sobre-amarelo`, Baloo 2 800, raio 14px, sombra `0 4px 0 var(--amarelo-sombra)`; em `:active`, desce 2px e a sombra encolhe (respeitando reduced-motion). Botão secundário (`.btn-sec`) no mesmo formato, fundo `--superficie`, borda `--superficie-borda`.
- **Campos**: todo `input` de texto e número e todo `select` dentro de `.card` com altura 48px, fundo `--superficie`, borda 2px `--superficie-borda`, raio 12px, texto `--texto`, `color-scheme: dark`; foco com borda dourada (o `:focus-visible` global continua). Checkbox mantém o rótulo ao lado.
- **Rótulo acima do campo**: `.card label` que envolve `input`/`select` vira coluna (rótulo em cima, campo embaixo, largura total até um máximo legível). Rótulo em maiúsculas pequenas, `--texto-suave`, peso 800. Labels de checkbox continuam em linha.
- **Abas e sub-abas** (`.abas [role='tab']`): sem fundo branco; inativa com texto `--texto-suave` e fundo transparente ou `--superficie`; ativa dourada com sombra `--amarelo-sombra`.
- **Superfícies internas** que hoje são `#fff` (`.numero`, `.opcao`, `.cartao`, `.curso`, `.lista-bloco li`, `.ajuda`, `.avatar`) passam a `--superficie` com borda `--superficie-borda`. Bordas `#0001`/`#0002` (pensadas para fundo claro) viram `--superficie-borda` ou um tom claro translúcido.
- **Alerta** (`.alerta`): fundo vermelho translúcido, borda 2px vermelha translúcida, texto claro avermelhado com contraste AA.
- **Painel do topo**: os quatro itens (Patrimônio, Conta, Felicidade, Saúde) também ficam escuros, no estilo do cartão, para coerência. *Decisão minha; o mockup não mostrava o topo.*

### Banco

Cada aba do Banco usa `Secao` com um ícone novo opcional (prop `icone`) desenhado como o quadrado dourado do mockup. Sem `icone`, `Secao` fica como hoje (Vida não muda de estrutura).

Peças novas em `src/ui/components/`:

- **`CampoDinheiro`**: rótulo acima, prefixo "R$" visível dentro da moldura, `input type="number"` (ou `inputMode="decimal"`) com o nome acessível igual ao de hoje (ex.: "Valor (R$)"). Recebe valor e `onChange` como hoje.
- **`SeletorPrazo`**: grupo de botões com `role="radiogroup"` e cada opção `role="radio"` com `aria-checked`, nome acessível "N anos" ("1 ano" no singular), navegação por setas. Substitui os `select` de prazo do Empréstimo e do Financiamento. O teste `Banco.test.tsx` que hoje faz `selectOptions(... 'Prazo do empréstimo (anos)', '2')` passa a clicar no radio "2 anos" dentro do grupo com esse nome.
- **`Simulacao`**: caixa com borda tracejada, linhas rótulo/valor (parcela por ano, total pago, custo dos juros) e, quando houver limite, a barra "usando X% do limite" com o valor disponível. Sem valor digitado, mostra "—" nas linhas.
- **`AvisoConta`**: o `.alerta` com "Conta no vermelho: −R$ X" quando o saldo da conta for negativo. Aparece no topo das abas Empréstimo, Cartão e Dívidas.
- **Atalhos de valor** (só no Empréstimo): +500 e +1.000 somam ao valor do campo; "Cobrir a conta" preenche o valor necessário para zerar o saldo negativo (só aparece com saldo negativo); "Máximo" preenche o disponível do prazo escolhido. Todos só preenchem o campo.

Abas do Banco e o que muda em cada uma:

- **Empréstimo**: todas as peças acima.
- **Financiamento**: `CampoDinheiro` para a entrada, `SeletorPrazo` para 5–30 anos, `Simulacao` para a primeira parcela SAC e o teto de renda. A escolha do padrão de casa continua como hoje, só no estilo novo.
- **Conta, Cartão, Dívidas, Comparar juros**: estilo novo; números importantes em blocos (`Numeros`) em vez de parágrafos soltos onde hoje há texto corrido com valores; `AvisoConta` em Cartão e Dívidas.

### Largura no desktop

O cartão de formulário (Empréstimo, Financiamento) não estica até 1100px: em tela larga, formulário e simulação ficam em duas colunas (formulário à esquerda, `Simulacao` + botão à direita); no celular, empilhados.

### Respostas à revisão do construtor

- **Fontes offline** *(decisão minha)*: editar `src/pwaConfig.ts` para incluir `woff2` no `globPatterns` do precache. Importar só o subset latin de cada peso (ex.: `@fontsource/nunito/latin-500.css`), que cobre os acentos do português, para não inflar o precache.
- **Tokens antigos e o teste de contraste** *(decisão minha)*: o teste lê tokens como hex simples de 6 dígitos, então todo token testado continua sendo uma cor única. O gradiente do cartão usa tokens à parte (`--card-topo`, `--card-base`), e `--card` continua sendo uma cor única, igual à base, usada no teste. Mapeamento: `--verde-sobre-claro`/`--verde-sobre-escuro` → `--verde`; o mesmo vale para o vermelho. `--tab-texto`, `--tab-ativa`, `--aviso-fundo` e `--aviso-texto` ficam e só mudam de valor se o contraste pedir. `--cartao-resolvido` fica, com um valor que funcione sobre `--superficie`. Todo `#1E2430` fixo vira `var(--texto-sobre-amarelo)` (quando está sobre amarelo) ou `var(--texto)`.
- **Abrangência da varredura** *(decisão minha)*: a lista de superfícies em "Peças compartilhadas" traz exemplos, não é exaustiva. Faz parte do escopo varrer o `styles.css` e o `tutorial.css` inteiros, mais os `style=` inline nos `.tsx`, atrás de `#fff`, `#0001`, `#0002`, `#0003`, `#0000001a`, `#000000xx` e de qualquer cor pensada para fundo claro. Exemplos: `.tempo-barra`, `.grade-botoes .btn[aria-pressed='true']`, `.fato-ok`, `.escolha-pagamento`, `.lista-seguros`. Nenhum texto escuro pode ficar sobre fundo escuro.
- **Asserções de regra em `styles.test.ts`** *(decisão minha)*: podem ser reescritas para o visual novo, mantendo a intenção de cada uma. A opção não escolhida continua com aparência própria, o alvo de toque continua com ≥ 44px e a aba inativa continua sem opacidade. A asserção "inputs de cartão usam esquema claro" passa a exigir `color-scheme: dark`.
- **"Máximo" e barra de limite** *(resposta do código)*: o motor já expõe `maxLoan(state, anos)` em `src/engine/loans.ts`, e o Empréstimo já usa essa função para mostrar o "Disponível". A barra e o atalho usam esse mesmo número, sem conta nova na interface. A porcentagem da barra é `valor digitado / maxLoan`, limitada a 100%.
- **Prazos do Financiamento** *(resposta do código)*: são 5, 10, 15, 20, 25 e 30 (`PRAZOS` em `Financiamento.tsx`, filtrados por `FINANCIAMENTO.anosMax`). São no máximo 6 botões. Em 360px o `SeletorPrazo` pode quebrar em duas linhas (grade de 3 colunas) para manter 44px por botão.
- **Ícones** *(decisão minha)*: Conta 🏦, Cartão 💳, Empréstimo 🪙, Financiamento 🏠, Dívidas 📉, Comparar juros ⚖️. O construtor pode trocar.

### Desvios na execução

- `--azul` ficou `#2F63E0` (não `#5B8CFF`): branco sobre `#5B8CFF` dá 3,2:1 e reprovaria o contraste AA; `#2F63E0` dá 5,3:1.
- Ícone da seção: quadrado com fundo `--superficie` e moldura dourada (não quadrado dourado cheio), porque o emoji 🪙 sumia sobre o dourado.

## Verificação

- `npm test` e `npm run build` passando; teste de contraste atualizado.
- Capturas de tela em 360px e 1280px de todas as abas do Banco e de uma tela de cada área (Resumo, Vida, Investir, Eventos), conferindo: nada desalinhado, nada estourando, contraste ok, fontes carregadas.
- Jogo abre offline depois do primeiro carregamento (fontes vindas do cache do PWA).

## Deixado para o construtor

- Tons exatos dentro da paleta, desde que o teste de contraste passe.
- Organização interna do CSS (se divide `styles.css` ou mantém um arquivo).
- Quais textos corridos das abas Conta, Cartão, Dívidas e Comparar viram blocos de número.
- Detalhes de navegação por teclado do `SeletorPrazo` além de setas + Tab.
