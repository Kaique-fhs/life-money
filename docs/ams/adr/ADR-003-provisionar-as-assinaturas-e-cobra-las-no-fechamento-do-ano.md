# ADR-003 - Provisionar as assinaturas e cobrá-las no fechamento do ano

**Status:** Aceito
**Data:** 30/11/2026

## Contexto

Ligar uma assinatura cobrava o ano inteiro na hora, e desligar não devolvia nada nem marcava o ano como pago. Ligar e desligar várias vezes cobrava a anuidade a cada vez e zerou o saldo do jogador.

---

## Decisao

- Ligar ou desligar uma assinatura não move dinheiro; o custo fica provisionado durante o ano.
- O fechamento do ano (`endYear`) cobra o ano inteiro de cada assinatura ligada naquele momento, antes da fatura do cartão e da venda forçada.
- A abertura do ano (`openYear`) deixa de cobrar assinaturas.
- Assinatura não tem mais opção de pagar no cartão; a cobrança sai da conta.
- A sobra do ano mostrada na tela desconta o valor provisionado.
- A meta de independência (ADR-001) continua contando as assinaturas como despesa anual.

---

## Consequencias

- Ligar e desligar repetidas vezes não gera cobrança repetida.
- Cobrança e bônus de felicidade passam a depender do mesmo estado: a assinatura ligada no fechamento.
- Muda a §6.4 da spec (itens 1 e 4.2): assinaturas saem da abertura e passam para o fechamento.
- Perde-se a opção de pagar assinatura no cartão.

---

## Alternativas consideradas

- Cobrar uma vez por ano, marcando a assinatura como paga ao ligar - corrige o bug, mas mantém a cobrança no momento do clique, e o Kaique preferiu a provisão com cobrança no fechamento.

---

## Referencias

- ADR-001-medir-a-independencia-pela-despesa-de-aposentado-e-liberar-garantia-com-conta-negativa.md
- docs/superpowers/specs/2026-11-29-life-money-design.md (§6.4)
- src/engine/lifestyle.ts (`toggleSubscription`), src/engine/year.ts (`openYear`, `endYear`)
- Convencao de nome: `ADR-NNN` — tres digitos, minusculas e tracos, sem prefixo; a serie `ADR-LOCAL-*` foi aposentada (ADR-009). Ver `docs/ams/adr/README_ADR.md`.
