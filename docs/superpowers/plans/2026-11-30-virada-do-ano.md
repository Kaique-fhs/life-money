# Virada do ano (D2) — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Tasks 1 e 2 rodam em paralelo (arquivos disjuntos); a Task 3 integra.

**Goal:** O motor registra o ano (antes/depois, resultado por ativo, marcos) e a tela D2 substitui o modal "Extrato".

**Spec:** `docs/superpowers/specs/2026-11-30-virada-do-ano-design.md` · Mockup: `.superpowers/brainstorm/27528-1796065305/content/virada-ac.html` (coluna D2).

**Contrato já commitado (4ce3994)** em `src/engine/types.ts`: `Retrato`, `ResultadoAtivo`, `TomMarco`, `GrupoMarco`, `Marco`, e `YearReport` com `inicio?`, `fim?`, `investimentos?`, `marcos?`.

## Global Constraints

- Nenhuma regra, valor ou sorteio muda; nenhum consumo novo de rng (testes de balanceamento/semente seguem verdes).
- `SAVE_VERSION` não sobe; campos novos opcionais; relatório antigo abre em modo simples.
- UI com componentes de `src/ui/components/`; contraste ≥ 4,5:1; toque ≥ 44px; 360px sem estourar; pt-BR.
- Testes: `npx vitest run --exclude '.claude/**'`; suíte + `npm run build` + `npm run lint` antes de commitar.
- Commit por caminho explícito, português, trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Ativo comprado no meio do ano: `antes` é o valor na hora do fechamento (antes do retorno), não o custo — o % é o retorno do ano.
2. Ativo que virou pó: aparece com `depois = 0`, retorno ≤ −100%, tom ruim.
3. Ano sem investimento nenhum: tópico Investimentos mostra "Você não tinha investimentos" e não entra em destaques.
4. Relatório antigo (sem campos novos): tela não quebra.
5. Fim de jogo no fechamento (morte/falência): o relatório continua gerado com `fim`.

---

### Task 1: Motor registra o ano

**Files:** Modify `src/engine/invest.ts` (`marketClose`), `src/engine/year.ts` (`endYear`); Create `src/engine/report.ts`, `src/engine/report.test.ts`; testes em `src/engine/year.test.ts`/`invest.test.ts`.

**Produces:** `lastReport.inicio/fim/investimentos/marcos` preenchidos por `endYear`.

- `marketClose` devolve também `resultados: ResultadoAtivo[]` (um por ativo com posição no início do fechamento, na ordem de `ASSET_IDS`; `antes = h.value`, `depois` = novo valor ou 0 se virou pó, `retorno = r`, `nome = ATIVOS[id].nome`). Sem sorteio novo.
- `retrato(s: GameState): Retrato` em `report.ts` (`cash`, `netWorth(s)`, `happiness`, `health`).
- `marcosDoAno(antes: GameState, depois: GameState, extra: { notaEnem: number | null; esgotamento: boolean; independencia: boolean }): Marco[]` em `report.ts`, por diferença de estado:
  - ENEM: `📝 Sua nota no ENEM: N.` (neutro, carreira).
  - Curso começou (`study` passou a existir ou `pendingStudy` novo): `🎓 Você começou <curso>.` / `🎓 Matrícula em <curso> no próximo ano.` (bom, carreira).
  - Formatura (tinha `study`, agora não, e não foi abandono — use a lista de formações/`degrees` do estado se existir; confira em types.ts): `🎓 Você se formou em <curso>!` (bom, carreira).
  - Emprego: carreira atual mudou ou `job` saiu de `none` → `💼 Agora você trabalha como <carreira>.` (bom); foi para `none` → `💼 Você ficou sem emprego.` (ruim). Grupo carreira.
  - Família: parceiro virou casado → `💍 Você se casou!` (bom); filho a mais → `👶 Nasceu <nome>!` (bom); parceiro sumiu de casado → `💔 Divórcio.` (ruim); namoro novo → `❤️ Você começou a namorar <nome>.` (bom). Grupo familia.
  - `esgotamento` → `😵 Esgotamento: salário −30% no próximo ano.` (ruim, vida); `independencia` → `🏆 Independência financeira!` (bom, vida).
- `endYear`: `inicio = retrato(s)` no começo; `fim = retrato(st)` ao montar o relatório; `investimentos = market.resultados`; `marcos = marcosDoAno(s, st, …)` com a nota do ENEM, o esgotamento (o ramo que hoje adiciona o log de esgotamento) e a independência (o ramo de `fiAge`).

- [ ] TDD: testes de `report.ts` (cada marco, com estados de fixture de `src/engine/testFixtures.ts`), teste de `marketClose` (retorno registrado = `market.lastReturn[id]`, `depois` = valor novo, pó = 0), teste de `endYear` (campos presentes; `fim.cash` = `cash` do estado novo; mesma semente → mesmo estado de antes nos campos antigos).
- [ ] Suíte inteira (inclui balance.test) verde, build, lint. Commit `feat(motor): relatório do ano com antes/depois, resultado por ativo e marcos`.

### Task 2: Tela da virada do ano (D2)

**Files:** Create `src/ui/components/Topico.tsx`, `src/ui/virada.ts` (+ `virada.test.ts`), `src/ui/screens/ViradaDoAno.tsx` (+ `ViradaDoAno.test.tsx`), CSS em `src/ui/styles.css` (+ asserts em `styles.test.ts` se fizer sentido). NÃO tocar em `src/engine/`.

- `Topico({ icone, titulo, resumo, abertoInicial = false, children }: { icone: string; titulo: string; resumo: ReactNode; abertoInicial?: boolean; children: ReactNode })`: botão-cabeçalho (≥ 44px, `aria-expanded`, `aria-controls`) com ícone, título e resumo à direita; detalhe abaixo quando aberto.
- `virada.ts` (puro):
  - `destaques(r: YearReport): { texto: string; tom: TomMarco }[]` — até 4, nesta prioridade: maior ganho em R$ entre investimentos (`🏢 <nome> rendeu +X% — deu certo!`, bom) se > 0; maior perda (`<nome> caiu X% — deu errado.`, ruim) se < 0; marcos bom/ruim (texto do marco); felicidade ou saúde com |Δ| ≥ 5 (`😊 Felicidade caiu 7.` / `subiu`). Sem campos novos → `[]`.
  - `proximoAno(s: GameState)`: `{ economia: string; curso: string; parcelas: Cents; salarioMes: Cents; avisos: string[] }` — economia `IPCA x% · Selic y% · fase` de `s.economy.current`; curso `Nome feitos/total` ou `Sem curso`; parcelas `annualDebtPayments(s)`; salário `Math.round(incomeOfYear(s) / 12)`; avisos: parcela > 0 → "As parcelas saem da conta na abertura do ano."; `cash < 0` → aviso de cheque especial; `happiness < FELICIDADE_MINIMA_ANO + 10` → "Felicidade perto do esgotamento: faça lazer." (confira a constante em src/config).
- `ViradaDoAno({ report, state, onClose })` em `Modal` (ou tela cheia no mesmo lugar do modal atual), layout D2: título `🎉 Você fez {report.age + 1} anos`; bloco Destaques (se houver); grupo "📜 O que você fez nos {age} anos" com `Topico`s: Investimentos (aberto; resumo "no total ±R$ X"; detalhe: cada ativo `nome · antes → depois` + selo "+X%"/"−X%" verde/vermelho; vazio → "Você não tinha investimentos"), Dinheiro (resumo "Conta ±R$ X" por `fim.cash − inicio.cash`, ou total do `money` no modo simples; detalhe: "Entrou" e "Saiu" com as linhas de `money`), Carreira e estudo (marcos grupo carreira; some se vazio), Família (grupo familia; some se vazio), Felicidade e saúde (resumo Δ; detalhe: linhas de `happiness` e `health`); grupo "⏭ Nos {age+1} anos" com 4 quadradinhos (`Numeros`) + avisos (`Alerta`); botão `Botao` "Começar os {age+1} anos" chama `onClose`.
- Integrar: `src/ui/screens/Resumo.tsx` passa a abrir `ViradaDoAno` no lugar de `ExtratoAno` (mesmo gatilho). Se `ExtratoAno` for usado em outro lugar, mantenha; senão remova (e seus testes migram).
- Testes: `virada.test.ts` (destaques: prioridade, limite 4, vazio sem campos novos; proximoAno com/sem curso e dívida); `ViradaDoAno.test.tsx` (título, tópicos abrem/fecham por teclado/clique, selos, modo simples com relatório antigo, botão fecha). Use fixtures com `YearReport` montado à mão (o motor é feito em paralelo).
- [ ] TDD, suíte + build + lint. Commit `feat(ui): tela da virada do ano com destaques, tópicos e próximo ano`.

### Task 3: Integração e verificação (sessão principal)

- Juntar T1 e T2; rodar suíte; capturas 360/1280 de uma virada real (com investimento e ENEM); ajustar; revisão final do branch; merge e deploy com autorização.
