# Handoff

## Estado atual
- Os seis planos estão prontos e na `main` (merge 9bb4a00), enviados a https://github.com/Kaique-fhs/life-money: núcleo, banco, economia e investimentos, família, imprevistos e seguros, acabamento (tutorial, PWA, visual, acessibilidade, balanceamento).
- Suíte: 466 testes verdes; `tsc -b`, lint e build limpos.
- Verificado no navegador (build + preview): as 5 abas sem rolagem horizontal a 360px, botões das abas com 72×56px, tutorial no jogo novo, service worker com fundo e ícones em cache, página recarrega inteira com o servidor desligado (offline ok).
- Decisões: `docs/ams/adr/ADR-001-*.md` e `docs/superpowers/rulings/plano-*.md` (uma lista por plano, com o custo de cada decisão).
- Save: `SAVE_VERSION` em `src/engine/types.ts` (5); migrações v1 → v5 em `src/storage/save.ts`.
- Balanceamento: simulação de 100 partidas em `src/engine/balance.test.ts` (mediana de idade final 75; falência 18–25 em 2%; esgotamento antes dos 41 em 12%; independência em 50%). Não mude valores de config sem rodá-la. As penalidades de felicidade decididas pelo Kaique (−5 carro, −5 aluguel, −10 pais, −5 lazer) não são valores de balanceamento.

## O que ficou para depois
- Lista completa, com motivo, em `docs/superpowers/rulings/plano-6-pendencias.md`.
- Principais: estudar em tempo integral leva a ~29% de falência entre 18 e 25 anos (há aviso na tela; mudar exige decisão de regra); demissão igual para todas as profissões; venda forçada só depois dos juros do cheque; gastos médicos fora da prévia; viagem nacional (+8) quase igual à internacional (+10); `npm audit` com 4 moderadas transitivas de build.

## Como rodar
- `npm install`, depois `npm run dev` (desenvolvimento) ou `npm run build && npx vite preview` (versão instalável/offline).
