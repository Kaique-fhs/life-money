# Handoff

> Rascunho da Task 5 do Plano 6. A versão final é do controlador.

## Estado atual
- Os seis planos estão prontos no branch `feat/plano-6-acabamento`: núcleo, banco, investimentos, família, imprevistos e acabamento (tutorial, PWA, arte, acessibilidade, balanceamento).
- Suíte: 456 testes verdes; `tsc -b`, lint e build limpos.
- Decisões em `docs/ams/adr/` (ADR-001: independência pela despesa de aposentado e garantia liberada com conta negativa) e em `docs/superpowers/rulings/`.
- Versão do save: `SAVE_VERSION` em `src/engine/types.ts` (hoje 5); migrações v1 a v4 em `src/storage/save.ts`.
- Balanceamento: simulação de 200 partidas em `src/engine/balance.test.ts` (valores calibrados na Task 4, não alterar sem rodá-la).

## Pendente de verificação manual (controlador)
- Tela a 360px no navegador (Task 3) e comportamento offline real do PWA (Task 2).
- Junção do branch na `main` e envio ao GitHub.

## O que ficou para depois
- Lista completa, com o motivo de cada item, em `docs/superpowers/rulings/plano-6-pendencias.md`.
- Em resumo: balanceamento fino (divórcio frequente, oportunidades dominantes, demissão por profissão, cônjuge sem idade), regras que pedem decisão (gastos médicos na prévia, INSS em `incomeOfYear`, matrícula de aposentado), reforços de teste de baixo valor e emenda da spec 6.10.
- Foco e setas no carrossel do tutorial; `npm audit` com 4 moderadas transitivas de build.
