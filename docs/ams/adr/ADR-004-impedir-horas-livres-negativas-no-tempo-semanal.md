# ADR-004 - Impedir horas livres negativas no tempo semanal

**Status:** Aceito
**Data:** 30/11/2026

## Contexto
O indicador de tempo do ADR-002 só informava, e o jogador podia somar emprego, estudo, cursinho, lazer, assinaturas e filhos até ficar com horas livres negativas.

---

## Decisao
- Uma ação do jogador que aumente as horas ocupadas falha se o tempo livre ficar abaixo de zero, com a mensagem de quanto falta.
- A matrícula na particular conta o curso que começa no ano seguinte.
- Ligar "tentar ter filho" exige 10 h livres.
- Mudanças que não são escolha do jogador (filho, passagem aos 18) são ajustadas no fim do ano, nesta ordem, até sobrar 0 h ou mais: desliga clube, desliga academia, para de tentar filho, emprego integral vira meio período. Cada corte vai para o diário.
- O tempo livre mostrado nunca é negativo.

---

## Consequencias
- Positivo: o tempo vira um recurso real e as escolhas competem entre si.
- Negativo: o jogo pode cortar assinaturas ou passar o emprego a meio período sem o jogador pedir, o que reduz a renda.
- Negativo: o bot de equilíbrio passa a esbarrar nos bloqueios e as metas podem precisar de nova medição.

---

## Alternativas consideradas
- Deixar o tempo só informativo (ADR-002) - o usuário não quer horas negativas.
- Tempo baixo tirar felicidade - não impede o negativo.

---

## Referencias
- ADR-002-trocar-o-vestibular-pelo-enem-e-sisu-e-comecar-o-jogo-aos-17-anos.md
- Convencao de nome: `ADR-NNN` — tres digitos, minusculas e tracos, sem prefixo; a serie `ADR-LOCAL-*` foi aposentada (ADR-009). Ver `docs/ams/adr/README_ADR.md`.
