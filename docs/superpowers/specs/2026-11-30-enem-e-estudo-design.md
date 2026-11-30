# ENEM, SiSU e a tela de Trabalho e Estudo

Data: 2026-11-30 · Estado: aprovado pelo usuário em 2026-11-30 (opção b, começo aos 17, opção 1 do emprego e indicador de tempo)

## Intenção

A tela de profissões ainda confunde. O jogador quer ver primeiro o que pode
fazer agora (empregos sem estudo) e, separado, o caminho do estudo. O estudo
deve começar como na vida real: quem termina o ensino médio faz o ENEM, recebe
uma nota e, com a nota na mão, escolhe a graduação pública. O cursinho custa
dinheiro e melhora a nota, e esse preparo se acumula de um ano para o outro.

Sucesso: um jogador novo entende sem ler regra que precisa (1) fazer o ENEM,
(2) ver a nota, (3) escolher até duas graduações, e que repetir com cursinho
melhora a chance.

## Metas

- Separar Carreira e estudo em duas abas: **Trabalho** e **Estudo**.
- Trocar o vestibular por curso pelo ENEM (nota de 0 a 1000) e pelo SiSU
  (duas opções escolhidas depois de saber a nota).
- O cursinho acumula preparo e melhora a nota média dos anos seguintes.
- O jogo começa aos **17 anos**, no 3º ano do ensino médio, para que o ENEM
  aconteça aos 17 e a faculdade comece aos 18, como hoje.

## Fora do escopo

- Mudar salários, duração dos cursos, mensalidades ou o bootcamp.
- Trocar de curso no meio da graduação.
- Ter dois empregos ao mesmo tempo.

## Anti-metas

- O jogo ficar mais fácil ou mais difícil sem querer: sem cursinho, a chance
  de passar na primeira tentativa fica perto da atual (Licenciatura 50%,
  Computação 25%, Medicina 5%).
- A tela voltar a mostrar tudo de todas as profissões ao mesmo tempo.

## Abordagens consideradas

- **(a) Opções antes da nota.** O jogador marca duas opções ao se inscrever
  no ENEM e vê a chance de cada uma. É mais rápido, mas não é como o SiSU.
- **(b) Opções depois da nota (escolhida).** Faz o ENEM, a nota sai no fim do
  ano e, no ano seguinte, escolhe até duas graduações sabendo a nota. É mais
  claro e fiel. O custo era perder um ano, e começar aos 17 resolve isso.
- **(c) Manter o vestibular por curso e só mudar a tela.** Foi descartada,
  porque não atende ao pedido de nota do ENEM.

## Como funciona (regra)

### Linha do tempo

| Idade | O que acontece |
|---|---|
| 17 (ano 1) | 3º ano do ensino médio. Pode se inscrever no ENEM, com ou sem cursinho. A nota sai no fim do ano. |
| 18 (ano 2) | Com a nota, se inscreve no SiSU com 1ª e 2ª opção. O resultado sai na hora. Se passar, o curso **começa neste mesmo ano**. Se não passar, pode refazer o ENEM neste ano. |
| depois | Pode repetir ENEM e SiSU quantas vezes quiser, enquanto não estiver cursando nem matriculado. |

### ENEM

- Ação nova: inscrever-se no ENEM do ano, com ou sem cursinho. A inscrição é
  gratuita e o cursinho custa o mesmo de hoje (`CURSINHO_CUSTO`, com
  inflação), pago na hora, em conta ou cartão.
- Só uma inscrição por ano. Não dá para se inscrever se estiver cursando uma
  graduação ou já tiver matrícula para começar.
- No fim do ano a nota é sorteada: média `500 + 40 × preparo`, com desvio de
  cerca de 100 em formato de sino, limitada entre 0 e 1000. O registro diz
  "Sua nota no ENEM: 532".
- **Preparo**: anos de cursinho feitos, até 3. O ano do cursinho conta para a
  própria prova, ou seja, quem faz cursinho no primeiro ano já usa preparo 1.
  O preparo não cai.
- O jogo guarda a **última nota** e a **melhor nota**. Para o SiSU vale a
  última nota, sem prazo.

### SiSU (universidade pública)

- Só aparece com nota. O jogador escolhe a 1ª opção e, se quiser, a 2ª,
  entre Licenciatura, Computação e Medicina, além de "estudar e trabalhar
  (meio período)" para cursos que permitem.
- As notas de corte de base são Licenciatura 500, Computação 570 e Medicina
  665. A tela mostra o corte do ano anterior (o de base).
- Na inscrição o corte do ano é sorteado em `base ± 25`. Se a nota passa do
  corte da 1ª opção, o jogador entra nela; se não, tenta a 2ª. O resultado
  aparece na hora e vai para o registro.
- A tela mostra a chance real antes de confirmar. Com a nota conhecida, ela
  é a probabilidade de o corte sorteado ficar abaixo da nota.
- Ao passar, a graduação pública começa no ano atual (estudo com 0 anos
  feitos, que avança no fechamento deste ano).
- **Emprego ao entrar (decidido pelo usuário, opção 1):** o emprego muda na
  hora da aprovação. Graduação em tempo integral deixa o jogador sem emprego;
  graduação em meio período passa o emprego para meio período. Vale o mesmo
  que acontece hoje quando o curso começa.
- Só uma inscrição no SiSU por ano.
- Se houver inscrição no ENEM pendente no ano em que o SiSU aprova ou em que
  o jogador se matricula na particular, a prova acontece normalmente: a nota
  e o preparo contam e o cursinho não é devolvido. *(Decisão de quem
  escreveu: é a regra mais simples e não cria estorno.)*

### Particular, FIES e bootcamp

- A matrícula na particular continua direta, sem ENEM, e começa no ano
  seguinte, como hoje.
- **O FIES passa a exigir melhor nota do ENEM de 450 ou mais.** Sem isso, a
  opção aparece bloqueada, com o motivo.
- O bootcamp não muda.

### Começo aos 17

- `IDADE_INICIAL` passa a 17. O primeiro registro vira "Você tem 17 anos e
  está no 3º ano do ensino médio."
- Aos 17 só dá para ter emprego em **meio período** (jovem aprendiz). Tempo
  integral fica liberado a partir dos 18.
- Ao fazer 18 anos, um emprego de meio período passa sozinho a tempo
  integral, a não ser que o jogador esteja numa graduação em meio período.
  O registro avisa. *(Decisão de quem escreveu: evita o jogador esquecer de
  aceitar a vaga de novo.)*
- Outras regras que dependem da idade (pais aos 25, carro aos 22, INSS aos
  65, conhecer parceiro dos 18) mantêm as idades absolutas. Quem constrói
  deve conferir se algo assume "ano 1 = 18 anos" (por exemplo, o comentário
  em `engine/events.ts:132`) e ajustar.
- O ranking compara jogos com começos diferentes. Fica a critério de quem
  constrói, desde que o ranking não quebre.

## Indicador de tempo

O jogador vê quanto tempo tem e quanto cada escolha ocupa. Nesta rodada o
indicador **só mostra**: não muda felicidade, saúde nem bloqueia ações. As
combinações impossíveis já são barradas pelas regras atuais (por exemplo,
trabalho integral com faculdade integral). Fazer o tempo livre baixo pesar na
felicidade fica para uma rodada futura, com ADR próprio.

- Unidade: **horas por semana**. A semana tem 168 h; sono (56 h) e
  necessidades (28 h: comer, cuidar da casa, deslocamento) ficam fixos. O
  **estoque** é o que sobra: 84 h por semana.
- Quanto cada escolha ocupa (valores em `config`, função pura no motor
  `timeBudget(state)`):

| Escolha | Horas por semana |
|---|---|
| Emprego em tempo integral | 44 |
| Emprego em meio período (inclui jovem aprendiz) | 20 |
| Graduação em tempo integral | 40 |
| Graduação em meio período | 20 |
| Ensino médio (aos 17, ano 1) | 25 |
| Cursinho (ano com inscrição no ENEM com cursinho) | 12 |
| Cada filho | 10 |
| Parceiro (namorando ou casado) | 5 |
| Academia / Clube (assinaturas) | 4 / 3 |
| Lazer do ano: restaurantes / viagem nacional / internacional | 3 / 2 / 3 (média na semana) |

- **Tempo livre** = estoque − soma. Pode ficar negativo; a tela mostra
  "Sem tempo livre (−6 h)" em alerta. Abaixo de 10 h aparece o aviso "Pouco
  tempo livre".
- Onde aparece:
  - no **Painel**, um chip `⏳ Livre 24 h/sem` ao lado de Renda e Despesas;
    ao tocar, abre o detalhe;
  - no **detalhe** (modal) e no topo de **Carreira e estudo**: uma barra
    dividida pelas fatias (Trabalho, Estudo, Família, Lazer, Livre), cada
    fatia com rótulo e horas escritas, e a lista das escolhas que ocupam
    cada fatia;
  - antes de decidir, as opções que mudam o tempo mostram o efeito num
    fato ao lado do botão (por exemplo "44 h/sem" no emprego e "+12 h/sem"
    no cursinho), sem mudar o texto do botão.

## Tela

```
Vida › Carreira e estudo
[💼 Trabalho] [🎓 Estudo]

Trabalho
  Seu emprego: Sem formação · 2 anos de experiência   [Pedir demissão]
    Crescer com cursos extras (online, pós, MBA) · equipamento (influenciador)
  Disponíveis agora
    🧰 Sem formação  R$ 1.621/mês  [Aceitar]
    📣 Influenciador R$ 500/mês, pode viralizar  [Aceitar]
  Precisam de graduação
    📚 Professor   🔒 Licenciatura        [Ver em Estudo]
    💻 Programador 🔒 Computação ou Bootcamp
    🩺 Médico      🔒 Medicina

Estudo
  Situação: 3º ano do ensino médio · preparo 1/3 · última nota 532
  1. ENEM deste ano     [ ] cursinho R$ 6.000  nota média esperada 540  [Inscrever]
  2. SiSU (pública)     sua nota 532
       Licenciatura  corte ~500  chance 90%
       Computação    corte ~570  chance 0%
       Medicina      corte ~665  chance 0%
       1ª opção [▾]  2ª opção [▾]  [ ] meio período   [Inscrever no SiSU]
  Outras formas
       Particular (mensalidade, FIES com nota ≥ 450) · Bootcamp
```

- O passo do SiSU aparece desativado até existir nota, com a explicação
  "Faça o ENEM para ter uma nota".
- A ideia de "seguir profissões" e o `storage/seguindo.ts` saem do projeto.
- O tutorial Como jogar e os textos de regra passam a falar de ENEM e SiSU.

## Dados (decidido)

- Sai `career.pendingVestibular`. Entra
  `career.enem: { inscrito: { cursinho: boolean } | null; preparo: number;
  ultimaNota: number | null; melhorNota: number | null; sisuNoAno: boolean }`.
- Ações: sai `TAKE_VESTIBULAR`; entram `TAKE_ENEM { cursinho, pay }` e
  `APPLY_SISU { primeira, segunda | null, partTime }`.
- O save sobe para a versão 6. Um vestibular pendente vira inscrição no ENEM
  com o mesmo cursinho; o preparo e as notas começam vazios.
- Os números ficam em `config/careers.ts` (média, ganho por ano de preparo,
  preparo máximo, desvio, cortes de base, variação do corte, nota mínima do
  FIES).
- A regra vai para um ADR novo, porque muda uma regra de negócio.

## A cargo de quem constrói

- Como sortear o "sino" com o `rng` atual (por exemplo, média de uniformes).
- A estratégia do bot de balanceamento (`engine/bot.ts`): ENEM com cursinho
  e SiSU em Licenciatura, repetindo se não passar. Os testes de
  `balance.test.ts` devem continuar passando ou ser recalibrados, com o
  motivo registrado.
- O texto exato das mensagens e a disposição visual, seguindo os componentes
  já existentes (Secao, Opcao, Numeros, SubAbas).
