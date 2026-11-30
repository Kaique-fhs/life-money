# Visual de jogo (direção B) — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a base visual do Life Money para o "painel de jogo escuro" (direção B) e refazer o Banco com peças novas (campo de dinheiro, seletor de prazo, simulação, aviso de conta).

**Architecture:** Tudo em CSS puro (`src/ui/styles.css`) com tokens em `:root`, protegido por `src/ui/styles.test.ts` (contraste AA lido do CSS). As peças novas são componentes React pequenos em `src/ui/components/`, usados primeiro pelas abas do Banco. Nenhuma regra do motor muda.

**Tech Stack:** React 19, Vite 8, vite-plugin-pwa, Vitest + Testing Library, `@fontsource/baloo-2` e `@fontsource/nunito`.

**Spec:** `docs/superpowers/specs/2026-11-30-visual-de-jogo-design.md` (inclui as "Respostas à revisão do construtor"). Mockup de referência: `.superpowers/brainstorm/14259-1796056325/content/estilo-banco.html`, coluna B.

## Global Constraints

- Texto com contraste ≥ 4,5:1 sobre o fundo em que aparece. Tokens testados são hex simples `#RRGGBB` (o teste lê com regex).
- Alvo de toque ≥ 44px em todo botão, aba, radio e campo.
- Em 360px de largura, nada estoura horizontalmente e nada fica desalinhado.
- Fontes empacotadas pelo `@fontsource` (subset latin) e precacheadas pelo PWA. Nunca Google Fonts em tempo de execução.
- `prefers-reduced-motion` continua zerando transições (regra global já existente, não remover).
- Nenhuma mudança em `src/engine/` nem em `src/config/`.
- Nomes acessíveis existentes continuam: "Valor (R$)", "Entrada (R$)", "Pedir empréstimo", "Financiar", "Pagar cartão", "Quitar <dívida>", abas por nome.
- Textos de interface em português do Brasil.
- Commit por caminho explícito (`git add <arquivos>`), mensagem em português no padrão `tipo(escopo): ...`, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Tokens verificados (contraste já calculado):**

| Token | Valor | Contraste |
|---|---|---|
| `--painel` | `#0F1626` | — |
| `--card` (= base do gradiente) | `#18223F` | — |
| `--card-topo` | `#1F2B4F` | — |
| `--card-borda` | `#31427A` | — |
| `--card-sombra` | `#0A0F22` | — |
| `--superficie` | `#0E1530` | — |
| `--superficie-borda` | `#3B4F8F` | — |
| `--texto` | `#EEF2FF` | 14,0 no card / 16,1 na superfície |
| `--texto-suave` | `#9FB0D8` | 7,2 / 8,3 |
| `--verde` | `#3DD68C` | 8,4 / 9,6 |
| `--vermelho` | `#FF7A7A` | 6,2 / 7,1 |
| `--cartao-resolvido` | `#8391B5` | 5,0 / 5,7 |
| `--amarelo` | `#FFC83D` | 10,1 no card |
| `--amarelo-sombra` | `#B8860B` | — |
| `--texto-sobre-amarelo` | `#2A1D00` | 10,7 sobre amarelo |
| `--azul` / `--azul-sombra` | `#3D6FE0` / `#2448A8` | branco sobre azul 4,6 |

## Review Focus

1. **Campo de dinheiro vazio ou com texto inválido:** a simulação mostra "—" e "Máximo"/"+500" continuam funcionando a partir de zero. O teste fica na Task 4.
2. **Conta positiva:** o aviso de conta no vermelho e o atalho "Cobrir a conta" não aparecem. O teste fica nas Tasks 3 e 4.
3. **Disponível zero** (`maxLoan` = 0, renda já comprometida): a barra de limite não divide por zero e não passa de 100%. O teste fica na Task 3.
4. **Teclado no seletor de prazo:** as setas mudam a opção escolhida e o foco acompanha, e o Tab entra e sai do grupo uma vez só. O teste fica na Task 3.
5. **Telas fora do Banco com superfície branca esquecida**, gerando texto claro sobre fundo branco ou escuro sobre escuro. Isso é coberto pela varredura de CSS da Task 2 (o teste proíbe `background: #fff` e `#ffffff` em `styles.css`) e pelas capturas da Task 6.

---

### Task 1: Fontes empacotadas e precache offline

**Files:**
- Modify: `package.json` (dependências `@fontsource/baloo-2`, `@fontsource/nunito`)
- Modify: `src/main.tsx` (imports das fontes)
- Modify: `src/pwaConfig.ts` (`globPatterns`)
- Create: `src/pwaConfig.test.ts`

**Interfaces:**
- Produces: as famílias `'Baloo 2'` e `'Nunito'` disponíveis para o CSS (usadas na Task 2).

- [ ] **Step 1: Escrever o teste que falha** em `src/pwaConfig.test.ts`

```ts
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { pwaOptions } from './pwaConfig';

it('precache inclui as fontes woff2', () => {
  expect(pwaOptions.workbox?.globPatterns?.[0]).toMatch(/woff2/);
});
it('main importa só o subset latin das duas fontes', () => {
  const main = readFileSync('src/main.tsx', 'utf-8');
  expect(main).toMatch(/@fontsource\/nunito\/latin-500\.css/);
  expect(main).toMatch(/@fontsource\/nunito\/latin-700\.css/);
  expect(main).toMatch(/@fontsource\/nunito\/latin-800\.css/);
  expect(main).toMatch(/@fontsource\/baloo-2\/latin-700\.css/);
  expect(main).toMatch(/@fontsource\/baloo-2\/latin-800\.css/);
  expect(main).not.toMatch(/fonts\.googleapis/);
});
```

- [ ] **Step 2: Rodar e ver falhar**: `npx vitest run src/pwaConfig.test.ts`. Esperado: FAIL nos dois testes.
- [ ] **Step 3: Implementar**: `npm install @fontsource/baloo-2 @fontsource/nunito`. Adicionar os 5 imports CSS no topo de `src/main.tsx`. Em `pwaConfig.ts`, trocar o padrão para `'**/*.{js,css,html,svg,png,webmanifest,woff2}'`. Confira o caminho exato dos arquivos `latin-NNN.css` no pacote instalado. Se o nome for outro (por exemplo `latin-ext`), use o subset `latin` e ajuste o teste para o caminho real.
- [ ] **Step 4: Rodar e ver passar**: `npx vitest run src/pwaConfig.test.ts`, e depois `npm run build`. Esperado: PASS, e o build lista arquivos `.woff2` em `dist/assets/` e no precache gerado (`dist/sw.js` contém `.woff2`).
- [ ] **Step 5: Commit** com `package.json`, `package-lock.json`, `src/main.tsx`, `src/pwaConfig.ts` e `src/pwaConfig.test.ts`: `feat(ui): empacota Baloo 2 e Nunito e precacheia as fontes`.

---

### Task 2: Tokens novos e base visual B no jogo todo

**Files:**
- Modify: `src/ui/styles.css` (inteiro), `src/ui/tutorial.css` se tiver cor pensada para fundo claro
- Modify: o único `style={{` em `src/ui/**/*.tsx` (`grep -rn "style={{" src/ui`), se tiver cor
- Modify: `src/ui/styles.test.ts`

**Interfaces:**
- Consumes: famílias de fonte da Task 1.
- Produces: tokens da tabela de Global Constraints, mais as classes que as Tasks 3 a 5 usam e que esta task cria vazias de conteúdo e prontas de estilo: `.campo`, `.campo-moldura`, `.campo-prefixo`, `.seletor`, `.seletor [role='radio']`, `.simulacao`, `.simulacao-linha`, `.simulacao-barra`, `.atalhos`, `.secao-topo`, `.secao-icone`, `.form-colunas`. O visual de cada uma segue o mockup B.

- [ ] **Step 1: Reescrever os testes de `styles.test.ts`** (devem falhar contra o CSS atual):
  - `PARES` passa a ser: `--texto`, `--texto-suave`, `--verde`, `--vermelho` e `--cartao-resolvido`, cada um sobre `--card` e sobre `--superficie`; `--amarelo`, `--tab-texto`, `--tab-ativa`, `--verde` e `--vermelho` sobre `--painel`; `--texto-sobre-amarelo` sobre `--amarelo`; `--aviso-texto` sobre `--aviso-fundo`. Acrescente um caso fixo: branco `#FFFFFF` sobre `token('--azul')` ≥ 4,5.
  - "inputs de cartão usam esquema claro" vira "usam esquema escuro": `/\.card (input|select)[^{]*\{[^}]*color-scheme:\s*dark/`.
  - Teste novo "campos têm 48px e borda de superfície": `/\.card input[^{]*\{[^}]*min-height:\s*48px/` e `/var\(--superficie-borda\)/`.
  - Teste novo "botão principal afunda ao apertar": `/\.btn:active\s*\{[^}]*translateY\(/` e `/\.btn\s*\{[^}]*box-shadow:[^;]*var\(--amarelo-sombra\)/`.
  - Teste novo "texto sobre amarelo": toda regra com `background: var(--amarelo)` usa `color: var(--texto-sobre-amarelo)` (ex.: `/\.abas \[role='tab'\]\[aria-selected='true'\]\s*\{[^}]*var\(--texto-sobre-amarelo\)/`, idem `.btn`, `.selo`, `.faixa`).
  - Teste novo "radio do seletor com 44px": `/\.seletor \[role='radio'\]\s*\{[^}]*min-height:\s*44px/`.
  - O teste de campos acima deve casar a borda NA MESMA regra: `/\.card input[^{]*\{[^}]*border:[^;}]*var\(--superficie-borda\)/`.
  - Teste novo "sem superfície branca": `expect(css).not.toMatch(/background:\s*#fff(fff)?\b/i)`.
  - Teste novo "sem cor de texto fixa escura": `expect(css).not.toMatch(/#1E2430/i)`.
  - Teste novo "fontes": `/body\s*\{[^}]*font-family:\s*'Nunito'/` e `/\.btn\s*\{[^}]*'Baloo 2'/`.
  - Os testes de `.escolha-pagamento`, `.lista-seguros`, `.cartao.resolvido`, foco, body, reduced-motion, fundo urbano, tabbar e quebra de valor continuam, com a mesma intenção.
- [ ] **Step 2: Rodar e ver falhar**: `npx vitest run src/ui/styles.test.ts`. Esperado: FAIL nos pares e nos testes novos.
- [ ] **Step 3: Implementar em `styles.css`**, seguindo a seção "Peças compartilhadas" do spec:
  - tokens da tabela;
  - `.card` com `linear-gradient(180deg, var(--card-topo), var(--card))`, borda de 2px e sombra `0 6px 0 var(--card-sombra)`;
  - `.btn` e `.btn-sec` apertáveis, com `:active { transform: translateY(2px) }` e sombra menor;
  - todo `input` (exceto checkbox e radio) e todo `select` dentro de `.card` com 48px, `--superficie`, borda de 2px `--superficie-borda`, raio 12px e `color-scheme: dark`;
  - `.card label` que contém campo em coluna, com o rótulo em maiúsculas pequenas, `--texto-suave` e peso 800. Labels de checkbox (`.card label:has(input[type='checkbox'])`) continuam em linha com 44px;
  - abas inativas sem fundo branco, aba ativa dourada com sombra;
  - `.painel-item` escuro no estilo do cartão;
  - `.alerta` em vermelho translúcido sobre escuro;
  - a varredura de `#fff`, `#0001`, `#0002`, `#0003`, `#0000001a` e `#000000xx`, que viram `--superficie`, `--superficie-borda` ou `#ffffff1a`;
  - `.money.pos/.neg` e `.pos/.neg` sobre `--verde`/`--vermelho` em todo lugar;
  - `body` em Nunito e `h1`–`h3`, `.btn`, abas e `.painel .money` em Baloo 2;
  - as classes novas listadas em Produces;
  - `.form-colunas`: uma coluna; a partir de `@container (min-width: 640px)`, duas colunas `minmax(0,1fr) minmax(0,1fr)` com gap de 16px.
  Toda regra com fundo `--amarelo` (abas ativas, `.btn`, `.selo`, `.faixa`, `.secao-icone`) usa `--texto-sobre-amarelo` como cor de texto. `.idade` vira fundo `--superficie` com texto `--amarelo`. Apague os tokens `-sobre-claro`/`-sobre-escuro` e troque cada uso.
- [ ] **Step 4: Rodar tudo**: `npx vitest run`. Esperado: os 523 testes anteriores mais os novos, todos PASS. Se algum teste de tela quebrar por causa de classe CSS, o problema está no CSS e não no teste.
- [ ] **Step 5: Commit** com `src/ui/styles.css`, `src/ui/styles.test.ts` e os arquivos tocados na varredura: `feat(ui): base visual de jogo escura (direção B)`.

---

### Task 3: Componentes visuais — Botao, Campo, Alerta, CampoDinheiro, SeletorPrazo, Simulacao, AvisoConta e ícone na Secao

> Pedido do Kaique durante a execução: "usa componentes para reaproveitar e padronizar a parte visual". Toda peça visual nova nasce como componente em `src/ui/components/`; as telas usam os componentes, nunca a classe CSS crua.

**Files:**
- Create: `src/ui/components/Botao.tsx`, `Campo.tsx`, `Alerta.tsx`, `CampoDinheiro.tsx`, `SeletorPrazo.tsx`, `Simulacao.tsx`, `AvisoConta.tsx`
- Create: `src/ui/components/Pecas.test.tsx`
- Modify: `src/ui/screens/vida/Secao.tsx` (prop opcional `icone`)

**Interfaces:**
- Consumes: classes CSS da Task 2; `formatBRL` de `src/engine/money`; `useGame` (só o `AvisoConta`).
- Produces:
  - `Botao({ variante = 'principal', ...props }: { variante?: 'principal' | 'secundario' } & ButtonHTMLAttributes<HTMLButtonElement>)` renderiza `<button type="button">` com `className` `btn` (principal) ou `btn btn-sec` (secundário), concatenando `props.className` se vier. Repassa o resto das props.
  - `Campo({ rotulo, children }: { rotulo: string; children: (id: string) => ReactNode })` renderiza `<div className="campo"><label htmlFor={id}>{rotulo}</label>{children(id)}</div>` com `id` de `useId()`. É a base de todo campo com rótulo acima (select, input).
  - `Alerta({ children }: { children: ReactNode })` renderiza `<p className="alerta" role="status">{children}</p>`.
  - `CampoDinheiro({ rotulo, valor, onChange }: { rotulo: string; valor: string; onChange: (v: string) => void })` é montado sobre `Campo`: `<Campo rotulo={rotulo}>{(id) => <span className="campo-moldura"><span className="campo-prefixo" aria-hidden="true">R$</span><input id={id} type="number" min={0} step="any" inputMode="decimal" .../></span>}</Campo>`. O prefixo fica FORA do `<label>`, para o nome acessível ser exatamente `rotulo` (Testing Library soma texto de filhos mesmo com aria-hidden).
  - `SeletorPrazo({ rotulo, opcoes, valor, onChange }: { rotulo: string; opcoes: number[]; valor: number; onChange: (anos: number) => void })` renderiza um `role="radiogroup"` com `aria-label={rotulo}` e um `role="radio"` por opção, com nome `"1 ano"` ou `"N anos"`, `aria-checked` e roving tabindex (só o escolhido tem `tabIndex=0`). As setas ←/↑ e →/↓ trocam a opção, dando a volta nas pontas, e movem o foco.
  - `Simulacao({ linhas, limite }: { linhas: { rotulo: string; valor: number | null; destaque?: boolean }[]; limite?: { usado: number; disponivel: number } })`: valores em centavos; `null` mostra "—". Com `limite`, mostra a barra (`role="progressbar"`, `aria-valuenow` = `Math.round(100 * usado / disponivel)` limitado a 0–100, e 0 quando `disponivel <= 0` ou `usado` não for número finito ≥ 0) e o texto `Usando N% do limite · R$ X disponível`.
  - `AvisoConta()`: com `state.cash < 0`, renderiza `<Alerta>Conta no vermelho: {formatBRL(state.cash)}</Alerta>`. Caso contrário, `null`.
  - `Secao` ganha `icone?: string`. Com ícone, o título vai dentro de `<div className="secao-topo"><span className="secao-icone" aria-hidden="true">{icone}</span><h2>…</h2></div>`. Sem ícone, o markup fica igual ao de hoje. Para isso o `Card` precisa aceitar ser renderizado sem `title` e com o cabeçalho passado como filho; a `Secao` monta esse cabeçalho.

- [ ] **Step 1: Escrever os testes que falham** em `Pecas.test.tsx`:
  - `Botao`: sem `variante` tem classe `btn` e não `btn-sec`; com `variante="secundario"` tem `btn-sec`; `type` é `button`; `onClick` é chamado.
  - `Campo` com um `<select id={id}>`: `getByLabelText('Tipo de casa')` é o `combobox`.
  - `Alerta`: `getByRole('status')` com o texto.
  - `CampoDinheiro`: `getByLabelText('Valor (R$)')` é um `spinbutton`; digitar "12" chama `onChange('12')`; o texto "R$" está visível.
  - `SeletorPrazo` com `opcoes=[1,2,3]` e `valor=1`: `getByRole('radiogroup', { name: 'Prazo do empréstimo (anos)' })`; `getByRole('radio', { name: '1 ano' })` tem `aria-checked="true"`; clicar em "3 anos" chama `onChange(3)`; com o foco em "1 ano", `{ArrowRight}` chama `onChange(2)` e `{ArrowLeft}` chama `onChange(3)` (volta na ponta).
  - `Simulacao` com uma linha `valor: null`: mostra "—". Com `limite: { usado: 150000, disponivel: 388014 }`, `getByRole('progressbar')` tem `aria-valuenow="39"`. Com `limite: { usado: 100, disponivel: 0 }`, tem `aria-valuenow="0"`. Com `limite: { usado: 999999, disponivel: 100 }`, tem `aria-valuenow="100"`.
  - `AvisoConta` com `renderWithGame` e `cash = -31416`: o texto contém "Conta no vermelho" e "-R$ 314,16" (use o formato real de `formatBRL`). Com `cash = 100`: `queryByText(/Conta no vermelho/)` é `null`.
  - `Secao` com `icone="🪙"`: `getByRole('heading', { name: 'Empréstimo pessoal' })` existe e o ícone tem `aria-hidden`.
- [ ] **Step 2: Rodar e ver falhar**: `npx vitest run src/ui/components/Pecas.test.tsx`. Esperado: FAIL (módulos inexistentes).
- [ ] **Step 3: Implementar os 7 componentes e a prop `icone`** com as assinaturas acima.
- [ ] **Step 4: Rodar tudo**: `npx vitest run`. Esperado: PASS.
- [ ] **Step 5: Commit**: `feat(ui): campo de dinheiro, seletor de prazo, simulação e aviso de conta`.

---

### Task 4: Empréstimo refeito

**Files:**
- Modify: `src/ui/screens/banco/Emprestimo.tsx`
- Modify: `src/ui/screens/Banco.test.tsx`

**Interfaces:**
- Consumes: tudo da Task 3; `maxLoan(s, years)`, `loanRate(s)` de `src/engine/loans`; `annuityPayment(principal, rate, years)` de `src/engine/money`.

Layout (dentro da `Secao` com `icone="🪙"`):
- `AvisoConta` no topo;
- `.form-colunas` com o formulário à esquerda e a simulação e o botão à direita;
- na esquerda: `CampoDinheiro rotulo="Valor (R$)"`, linha `.atalhos` e `SeletorPrazo rotulo="Prazo do empréstimo (anos)"`;
- na direita: `Simulacao` com as linhas "Parcela por ano" (`annuityPayment`), "Você paga no total" (parcela × anos) e "Custo dos juros" (total − valor), mais `limite = { usado: valor, disponivel: maxLoan(state, anos) }`, e o botão "Pedir empréstimo".

Botões sempre via `Botao` (o principal "Pedir empréstimo" e os atalhos com `variante="secundario"`). Atalhos ( só preenchem o campo e não despacham nada):
- "+500" e "+1.000": somam ao valor atual (vazio ou inválido conta como 0);
- "Cobrir a conta": só aparece com `state.cash < 0` e preenche `(-state.cash) / 100`;
- "Máximo": preenche `maxLoan(state, anos) / 100`.

- [ ] **Step 1: Atualizar e escrever os testes** em `Banco.test.tsx`:
  - "pede empréstimo e a dívida aparece": trocar o `selectOptions` por `userEvent.click(within(getByRole('radiogroup', { name: 'Prazo do empréstimo (anos)' })).getByRole('radio', { name: '2 anos' }))`.
  - Novo "atalhos preenchem o valor": em `comRenda(brl(1000))`, clicar "+500" duas vezes deixa `getByLabelText('Valor (R$)')` com valor `1000`; clicar "Máximo" preenche o valor igual a `maxLoan(state, 1) / 100` (calcule no teste com o mesmo estado).
  - Novo "cobrir a conta só com saldo negativo": com o estado de `comRenda(brl(1000))` e `cash` positivo, `queryByRole('button', { name: 'Cobrir a conta' })` é `null`. Com `cash = brl(-314.16)`, o botão existe e preenche `314.16`.
  - Novo "simulação vazia mostra traço": sem valor digitado, a linha "Parcela por ano" mostra "—".
  - "recusa empréstimo acima do disponível" continua igual e passando.
- [ ] **Step 2: Rodar e ver falhar**: `npx vitest run src/ui/screens/Banco.test.tsx`. Esperado: FAIL nos testes novos e no do radiogroup.
- [ ] **Step 3: Reescrever `Emprestimo.tsx`** com o layout acima.
- [ ] **Step 4: Rodar tudo**: `npx vitest run`. Esperado: PASS.
- [ ] **Step 5: Commit**: `feat(ui): Empréstimo com simulação, atalhos e seletor de prazo`.

---

### Task 5: Financiamento e demais abas do Banco

**Files:**
- Modify: `src/ui/screens/banco/Financiamento.tsx`, `Conta.tsx`, `Cartao.tsx`, `Dividas.tsx`, `Comparacao.tsx`
- Modify: `src/ui/screens/Banco.test.tsx`

**Interfaces:**
- Consumes: Task 3.

Mudanças:
- **Financiamento** (`icone="🏠"`): o "Tipo de casa" continua `select`, agora dentro de `Campo`; "Financiar" via `Botao`. "Entrada (R$)" vira `CampoDinheiro`. O prazo vira `SeletorPrazo rotulo="Prazo do financiamento (anos)"` com os `PRAZOS` atuais. O parágrafo da parcela vira `Simulacao` com as linhas "Valor da casa", "Valor financiado" e "Primeira parcela" (`destaque`), mais a linha "Teto da parcela (X% da renda)". Usa `.form-colunas` e o botão "Financiar" na coluna direita.
- **Conta** (`🏦`): sem mudança de conteúdo além do ícone.
- **Cartão** (`💳`): `AvisoConta` no topo; "Pagar cartão" via `Botao`.
- **Dívidas** (`📉`): `AvisoConta` no topo; "Quitar …" via `Botao`.
- Fora do Banco, as telas NÃO são migradas para os componentes nesta rodada (não-meta do spec); ficam com o visual novo pelas classes. Registrar no relatório onde a migração futura caberia.
- **Comparar juros** (`⚖️`): só o ícone; a lista continua lista (já não é texto corrido).
- O teste "mostra limite e juros anuais do cheque especial" (`Banco.test.tsx:13`) usa `heading.closest('section, div, article')`; com o ícone o heading fica dentro de `.secao-topo` (div). Troque para `closest('section')`.

- [ ] **Step 1: Escrever e ajustar os testes**:
  - novo "financiamento usa seletor de prazo": a aba Financiamento tem um `radiogroup` "Prazo do financiamento (anos)" com radios "5 anos" a "30 anos" (os que `PRAZOS` gerar) e mostra "Primeira parcela";
  - novo "aviso de conta aparece em Cartão e Dívidas com saldo negativo";
  - teste do cheque especial com `closest('section')`.
- [ ] **Step 2: Rodar e ver falhar**: `npx vitest run src/ui/screens/Banco.test.tsx`. Esperado: FAIL nos novos.
- [ ] **Step 3: Implementar** as mudanças acima.
- [ ] **Step 4: Rodar tudo**: `npx vitest run` e `npm run build`. Esperado: PASS, e o build sem erros de tipo.
- [ ] **Step 5: Commit**: `feat(ui): Financiamento e abas do Banco no visual novo`.

---

### Task 6: Verificação visual e correções finais

**Files:**
- Modify: só o que as capturas mostrarem quebrado (esperado: `styles.css`)

- [ ] **Step 1: Subir o app**: `npm run dev`, depois começar um jogo novo.
- [ ] **Step 2: Capturar em 360×800 e 1280×800**, com a skill `gstack` ou o navegador: as 6 abas do Banco (Empréstimo com valor digitado e com conta negativa), mais Resumo, Vida (uma seção com checkbox e uma com select), Investir, Eventos e Fim de jogo, se alcançável.
- [ ] **Step 3: Conferir em cada captura**: nada estoura em 360px; campos e rótulos alinhados; nenhum texto escuro sobre escuro nem branco sobre branco; fontes Baloo 2 e Nunito carregadas; botão principal afunda ao clicar.
- [ ] **Step 4: Corrigir o que aparecer** e rodar `npx vitest run` e `npm run build`. Esperado: PASS.
- [ ] **Step 5: Commit** das correções, se houver diff: `fix(ui): ajustes da verificação visual`. Salve as capturas finais fora do repositório e cite o caminho no relatório.
