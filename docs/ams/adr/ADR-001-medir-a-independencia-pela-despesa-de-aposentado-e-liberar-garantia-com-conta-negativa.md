# ADR-001 - Medir a independência pela despesa de aposentado e liberar garantia com conta negativa

**Status:** Aceito
**Data:** 29/11/2026

## Contexto
A revisão final do Plano 3 mostrou duas falhas nas regras da spec (6.8 e 6.13):
- Morando com os pais, o custo de vida é 10% da renda. Com isso, a meta de 25× as despesas sai aos ~21 anos com salário mínimo, e depois de aposentar a despesa cai a zero.
- Um aposentado com a conta negativa e todos os ativos em garantia fica sem saída: não vende, não libera a garantia e não trabalha. Os juros levam a uma falência lenta.

---

## Decisao
- A meta de independência é 25× a despesa anual que o jogador terá depois de aposentar.
- Quem mora com os pais tem as despesas calculadas como se já estivesse aposentado.
- O aposentado que mora com os pais paga `CUSTO_VIDA_PAIS_APOSENTADO_MENSAL` (valor inicial R$ 1.500 por mês, corrigido pela inflação) e transporte público se não tiver carro. Não paga aluguel.
- Quem trabalha e mora com os pais continua pagando 10% da renda.
- Com a conta negativa, o jogador pode vender um ativo dado em garantia. O dinheiro entra na conta e abate o saldo. Com a conta positiva ou zerada, a garantia continua bloqueada para venda.
- Emenda a spec nas seções 6.8 (garantias) e 6.13 (independência financeira).

---

## Consequencias
- Meta e despesa depois de aposentar passam a ser a mesma conta. A retirada de 4% volta a valer para quem mora com os pais.
- A meta com salário mínimo, morando com os pais, sobe de ~R$ 62 mil para ~R$ 525 mil. A idade em que ela é atingida não foi simulada.
- A calibragem fica numa constante só, a ser ajustada no balanceamento (Plano 6).
- O aposentado endividado ganha uma saída. O bloqueio da garantia vira só fricção: basta a conta ficar negativa. Não há ganho indevido de dinheiro.

---

## Alternativas consideradas
- Piso de despesas com aluguel econômico (meta de ~R$ 885 mil) - a meta ficava diferente da despesa real do aposentado, contra a spec 6.13, e cobrava duas vezes quem mora com os pais.
- Só atingir a independência fora da casa dos pais - dá para contornar voltando para os pais depois de aposentar.
- Liberar a garantia quando o limite sem ela ainda cobrir o saldo - o limite de um aposentado é quase zero, então quase nunca se aplica.
- Permitir voltar a trabalhar depois de aposentar - é a opção mais cara e muda outra regra. Fica para outra rodada.

---

## Referencias
- docs/superpowers/specs/2026-11-29-life-money-design.md (6.8, 6.13)
- docs/superpowers/plans/2026-11-29-life-money-plano-3-investimentos.md
- Análises da rodada: .superpowers/_rodadas/2026-11-29-2159/analises/ (viabilidade, risco, valor, síntese, contra)
- Convencao de nome: `ADR-NNN` — tres digitos, minusculas e tracos, sem prefixo; a serie `ADR-LOCAL-*` foi aposentada (ADR-009). Ver `docs/ams/adr/README_ADR.md`.
