# ADR-002 - Trocar o vestibular pelo ENEM e SiSU e começar o jogo aos 17 anos

**Emendada por:** ADR-004
**Status:** Aceito
**Data:** 30/11/2026

## Contexto
A tela de profissões misturava emprego e estudo e não deixava claro como entrar numa graduação. O vestibular por curso era um sorteio só de chance, sem nota nem preparo que o jogador pudesse acompanhar.

---

## Decisao
- Carreira e estudo viram duas abas: Trabalho (empregos sem requisito primeiro, os de graduação bloqueados numa linha) e Estudo.
- O vestibular por curso sai. Entra o ENEM: nota de 0 a 1000 sorteada no fim do ano, com média 500 + 40 por ano de cursinho (preparo até 3 anos, não cai) e desvio de cerca de 100.
- Com a nota, no ano seguinte o jogador se inscreve no SiSU com 1ª e 2ª opção. Cortes de base: Licenciatura 500, Computação 570, Medicina 665, com variação de ±25 sorteada na inscrição. O resultado sai na hora e o curso começa no mesmo ano.
- Ao passar no SiSU, o emprego muda na hora: graduação integral deixa sem emprego, graduação em meio período passa o emprego a meio período.
- O jogo começa aos 17 anos, no 3º ano do ensino médio. Aos 17 só há emprego em meio período; aos 18 ele passa sozinho a tempo integral, salvo se estiver em graduação em meio período.
- O FIES passa a exigir melhor nota do ENEM de 450 ou mais. Particular e bootcamp continuam sem ENEM.
- O jogo mostra um indicador de tempo semanal (estoque de 84 h, horas de trabalho, estudo, família e lazer). Nesta versão ele só informa e não muda nenhuma regra.

---

## Consequencias
- Positivo: o caminho do estudo fica visível em passos (ENEM, nota, SiSU) e o cursinho tem efeito acumulado que o jogador entende.
- Positivo: sem cursinho, a chance na primeira tentativa fica perto da antiga (cerca de 50%, 24% e 5%), então o balanceamento geral se mantém.
- Positivo: o jogador vê quanto tempo cada escolha ocupa antes de decidir.
- Negativo: o primeiro ano de graduação já custa salário, porque o emprego muda na hora da aprovação.
- Negativo: o save sobe para a versão 6, com migração do vestibular pendente para inscrição no ENEM.
- Negativo: o bot e os testes de balanceamento precisam de nova estratégia e talvez de recalibração.
- Negativo: rankings de jogos que começaram aos 18 convivem com os que começam aos 17.

---

## Alternativas consideradas
- Escolher as opções antes da nota - mais rápido, mas não é como o SiSU e deixa o jogador escolher às cegas.
- Manter o vestibular por curso e só mudar a tela - não atende ao pedido de nota do ENEM e preparo.
- Manter o emprego até o fim do ano ao entrar na graduação - cria uma exceção à regra de que todo ano de curso custa salário.
- Fazer o tempo livre baixo tirar felicidade já nesta versão - muda o balanceamento; fica para um ADR futuro.

---

## Referencias
- docs/superpowers/specs/2026-11-30-enem-e-estudo-design.md
- Convencao de nome: `ADR-NNN` — tres digitos, minusculas e tracos, sem prefixo; a serie `ADR-LOCAL-*` foi aposentada (ADR-009). Ver `docs/ams/adr/README_ADR.md`.

---

## Adendo - 30/11/2026
A renda de trabalho do ano é lançada na abertura do ano, então trocar o emprego na aprovação do SiSU não tirava salário nenhum. Por decisão do usuário, ao entrar na graduação pelo SiSU o jogador devolve parte do salário daquele ano: 50% se o curso é em tempo integral e 25% se passa de emprego integral para meio período (`SISU_DEVOLUCAO_INTEGRAL` e `SISU_DEVOLUCAO_MEIO`). Começar aos 17 e entrar aos 18 dá um ano a mais de carreira, e a independência financeira do bot de referência subiu de 59% para 67%. Reduzir o ganho do cursinho não mudou isso. Por decisão do usuário, o teto dessa meta no teste de balanceamento passou de 60% para 70%.
