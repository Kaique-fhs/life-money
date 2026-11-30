# Revisão final: Plano 6 (acabamento), branch feat/plano-6-acabamento (82ba849..986a96d)

Verificações rodadas: `npx vitest run` deu 39 arquivos e 456 testes verdes. `npm run build` passou (tsc + vite + PWA, precache de 14 entradas). Em `dist/` conferi `sw.js` (precache de `fundo-cidade.svg`, dos ícones, do `manifest.webmanifest`, de `index.html` e dos assets, mais o `NavigationRoute` para `index.html`), o `manifest.webmanifest` (nome, cores, `lang`, ícones) e o `index.html` (link do manifest e `registerSW.js`). A árvore continua limpa.

### Aderência à spec

- **6.3 (menu):** Novo jogo, Rankings, Imprevistos possíveis, Como jogar e Configurações estão no menu (`Menu.tsx`). As 5 abas continuam `button` com `aria-current`, com ícone e texto.
- **6.15 (tutorial):** 19 cartões na ordem da spec. Aparece só em jogo novo (`jogoNovo` no `GameContext`, nunca ao carregar save) e reabre pelo menu e pelas Configurações. Os testes de App cobrem o Review Focus 1.
- **6.16 (visual):** fundo urbano próprio em SVG, foco visível amarelo, `prefers-reduced-motion`, números com `clamp()` e `overflow-wrap`. Os pares de contraste novos estão em `styles.test.ts`.
- **3 (PWA):** instalável e com precache completo no build. O teste offline real no navegador não foi feito.
- **2 (antiobjetivos):** arte e ícones próprios. Os textos leem a config.
- **6.7, desvio:** os valores marcados **[decidido]** na spec ("Perdas anuais por necessidade não atendida [decidido]", tabela em `spec:199-201`) foram mudados pela Task 4 sem ruling, sem ADR e sem emenda: carro −5 para −2, aluguel −5 para −1, morar com os pais −10 para −5. Os rulings T4a e T4b só tratam do juro real e do custo de vida. O parágrafo da spec que justifica o −5 do aluguel ("alugar e investir a diferença como estratégia possível contra comprar a casa") perde o sentido com −1. Ver Important #1.
- **6.7, valores [proposta] também mudados:** envelhecimento −2/−4/−6 para −1/−3/−5 e gasto médico de 3.000–15.000 para 1.000–5.000. A spec continua com os números antigos. Ver Minor.
- **Review Focus:**
  1. Coberto (`App.test.tsx:67`, `:82`, `:90`).
  2. Coberto pelo teste sem build e pela inspeção do `dist`. O ⚠️ de offline real continua aberto.
  3. Coberto só pelo regex de CSS (`styles.test.ts`). O ⚠️ de 360px no navegador continua aberto.
  4. Coberto (`balance.test.ts:52-61`: 100 sementes, metas passam).
  5. Coberto, mas fraco. O teste `save.test.ts:100` gera o "save v5" com o código atual em vez de usar um JSON fixo. Equivale porque o `GameState` não mudou de forma neste plano.

### Integração entre tasks

- **Tutorial (T1) × balanceamento (T4):** o tutorial lê `SEM_CARRO`, `ALUGUEL`, `SEM_MORADIA`, `FELICIDADE_MINIMA_ANO`, `META_INDEPENDENCIA` e outras constantes da config. Os números novos aparecem sem quebrar nada. A coerência do texto tem falhas pequenas:
  - "custa -2 pontos" fica com duplo negativo.
  - "ficar sem moradia" é na verdade "morar com os pais depois dos 24".
  - "de graça" contradiz os 10% da renda.
  - "despesas anuais" contradiz o ADR-001.
  - Ver Minors.
- **Modal novo (T3) × telas (T1/T5):** a troca de sobreposição (Menu → Rankings/Tutorial/Config) funciona. O cleanup do Menu devolve o foco ao ☰ antes de o próximo Modal capturar `quemAbriu`. Não há dois Modais abertos ao mesmo tempo em nenhum fluxo (Painel, Secao, Vida/Carreiras, Extrato, Imprevistos, Rankings, Tutorial, Config), então o `keydown` global não fecha dois de uma vez. O refoco por rerender está corrigido, o que ajuda os campos dentro da Carreira e do Extrato. No tutorial, ao chegar ao último cartão, o botão "Próximo" focado fica `disabled` e o foco cai no `body`. O trap recupera no próximo Tab (Minor).
- **PWA (T2) × fundo (T3):** `fundo-cidade.svg` está no precache, o glob cobre svg/png/webmanifest e o CSS usa `url('/fundo-cidade.svg')` com base `/`. Coerente.
- **Rankings (T5) × Configurações (T1):** `useMemo([])` funciona com "Apagar rankings", porque o Rankings é remontado a cada abertura.
- **SAVE_VERSION (T5):** usada em `types.ts`, `state.ts`, `Configuracoes.tsx` e nos testes. A migração de v1 a v4 para v5 não mudou.
- **Bot × UI (ponta a ponta):** o bot só passa as metas estudando em **meio período** (`bot.ts:107`). A UI começa em tempo integral (`CartaoCurso.tsx:15`, `useState(false)`). Pelo relatório da Task 4, com tempo integral a falência entre 18 e 25 anos fica em ~24%: renda 0 dá limite de cheque 0, e qualquer imprevisto quebra o jogador. Nenhum teste nem ruling cobre o caminho padrão de quem estuda. Ver Important #2.

### Triagem do ledger (item → bloqueia | pode ficar — motivo)

- Ruling P1 (TabBar com button + aria-current) → pode ficar. Os testes e a a11y estão ok.
- Ruling P2 (tutorial só em jogo novo) → pode ficar. Está implementado e testado.
- Ruling P3 (Modal) → pode ficar. Está implementado e testado.
- Ruling P4 (PWA com globPatterns e teste sem build) → pode ficar. O `dist` confirma.
- Ruling P5 (.worktrees ignorados) → pode ficar.
- Ruling P6 (bot passo a passo, linha de base) → pode ficar. A linha de base foi registrada no relatório da Task 4.
- **⚠️ T3: verificação a 360px no navegador** → **bloqueia**. É o Review Focus 3 e não há registro de que foi feita. As tabelas (Rankings, Imprevistos possíveis, Extrato) a 360px são o ponto mais provável de estouro.
- **⚠️ T2: offline real no navegador** → **bloqueia**. É o Review Focus 2. O build está correto, mas falta o passo manual que o plano pede. É rápido: `npm run preview`, ficar offline e recarregar.
- T3 minor, URL absoluta do fundo → pode ficar. A base é `/` e não há deploy em subcaminho.
- T3 minor, título de teste impreciso → pode ficar.
- T3 minor, comentário do Modal.test → pode ficar. Hoje o comentário bate com o teste.
- T2 minor, hrefs absolutos → pode ficar. Mesmo motivo da base `/`.
- T2 minor, maskable só em SVG → pode ficar. Os PNG `any` cobrem a instalação, só o recorte no Android fica pior.
- T2 minor, teste não confere `purpose` → pode ficar.
- T2 minor, `npm audit` com 4 moderadas → pode ficar. São transitivas e só do build.
- T1 minor, "quatro seguros" → resolvido em T5.
- T1 minor, `VERSAO_SAVE` local → resolvido em T5.
- T1 minor, foco e setas no carrossel → pode ficar quanto às setas. A perda de foco no botão desabilitado entra na onda (Minor 5), porque é barata.
- **Ruling T4a (JURO_REAL [0,03; 0,06])** → pode ficar. O juro real médio brasileiro de longo prazo fica perto de 4–6%, com anos bem abaixo e bem acima. Uma faixa de 3–6% é defensável, e reverter é um número.
- **Ruling T4b (custo de vida 1.200 e aluguel econômico 1.000)** → pode ficar. É plausível para interior ou periferia e não contraria valor [decidido].
- T4 minor, margem de falência (2% contra a meta de 5%) → pode ficar. As sementes são fixas, então o teste não oscila. Nas rodadas extras de robustez deu até 4%, o que só pede atenção em ajuste futuro.
- T4 minor, FI mediana aos 78 apoiada no INSS → pode ficar. A meta passa, e é limitação do bot, que nunca se aposenta.
- T4 minor, comentário do partTime no bot → pode ficar. O efeito do partTime aparece no Important #2.
- T4 minor, literais 0,1/0,5 em `events.test` → pode ficar. São só de teste.
- **Preocupação 1 da Task 4 (tempo integral leva à falência), não julgada no ledger** → **bloqueia**. Ver Important #2.
- Preocupação 2 da Task 4 (venda forçada depois dos juros do cheque) → pode ficar, desde que registrada em `plano-6-pendencias.md`, onde hoje não aparece. É regra, não bug.
- **Mudança de valores [decidido] da spec 6.7 sem ruling** → **bloqueia**. Ver Important #1.
- Task 5, RED por reversão → pode ficar. É o método de TDD.
- `plano-6-pendencias.md`, "Ficam para depois" → todos podem ficar. Os itens mudam regra ou balanceamento, ou o custo-benefício é baixo, e nenhum deixa o jogo injogável. Duas exceções de texto: "Divórcio frequente" (`:28`) e "oportunidades dominantes" (`:29`) aparecem como pendentes, mas a Task 4 já mexeu nos dois (`DIVORCIO.base` 0,01; `COLECIONADOR_MULT` e hackathon). Ver Minor 7.
- Emenda da spec 6.10 pelo controlador → pode ficar para o merge, mas convém fazer junto com a emenda da 6.7.

### Problemas

#### Critical

Nenhum.

#### Important

1. **Valores [decidido] da spec 6.7 mudados sem decisão registrada.** `src/config/wellbeing.ts:11-14`: `SEM_CARRO` −5 para −2, `ALUGUEL` −5 para −1, `SEM_MORADIA` −10 para −5. Na spec (`spec:196-201`) esses números são decisão do Kaique, e o −5 do aluguel sustenta o dilema "alugar e investir contra comprar a casa", que com −1 praticamente some. Pela regra do projeto, decisão de regra vira ADR, e um ADR aceito não se contraria sem emenda.
   - **Correção:** levar a decisão ao usuário (`kfh-decidir`). Mostrar a linha de base (esgotamento de 72% antes dos 41 com os valores decididos) e as alternativas:
     - (a) aceitar os valores novos com ADR-002 que emenda a 6.7;
     - (b) voltar aos valores decididos e recalibrar por alavancas [proposta], como `SEM_LAZER` e os bônus de extras/lazer, rodando `balance.test.ts`;
     - (c) meio-termo, por exemplo aluguel −3, carro −3, pais −7, com nova simulação.
   - Sem isso, o PR entrega uma regra de jogo que o dono não aprovou.
2. **O caminho padrão de estudo (tempo integral) leva à falência jovem, e as metas de balanceamento só valem para meio período.** `src/engine/bot.ts:107` (`partTime: true`) contra `src/ui/screens/vida/CartaoCurso.tsx:15` (padrão `false`). Pelo relatório da Task 4, em tempo integral a falência entre 18 e 25 anos dá ~24% contra a meta de < 5%, porque o limite do cheque é fração da renda e com renda 0 vira 0. Medicina, por exemplo, tem curso longo. O Review Focus 4 passa no papel, mas o jogador que segue o caminho mais natural perde cedo, e a preocupação não foi julgada no ledger.
   - **Correção:** ruling explícito do controlador, com uma destas saídas:
     - (a) aceitar como dificuldade intencional, com aviso claro no `CartaoCurso` e no cartão "Carreiras e estudo" do tutorial (renda zero, sem cheque especial, guarde uma reserva) e uma linha no ADR-002;
     - (b) mudar valor de config, por exemplo um piso de limite ou uma bolsa, se já houver campo;
     - (c) registrar como regra para uma onda futura.
   - Em qualquer caso, acrescentar ao `balance.test.ts` uma variante do bot em tempo integral, mesmo só com `console.table`, para o número ficar visível.

#### Minor (entram na onda de correção, porque são baratos)

1. `src/ui/screens/ComoJogar.tsx:26`: "custa ${SEM_CARRO} pontos" vira "custa -2 pontos" (duplo negativo). "ficar sem moradia" é na verdade "morar com os pais a partir dos ${IDADE_PAIS_PENALIDADE}". "depois dos ${IDADE_CARRO}" deveria ser "a partir dos", porque a regra é `>=` (`wellbeing.ts:34`). **Correção:** usar `Math.abs()`, como `Moradia.tsx:23`, e corrigir os rótulos.
2. `src/ui/screens/ComoJogar.tsx:102`: "Morar com os pais é de graça" contradiz `CUSTO_VIDA_PAIS_FRACAO_RENDA` (10% da renda, `lifestyle.ts:91`). **Correção:** "não custa aluguel (você contribui com ${formatPct(CUSTO_VIDA_PAIS_FRACAO_RENDA)} da renda) e não tira felicidade até os …".
3. `src/ui/screens/ComoJogar.tsx:21,110` e `src/ui/screens/investir/Independencia.tsx:18`: "despesas anuais" contradiz o ADR-001, pelo qual a meta é 25× a despesa **depois de aposentar**. **Correção:** "as despesas anuais que você terá aposentado".
4. `src/ui/screens/ComoJogar.tsx:20,25`: literais "18 anos" e "de 0 a". **Correção:** usar `FELICIDADE_MIN` e uma constante de idade inicial. Se ela não existir, exportar `IDADE_INICIAL` em vez do `age: 18` de `state.ts:41`.
5. `src/ui/screens/ComoJogar.tsx:130-131`: o botão focado fica `disabled` no primeiro e no último cartão e o foco cai no `body`. **Correção:** não desabilitar (o clique não faz nada nas pontas, com `aria-disabled`) ou mover o foco para o outro botão.
6. `docs/handoff.md:10` e a mensagem do commit 6401ce7 falam em "200 partidas", mas o teste roda 100. O handoff continua marcado como "Rascunho". **Correção:** controlador corrige para 100 e fecha a versão final, com o resultado das verificações manuais.
7. `docs/superpowers/rulings/plano-6-pendencias.md:28-29` e `docs/handoff.md:18` listam "divórcio frequente" e "oportunidades dominantes" como pendentes, mas a Task 4 já ajustou os dois. **Correção:** mover para "corrigidas (Task 4)". Acrescentar também a preocupação 2 da Task 4 (venda forçada depois dos juros do cheque).
8. A spec 6.7 continua com os números [proposta] antigos (envelhecimento −2/−4/−6, gasto médico de 3.000 a 15.000). A 6.11 também, se citar valores de imprevistos. **Correção:** emendar junto com o Important #1.

#### Minor (podem ficar)

- `src/storage/save.test.ts:100`: o "save v5 do Plano 5" é gerado pelo código atual. Um fixture JSON literal protegeria contra mudanças futuras de forma.
- `dist/sw.js`: ícones e manifest aparecem duas vezes no precache (glob mais `includeManifestIcons`). A revisão é igual, o Workbox deduplica e não há efeito.
- Ao fechar o primeiro tutorial, `quemAbriu` é o botão "Começar", que já foi desmontado, e o foco vai para o `body`.

### Avaliação

**Pronto para PR:** Não

**Razão:** o código integra bem: suíte verde, build com PWA correto, Modal e tutorial coerentes entre as frentes, saves v1 a v5 carregam. Mas o balanceamento troca valores que a spec marca como decididos sem decisão do usuário, e as metas só valem para o estudo em meio período, enquanto o padrão da UI leva à falência jovem. Faltam ainda as duas verificações manuais do plano (360px e offline).
