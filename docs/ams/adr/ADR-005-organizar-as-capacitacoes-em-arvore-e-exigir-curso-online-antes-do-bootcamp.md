# ADR-005 - Organizar as capacitações em árvore e exigir curso online antes do bootcamp

**Status:** Aceito
**Data:** 30/11/2026

## Contexto
As qualificações (curso online, pós-graduação, MBA) não tinham limite nem ordem: o jogador comprava a mesma várias vezes e subia o salário indefinidamente. O Kaique pediu "uma árvore de capacitação para avançar de forma controlada". Ele também apontou que o bootcamp funcionava como atalho: pagar R$ 15 mil e ter a profissão de programador.

- risco: salário sem teto quebra o balanceamento e a lição do jogo
- dor: não há sensação de progressão na carreira

---

## Decisao
- Cada qualificação só pode ser feita **uma vez na vida**. O estado guarda `career.qualificacoesFeitas` (opcional; em save antigo, a que está em andamento também conta).
- A árvore, com requisitos em `QUALIFICACOES` (`src/config/careers.ts`), além de emprego integral na carreira:
  - Curso online: 1 ano de experiência na carreira atual.
  - Pós-graduação: curso online concluído, diploma de graduação e 3 anos de experiência.
  - MBA: pós concluída (não em andamento), diploma de graduação e 5 anos de experiência.
- Diploma de graduação é licenciatura, computação ou medicina. **Bootcamp não conta**: quem entra pelo bootcamp não chega à pós nem ao MBA.
- A matrícula no bootcamp exige o curso online concluído (`BOOTCAMP_REQUER`). Custo, duração e salário 40% menor continuam os mesmos.
- O bônus continua pessoal: trocar de carreira não o zera.
- As regras ficam em `src/engine/arvore.ts`. A ação recusa com o primeiro requisito que falta, e a tela mostra o mesmo texto.

---

## Consequencias
- Positivo: o salário tem teto e a progressão é visível (feito, em andamento, disponível, bloqueado com motivo).
- Positivo: o bootcamp vira caminho mais curto, porém com teto menor que a graduação.
- Negativo: quem tinha comprado repetidas vezes num save antigo mantém o bônus acumulado.
- Negativo: o bootcamp fica 1 ano mais distante (é preciso trabalhar 1 ano e fazer o curso online antes).

---

## Alternativas consideradas
- Só limitar a uma compra de cada, sem ordem: resolve o bug, mas não dá a progressão pedida.
- Árvore diferente por profissão: mais rica, mas multiplica a configuração; fica para depois, se fizer falta.
- Encarecer o bootcamp: não mexe na sensação de atalho; o pré-requisito e o teto atacam a causa.

---

## Referencias
- docs/superpowers/specs/2026-11-29-life-money-design.md (seção 6.5)
- ADR-002-trocar-o-vestibular-pelo-enem-e-sisu-e-comecar-o-jogo-aos-17-anos.md
- Convencao de nome: `ADR-NNN` — tres digitos, minusculas e tracos, sem prefixo; a serie `ADR-LOCAL-*` foi aposentada (ADR-009). Ver `docs/ams/adr/README_ADR.md`.
