# Life Money — Documento de design

Data: 2026-11-29 · Status: **aprovado** pelo Kaique em 2026-11-29

Legenda: **[decidido]** = o Kaique decidiu na conversa. **[proposta]** = decisão minha (Claude), aceita sem objeção ou ainda não comentada, que pode ser corrigida. Números marcados como *valor inicial* ficam na configuração e serão ajustados no balanceamento.

---

## 1. Intenção

Life Money é um simulador de vida financeira por turnos (1 turno = 1 ano de vida), jogado no navegador do computador e do celular. O jogador escolhe uma profissão e, ano a ano, decide como usar a renda: consumir, investir, estudar, se proteger com seguros, formar família.

A referência são as 26 fotos em `0 - ideia/` (telas de um app existente). Usamos as **mecânicas** como inspiração; arte, nomes de empresas, personagens e visual são próprios.

**Por quê:** o Kaique quer as dinâmicas "bem próximas da vida real" [decidido], no contexto brasileiro, com números sempre visíveis, para que o jogador entenda de onde vem e para onde vai cada real e cada ponto de felicidade.

## 2. Objetivos, não-objetivos, antiobjetivos

**Objetivos**
- Simular com realismo a vida financeira brasileira: salário, IR, inflação (IPCA), Selic, cheque especial, cartão, empréstimo, investimentos reais (Tesouro, CDB, bolsa, FII, imóvel, cripto, ouro).
- Necessidades com perda anual (casa, carro, lazer, saúde) e família (casamento, filhos).
- Deixar claros, em todas as telas, salário, despesas e sobra do ano.
- Rankings locais: por profissão (anos vividos), maior patrimônio, idade da independência financeira.
- Tela de imprevistos: catálogo dos eventos aleatórios, com chance, efeito e como se proteger.

**Não-objetivos (agora)**
- Servidor, login, ranking online, multiplayer. Tudo fica salvo no navegador (localStorage) [decidido].
- App nativo em loja (Android/iOS).
- Arte final caprichada: a primeira versão usa ícones SVG e emojis estilizados.

**Antiobjetivos (seria um fracasso mesmo funcionando)**
- Números escondidos ou que mudam sem explicação. Toda variação de dinheiro, felicidade e saúde precisa de extrato linha a linha.
- Erros de centavo ou conta que não fecha (dinheiro é sempre inteiro em centavos).
- "Comprar felicidade" infinitamente: os extras têm retorno decrescente.
- Copiar as telas, imagens ou nomes do app das fotos.

## 3. Restrições

- Web responsiva, pensada primeiro para o celular (tela vertical) e funcionando bem no desktop [decidido].
- Valores em reais (R$), com formatação pt-BR [decidido].
- Interface em português do Brasil.
- Persistência só no navegador [decidido].
- O jogo funciona offline depois do primeiro acesso (PWA, instalável na tela inicial do celular) [proposta].

## 4. Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| A) Um único HTML com JS puro | abre com dois cliques, nada para instalar | vira um emaranhado com tantas regras; sem testes automáticos das contas |
| **B) Vite + TypeScript + React** ✅ | motor separado das telas e testado; tabela de configuração para balancear; site estático publicável e instalável como PWA | precisa de Node.js para desenvolver |
| C) App nativo (Flutter/React Native) | experiência de app | foge do pedido (navegador), traz loja e builds separados |

Também foram consideradas como ferramenta de build Parcel, Next.js e Bun, e como biblioteca de telas Svelte e Vue.

**Escolhida: B, com Vite + TypeScript + React** [decidido]. O motivo é que, com muitas regras interligadas, testar as contas automaticamente é o que mantém o jogo "real" sem bugs de dinheiro, e o React tem mais componentes prontos (gráficos, carrosséis).

## 5. Arquitetura técnica [proposta]

```
src/
  engine/      # motor do jogo: TypeScript puro, sem React, 100% testável
    state.ts        # tipos do estado do jogo
    year.ts         # pipeline do fim do ano
    economy.ts      # IPCA, Selic, crises, preços de ativos
    bank.ts         # conta, cheque especial, cartão, empréstimos, garantias
    taxes.ts        # INSS e IR
    happiness.ts    # felicidade com extrato
    health.ts       # saúde, morte
    family.ts       # relacionamento, casamento, filhos, divórcio
    events.ts       # imprevistos e oportunidades
    rng.ts          # gerador aleatório com semente (ex.: mulberry32)
  config/      # todos os números de balanceamento (profissões, preços, chances, taxas)
  ui/          # telas e componentes React
  storage/     # salvar/carregar jogo e rankings no localStorage, com versão de esquema
```

- **Dinheiro em centavos (inteiros)** em todo o motor; a formatação em R$ só acontece na tela.
- **Aleatoriedade com semente:** cada partida tem uma semente. Isso permite reproduzir bugs e testar cenários.
- O motor é composto de funções puras `(estado, ação) → novo estado + extrato`. A interface só despacha ações e exibe resultados.
- Testes com **Vitest** cobrindo cada regra numérica (juros, IR, inflação, limites, felicidade, saúde).
- PWA com `vite-plugin-pwa`.
- Gráficos: uma biblioteca leve (ex.: Recharts); a escolha fica com o construtor.
- Salvamento automático a cada ação. Um jogo em andamento pode ser retomado.

## 6. O jogo

### 6.1 Início aos 18 anos e carreiras [decidido: começa aos 18 sem nada, todos iguais, profissões viram caminhos; detalhes são proposta, *valores iniciais*]

**Criação do personagem:** nome e aparência (avatares próprios). Todos começam iguais:
- 18 anos, R$ 0, sem dívida, sem emprego, sem estudo, solteiro;
- morando com os pais;
- felicidade 100, saúde 90.

Não há sorteio de família de origem, para que o ranking seja justo. A origem sorteada fica como possível variação futura.

**Morar com os pais:** sem custo de moradia. Até os 24 anos não tira felicidade; a partir dos 25, conta como "sem moradia" (−10/ano). Só é possível enquanto o jogador estiver solteiro.

**Tela "Carreiras"** (substitui o carrossel de profissões das fotos). Cada caminho mostra requisitos, duração, custo, salário inicial e salário esperado em 10 anos, tudo em números:

| Carreira | Caminho | Salário bruto inicial/mês | Vínculo |
|---|---|---|---|
| Sem formação | emprego de entrada (atendente, vendedor) já aos 18 | 1 salário mínimo, crescendo pouco | CLT |
| Professor | licenciatura de 4 anos | R$ 4.500 (piso), estável | CLT |
| Médico | vestibular de medicina (chance anual de passar na pública: 5%; particular custa ~R$ 10 mil/mês) + 6 anos de curso + 3 anos de residência com bolsa de R$ 4.100 | R$ 14.000 + plantões de R$ 3.000 (renda extra estável) | CLT |
| Programador | faculdade de 4 anos **ou** curso técnico/bootcamp de 1 ano (R$ 15 mil; salário inicial 40% menor) | R$ 6.000 (júnior), +12%/ano de experiência até sênior | CLT |
| Influenciador | não exige estudo; começa com quase nada | R$ 500, com chance anual de **viralizar** (5–15%, maior com investimento em equipamento e cursos), que multiplica a renda; renda volátil (±50% ao ano) | PJ (Simples) |

**Estudo:**
- **Faculdade pública:** sem mensalidade, mas exige passar no vestibular. A chance anual de passar depende do curso e aumenta com cursinho (R$ 6 mil/ano, +10 p.p.).
- **Faculdade particular:** mensalidade de *valor inicial* R$ 1.000 (licenciatura), R$ 1.500 (computação) ou R$ 10.000 (medicina). Pode ser financiada pelo **FIES**: juros baixos, carência até a formatura, pagamento em até 10 anos. É a primeira dívida possível do jogador.
- **Estudar e trabalhar:** emprego de meio período (½ salário mínimo) com faculdade noturna. O curso dura 50% mais (licenciatura 6 anos, computação 6 anos). Medicina não permite trabalhar junto.
- **Mudar de carreira:** é permitido a qualquer momento, voltando a estudar (o salário da carreira atual para ou cai para meio período, conforme a escolha).
- **Cursos de aprendizado** (6.5) só valem para quem já está numa carreira.

Mais carreiras podem entrar depois, só pela configuração.

### 6.2 Painel fixo (sempre visível) [decidido: números claros; layout é proposta]

```
┌ Ano 6 · 31 anos ──────────────────────────────┐
│ Patrimônio R$ 312.400 │ Conta R$ 2.400        │
│ 😊 Felicidade 72      │ ❤️ Saúde 81           │
│ Salário R$ 9.100/mês líq. · Despesas R$ 7.300 │
│ Sobra prevista no ano: R$ 21.600              │
└───────────────────────────────────────────────┘
```

- "Sobra prevista" = renda líquida do ano − despesas fixas − parcelas − assinaturas − custo da família, recalculada a cada decisão.
- Tocar em qualquer número abre o detalhamento (de onde vem cada parcela).
- Meta da independência financeira sempre visível como barra: patrimônio investido / (25 × despesas anuais).

**Definições** [proposta; resolve dúvida do revisor]:
- **Patrimônio líquido** = conta + todos os investimentos (inclusive os dados em garantia) + imóveis (inclusive a casa onde mora) + carro a valor de mercado − todas as dívidas. É o que aparece no painel e no ranking de maior patrimônio.
- **Patrimônio investido** (meta dos 25×) = investimentos + imóveis alugados − dívidas, **sem** a casa onde mora, o carro e o saldo da conta. Os 25× são de patrimônio que gera renda, como na regra dos 4%.
- Com finanças juntas, os bens e dívidas do casal entram nas duas contas. Com finanças separadas, só os do jogador.

### 6.3 Navegação [proposta; motivo: o Kaique achou os menus das fotos pouco claros]

A barra inferior tem 5 abas, **com ícone e texto**:

1. **Resumo**: painel do ano, **diário da vida** (feed cronológico em texto, ano a ano: "19 anos: passou no vestibular de Computação na pública", "R$ 3.200 de conserto no carro"), etapas do ano, botão grande **"Fim do ano (+1 ano)"** e extrato do ano anterior. O clima é o de um simulador de vida em texto, focado em dinheiro [decidido: "como o BitLife, mas focado em dinheiro" é referência de gênero; não copiar visual, nomes ou textos dele].
2. **Vida**: moradia, transporte, lazer, compras, assinaturas, aprendizado, seguros, família.
3. **Banco**: carteira (conta, cheque especial, cartão), empréstimos, financiamento, garantias.
4. **Investir**: renda fixa, bolsa, FIIs, imóveis, cripto, ouro.
5. **Eventos**: oportunidades do ano e acesso ao catálogo de imprevistos.

O menu ☰ traz: Novo jogo, Rankings, Imprevistos possíveis, Como jogar (tutorial), Configurações.

Cada seção tem um botão **(?)** com a explicação curta da regra, com números.

### 6.4 O ciclo do ano [proposta]

1. **Abertura do ano.** Aplica reajustes (inflação nas despesas, novo salário). Anuncia IPCA e Selic do ano e mostra o extrato do ano anterior. **O salário líquido do ano entra na conta e as despesas fixas, assinaturas, família e parcelas saem já na abertura**: a "sobra" fica disponível para as decisões. No 1º ano, isso se soma ao saldo inicial.
2. **Acontecimentos.** Sorteia de 0 a 2 imprevistos e de 1 a 3 oportunidades. Imprevistos aparecem como cartões que precisam ser lidos e confirmados.
3. **Decisões.** Livre: comprar, investir, vender, pedir empréstimo, estudar, contratar seguros, decisões de família. Compras durante o ano podem ir no cartão.
4. **Fim do ano** (botão). Processa, nesta ordem:
   1. (salário e despesas já foram lançados na abertura);
   2. assinaturas ligadas ou desligadas durante o ano são acertadas proporcionalmente (ligar no meio do ano cobra o ano inteiro, para simplificar);
   3. fatura do cartão;
   4. rendimentos (juros, dividendos, aluguéis) e variação de preços dos ativos;
   5. juros do cheque especial e do rotativo;
   6. estouro de limite → venda forçada → falência, se for o caso;
   7. saúde, depois felicidade, cada uma com extrato;
   8. checagens de fim de jogo (morte, falência, esgotamento);
   9. tela de **extrato do ano**: dinheiro, felicidade e saúde, linha a linha.

**Tempo dentro do ano** [proposta; resolve dúvida do revisor]: o ano não tem meses. Compras à vista e investimentos saem da conta na hora, e a conta pode ir até o limite do cheque especial. Compras no cartão vão para a fatura. **Juros de curto prazo:** no fechamento, saldo negativo da conta e saldo do rotativo pagam 12 meses de juros (o jogo mostra a taxa anual equivalente: ~150% e ~290%). Quem quitar antes de apertar "Fim do ano" não paga juros. A ideia é deixar a lição clara e simples.

Antes do "Fim do ano", o jogo mostra a **prévia** de felicidade e de saldo. Se a felicidade prevista ficar abaixo de 50, o botão avisa e sugere ações.

### 6.5 Salário e carreira [decidido: renda depende de demanda, experiência e qualificação, como nas fotos; detalhes são proposta]

- Salário = base da profissão × fator de demanda do mercado (sorteado ano a ano, entre 0,9 e 1,1) × (1 + 2% por ano de experiência, até 30 anos) × bônus de qualificação.
- **Aprendizado** (custo único, bônus permanente):
  - Curso online: R$ 2.000, +3% a 6%.
  - Pós-graduação: R$ 25.000, leva 2 anos, +10% a 15%.
  - MBA ou especialização: R$ 60.000, +15% a 25%.
  - Também há cursos próprios de cada profissão, definidos na configuração.
- **Imposto e INSS** com a tabela brasileira simplificada vigente em 2026 (isenção de IR até R$ 5.000/mês). Os valores ficam na configuração.
- **Vínculo** [proposta]: Sem formação, Professor, Médico e Programador são CLT (INSS e IR na fonte, seguro-desemprego na demissão). O Influenciador é **PJ no Simples Nacional** (imposto fixo de *valor inicial* 10% sobre a receita, contribui para o INSS sobre um salário mínimo, sem seguro-desemprego).
- **Aluguel recebido** de imóveis paga IR simplificado de 15%. Dividendos de ações e rendimentos de FII são isentos.
- Os "sonhos caros" do Influenciador são só descrição. Na prática, ele começa com despesas altas.
- **Demissão** é um imprevisto (ver 6.11). O influenciador tem renda volátil em vez de demissão.

### 6.6 Despesas [proposta]

- **Fixas:** moradia (aluguel ou condomínio/IPTU), transporte, alimentação, contas. Todas corrigidas pelo IPCA a cada ano.
- **Assinaturas** [das fotos]: academia, delivery, streaming, clube etc. Ligam e desligam por botão e entram nas despesas anuais.
- **Família:** custos por filho e por faixa de idade (ver 6.10).
- O detalhamento das despesas mostra todas as linhas, por mês e por ano.

### 6.7 Necessidades, felicidade e saúde

**Felicidade** começa em 100 e vai de 0 a 200 [proposta]. O mínimo para fechar o ano é **50** [das fotos].

Perdas anuais por necessidade não atendida [decidido]:
| Necessidade | Perda/ano se faltar |
|---|---|
| Carro | −5 |
| Casa própria: mora de aluguel [decidido] | −5 |
| Casa própria: sem moradia própria nem aluguel, ou seja, "morando com os pais" [decidido −10; a opção é proposta] | −10 |
| Lazer no ano (qualquer gasto de lazer: viagem, show, restaurante) | −5 |

"Morar com os pais" (ver 6.1) não tira felicidade até os 24 anos; a partir dos 25, tira −10/ano. Junto com o aluguel a −5, isso deixa "alugar e investir a diferença" como estratégia possível contra "comprar a casa". A regra de "Carro" (−5) também só vale a partir dos 22 anos, e a de "Lazer" vale desde o início.

Regras adicionais [proposta, aceita pelo Kaique como sugestão]:
- **Extras somam:** compras (carro melhor, casa melhor, viagem) e assinaturas dão +X/ano. Cada extra **rende 1 ponto a menos a cada ano seguido**, até o mínimo de +1 (retorno decrescente). Exemplo: academia +3, depois +2, depois +1.
- **Estresse financeiro:** parcelas acima de 30% da renda dão −3; saldo da conta negativo no fim do ano dá −5; rotativo do cartão dá −5.
- **Saúde baixa:** abaixo de 50 dá −5; abaixo de 30 dá −10.
- **Família:** casamento +10 no ano, nascimento de filho +15, divórcio −25, lazer em família vale o dobro.
- Extrato de felicidade no fim do ano, linha a linha.

**Esgotamento** [decidido]: se no fim do ano a felicidade ficar abaixo de 50, o personagem entra em esgotamento. No primeiro ano, ele fica afastado (salário −30% no ano seguinte). Se isso acontecer em **2 anos seguidos**, o jogo termina. O botão "Fim do ano" nunca fica bloqueado; ele só avisa pela prévia.

**Saúde** vai de 0 a 100 e é **necessidade** [decidido]. O resto é proposta:
- Começa em 90, aos 18 anos.
- Cai **−1/ano até os 40 anos, −4/ano dos 41 aos 60 e −6/ano depois dos 60** [recalibrado no Plano 6 (valor inicial); a proposta original era −2/−4/−6].
- Imprevistos: doença de −10 a −20, acidente −25.
- Recupera: academia +3/ano, lazer +1, plano de saúde (reduz pela metade a perda e o custo dos imprevistos de saúde), tratamento médico pago (+10, custo alto).
- Efeitos: abaixo de 50, gastos médicos extras de R$ 1.000 a R$ 5.000/ano [recalibrado no Plano 6 (valor inicial); a proposta original era R$ 3.000 a R$ 15.000]; abaixo de 30, salário −30%; em **0, morte**.
- **Morte natural:** a partir dos 60 anos há uma chance anual que cresce com a idade e diminui com a saúde. Exemplo de ponto de partida: 1% aos 60, dobrando a cada 8 anos, multiplicada por (1,5 − saúde/100).

### 6.8 Banco e carteira [decidido: carteira com cartão, conta com limite de cheque especial de x%, aumentos aleatórios de limite e de juros, investimentos como garantia; números são proposta]

**Conta corrente**
- Recebe salário e rendimentos, paga despesas.
- **Pode ficar negativa** até o limite do cheque especial [decidido].

**Cheque especial**
- Limite inicial = 50% do salário líquido mensal. Juros de 8% ao mês, cobrados no fim do ano sobre o saldo negativo médio. Equivalem a cerca de 150% ao ano e o jogo mostra isso com clareza.
- **Eventos aleatórios do banco:** "Seu limite aumentou para R$ X" e "Seus juros mudaram para Y%". Os juros também acompanham a Selic.

**Cartão de crédito**
- Limite inicial = 1× o salário líquido mensal.
- As compras do ano vão para a fatura, que fecha no fim do ano e é debitada da conta.
- O que não couber na conta vira **rotativo**, com juros de 12% ao mês (os mais caros do jogo). A tela compara rotativo × cheque especial × empréstimo para ensinar a diferença.
- Aumentos de limite aleatórios.

**Garantias**
- O jogador pode dar investimentos como garantia.
- Eles ficam **bloqueados** (não podem ser vendidos) e aumentam o limite do cheque especial em **até 70% do valor** deles. A garantia pode ser liberada quando o saldo estiver positivo.

**Estouro do limite** [proposta]
1. O banco vende os investimentos dados em garantia.
2. Se não bastar, vende os demais, do mais líquido ao menos líquido.
3. Se ainda faltar, é **falência** e o jogo acaba.

A ordem de venda é: garantias, renda fixa, ouro, FIIs, bolsa, cripto, imóveis alugados e, por último, a casa onde mora. Tudo é vendido no mesmo fechamento. Imóveis em venda forçada saem com **20% de desconto** (não existe "venda em andamento"). Se a casa for vendida, o jogador passa a pagar aluguel. Em venda normal, o imóvel também é vendido na hora, com 6% de corretagem.

**Empréstimo pessoal** [das fotos, com ajuste]
- Prazo de 1 a 5 anos, taxa = Selic + spread (*valor inicial* 10 p.p.).
- A soma das parcelas anuais de todas as dívidas não pode passar de **50% do salário**. O valor disponível é calculado como nas fotos: metade do salário anual menos as parcelas atuais.
- Proposta: permitir **quitação antecipada** com desconto dos juros futuros, como na vida real. As fotos não permitem.

**Financiamento imobiliário** [proposta, porque na vida real é assim que se compra casa]
- Entrada mínima de 20%, prazo de até 30 anos, tabela SAC, taxa = Selic + 3 p.p.
- A parcela entra no limite de 30% da renda (regra separada da regra de 50% do empréstimo pessoal).

### 6.9 Investimentos [proposta: produtos brasileiros; as categorias vêm das fotos]

Todos mostram preço, rendimento do último ano, gráfico do histórico e quanto o jogador tem. Vender tem custo e prazo conforme o ativo. O IR é simplificado: 15% sobre o lucro na venda; dividendos e rendimentos de FII são isentos.

| Categoria | Produtos | Comportamento |
|---|---|---|
| Renda fixa | Tesouro Selic, Tesouro IPCA+, CDB | Selic rende a Selic. IPCA+ rende IPCA + 5–6%, com oscilação se vendido antes do prazo. CDB rende 100–110% do CDI e é protegido pelo FGC. |
| Bolsa | 6 a 8 empresas fictícias com nomes próprios (saúde, tecnologia, banco, energia, varejo, agro) | Preço com tendência do setor + ruído + crises. Paga dividendos anuais. Pode cair muito. |
| FIIs | 3 fundos fictícios (logística, shoppings, lajes) | Rende 8–10%/ano de aluguel, oscilação moderada. |
| Imóveis | Econômica, Padrão, Premium, Luxo | Aluguel de 7/6/5/3% a.a.; valorização baixa/média/alta/preservação; crises afetam mais a classe econômica. Venda com 6% de corretagem. **Morar** num imóvel próprio cumpre a necessidade "casa própria" (nesse caso ele não gera aluguel). |
| Cripto | 2 moedas fictícias | Volatilidade extrema: pode multiplicar por 10 ou zerar. |
| Ouro | Ouro | Baixo risco; sobe em crises e com a inflação. |

**Oportunidades** [das fotos]: cartões com aceitar (+) e recusar (✕).
- Anuais, por exemplo o "Hackathon": taxa de inscrição, chance de prêmio, prêmios por colocação.
- "Até ser usada", por exemplo o "Item de colecionador": preço, lucro potencial e prazo de posse.
- O catálogo fica na configuração, com variações por profissão.

### 6.10 Família [decidido: casamento e filhos entram; detalhes são proposta, aceitos pelo Kaique]

- **Relacionamento:** evento aleatório "Conheceu alguém". Aceitando, começa um namoro (+felicidade, gasto pequeno). Depois de 1 a 3 anos dá para propor casamento, com festa opcional: simples (R$ 5 mil) ou grande (R$ 60 mil).
- **Cônjuge:** profissão e salário próprios, sorteados. No casamento, o jogador escolhe o regime, como no Brasil:
  - **Comunhão parcial** (finanças juntas, o padrão brasileiro): soma salários e despesas. O salário do cônjuge conta nos limites de 30% e 50% e na meta. O cônjuge não tem carteira própria: tudo vira um único orçamento do casal.
  - **Separação de bens** (finanças separadas): o cônjuge é só uma contribuição fixa, pagando metade da moradia e das despesas da casa, sem patrimônio simulado. O salário dele não conta nos limites.
- **Divórcio:** a chance anual cresce com estresse financeiro e felicidade baixa.
  - Na comunhão parcial, divide pela metade o que foi adquirido durante o casamento. O motor guarda o patrimônio líquido na data do casamento.
  - Na separação de bens, não divide nada, mas a contribuição do cônjuge acaba.
  - Nos dois casos, o custo de moradia aumenta. Com filhos, o jogador paga pensão (*valor inicial* 20% do salário).
- **Filhos:** decisão anual do jogador depois do casamento, e às vezes surpresa por evento.
  - Custos por faixa: 0–3 anos R$ 900/mês; escola de 4 a 17 anos pública (R$ 300/mês) ou particular (R$ 1.400/mês, à escolha); faculdade de 18 a 22 anos pública (R$ 600) ou particular (R$ 2.000).
  - Saem de casa aos 22. Valores corrigidos pelo IPCA.
- Com 2 ou mais filhos, morar em imóvel econômico custa −5 de felicidade/ano. O plano de saúde cobre os filhos por um custo adicional.
- **Velhice:** eventos aleatórios de filhos que ajudam (se você estiver com pouco dinheiro) ou que pedem ajuda (se você estiver bem).

```
┌ Família ─────────────────────────────┐
│ ❤ Casado com Ana (enfermeira)        │
│    R$ 5.200/mês · finanças: juntas   │
│ 👶 Pedro, 3 anos   creche  R$ 900/mês│
│ 🧒 Júlia, 8 anos   escola  R$ 1.400  │
│ Gasto família/ano: R$ 27.600         │
└──────────────────────────────────────┘
```

### 6.11 Imprevistos e a tela "Imprevistos possíveis" [decidido: a tela existe; o conteúdo é proposta]

O catálogo fica no menu e na aba Eventos. Cada imprevisto mostra **chance por ano, efeito (dinheiro, felicidade, saúde) e o que protege**. Lista inicial:

| Imprevisto | Chance/ano | Efeito | Proteção |
|---|---|---|---|
| Doença | 8% | saúde −10 a −20, R$ 5–30 mil | plano de saúde |
| Acidente | 3% | saúde −25, R$ 20–80 mil | plano de saúde, seguro de vida |
| Batida de carro | 5% (se tiver carro) | R$ 5–40 mil, felicidade −3 | seguro auto |
| Roubo do celular | 6% | R$ 3–6 mil, felicidade −2 | — |
| Conserto na casa | 7% (dono) | R$ 3–20 mil | seguro residencial (parcial) |
| Enchente ou incêndio | 1% | R$ 30–150 mil | seguro residencial |
| Demissão | 5% (varia por profissão e crise) | 3 a 12 meses sem salário, felicidade −10 | reserva de emergência; seguro-desemprego paga uma parte |
| Aumento do aluguel | 10% (inquilino) | aluguel +10 a 20% | — |
| Filho doente | 6% por filho | R$ 2–15 mil, felicidade −3 | plano de saúde |
| Morte na família | 2% | felicidade −15, R$ 5–15 mil | seguro de vida |
| Pet doente | 4% (se tiver pet) | R$ 2–8 mil | — |
| Multa ou processo | 2% | R$ 2–30 mil | — |
| Crise econômica | 8% | bolsa −20 a −40%, imóvel econômico −15%, ouro +10%, demissão mais provável | diversificação |

**Seguros** disponíveis (duram 1 ano, como nas fotos): saúde, auto, residencial e vida. O seguro de vida paga a família em caso de morte e aparece na tela final como "legado deixado". Ele não entra nos rankings.

### 6.12 Economia [proposta]

- **IPCA:** sorteado em torno de 4,5% a.a., com choques ocasionais de 8–12%.
- **Selic:** acompanha o IPCA com um ano de atraso, mais um juro real de 4–7%. Inflação alta faz a Selic subir, o que encarece empréstimos e aumenta o rendimento da renda fixa (texto das fotos).
- **Ciclos:** anos normais, crises (8%) e anos de euforia (8%), afetando todos os ativos de forma coerente.

### 6.13 Fim do jogo [decidido: seguir a vida real; mecânica é proposta, aceita]

- **Independência financeira:** patrimônio investido ≥ 25 × despesas anuais. Não encerra o jogo; libera o botão **"Aposentar"**. A partir daí o salário para e o jogador vive de rendimentos (regra dos 4%) e/ou da venda de ativos.
- **Aposentadoria pelo INSS** [proposta]: aos 65 anos, **todos** recebem, inclusive quem se aposentou cedo. Benefício = média dos salários de contribuição × min(anos contribuídos / 40, 1), limitado ao teto. O motor guarda anos contribuídos e soma dos salários. Quem para cedo recebe proporcionalmente menos.
- **Fim:** morte (por idade ou saúde 0), falência ou esgotamento.
- **Tela final:** idade, anos jogados, patrimônio máximo, idade da independência (se atingida), família, gráfico do patrimônio ao longo da vida e principais acontecimentos.

### 6.14 Rankings (localStorage) [decidido]

Ao terminar, o jogador digita um nome (ou usa o último). São três rankings, top 10 cada:

1. **Por profissão:** anos vividos (com a idade final). Uma aba por carreira, considerando a carreira em que o personagem terminou a vida, mais a aba "Sem formação".
2. **Maior patrimônio já alcançado** (o pico durante a vida, não o final), com profissão e idade.
3. **Independência mais cedo:** menor idade em que atingiu 25×.

Também fica um histórico das últimas partidas.

### 6.15 Tutorial "Como jogar" [proposta]

Um carrossel de cartões curtos, como nas fotos, com números concretos: Objetivo, Felicidade, Saúde, Ciclo do ano, Carreiras e estudo (vestibular, FIES), Salário e educação, Seguros, Inflação e Selic, Banco (conta, cheque especial, cartão), Empréstimo e financiamento, Renda fixa, Ações e dividendos, FIIs, Imóveis, Cripto, Ouro, Família, Imprevistos e Aposentadoria. Aparece na primeira partida e depois fica no menu.

### 6.16 Visual [proposta]

- Estilo inspirado no clima das fotos (cartões claros arredondados sobre fundo urbano escuro, destaque amarelo), mas com paleta, ilustrações e ícones próprios.
- Fundo urbano genérico (gradiente ou ilustração própria).
- Números sempre em fonte grande e tabular. Verde para entrada, vermelho para saída.
- Acessível: contraste AA, alvos de toque ≥ 44px, funciona de 360px até desktop.

## 7. Deixado ao construtor

- Números exatos de balanceamento (todos na configuração). Os valores acima são o ponto de partida.
- Biblioteca de gráficos, de gerenciamento de estado (ex.: Zustand ou useReducer) e de estilos.
- Nomes fictícios de empresas, fundos e moedas.
- Ilustrações e ícones (sem usar as imagens das fotos).
- Ordem de implementação, desde que o motor e os seus testes venham antes das telas.

## 8. Decisões minhas para revisar

Já decididos pelo Kaique depois da revisão: esgotamento com 2 anos seguidos abaixo de 50 encerrando o jogo (1a); aluguel −5 e sem moradia −10 (2b).

1. Início aos 18 (decidido): morar com os pais sem penalidade até 24 e −10/ano a partir dos 25; carro só conta a partir dos 22; vestibular com chance, FIES, estudar e trabalhar com curso 50% mais longo, mudança de carreira permitida; tabela de carreiras da seção 6.1.
2. Salário e despesas fixas lançados na abertura do ano; o ano não tem meses.
3. Cheque especial e rotativo pagam 12 meses de juros se continuarem no fechamento; quitando antes, não pagam.
4. Patrimônio líquido inclui casa e carro; a meta dos 25× usa só o patrimônio que gera renda.
5. Venda forçada no mesmo fechamento, imóveis com 20% de desconto, casa onde mora por último.
6. INSS aos 65 para todos, proporcional aos anos contribuídos (até 40).
7. Regime de bens no casamento: comunhão parcial (juntas) ou separação de bens; pensão de 20% em divórcio com filhos.
8. Influenciador é PJ no Simples (10%); os outros são CLT; aluguel recebido paga 15% de IR.
9. Quitação antecipada de empréstimo permitida (as fotos proíbem).
10. Financiamento imobiliário de até 30 anos, separado do empréstimo pessoal.
11. Influenciador no lugar de "Ator" (o personagem das fotos é um influenciador), com renda variável e chance de viralizar.
12. Seguro de vida e imprevistos de família adicionados à lista.
