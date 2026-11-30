import { useState } from 'react';
import { CHEQUE_ESPECIAL_JUROS_MES, CHEQUE_ESPECIAL_LIMITE_FRACAO, EMPRESTIMO, FINANCIAMENTO, ROTATIVO_JUROS_MES } from '../../config/bank';
import { BOOTCAMP_CUSTO, CURSINHO_CUSTO, FIES_ANOS, FIES_JUROS, FIES_NOTA_MINIMA, NOMES_CARREIRA, RESIDENCIA_ANOS } from '../../config/careers';
import { IPCA_INICIAL, MESES_RENDA_CLT, SALARIO_MINIMO, SELIC_INICIAL } from '../../config/economy';
import { MAX_IMPREVISTOS_ANO, SEGURO_DESEMPREGO } from '../../config/events';
import { CDB_PERCENTUAL_CDI, CRIPTO, IMOVEL_ALUGUEL, IR_INVESTIMENTO, OURO } from '../../config/investments';
import { SEGUROS } from '../../config/insurance';
import { CUSTO_VIDA_PAIS_FRACAO_RENDA } from '../../config/lifestyle';
import { IDADE_INSS, META_INDEPENDENCIA, RETIRADA_SEGURA } from '../../config/retirement';
import { ALUGUEL, CASAMENTO_FELICIDADE, FELICIDADE_MAX, FELICIDADE_MIN, FELICIDADE_MINIMA_ANO, IDADE_CARRO, IDADE_INICIAL, IDADE_PAIS_PENALIDADE, NASCIMENTO_FELICIDADE, SAUDE_MAX, SEM_CARRO, SEM_LAZER, SEM_MORADIA } from '../../config/wellbeing';
import { compound, formatBRL, formatPct } from '../../engine/money';
import { Modal } from '../components/Modal';
import '../tutorial.css';

interface Cartao { titulo: string; frases: string[] }

const NOMES_SEGUROS = Object.values(SEGUROS).map((s) => s.nome.toLowerCase());

const CARTOES: Cartao[] = [
  { titulo: 'Objetivo', frases: [
    `Você começa aos ${IDADE_INICIAL} anos e vive o quanto aguentar, ano a ano.`,
    `A meta é a independência financeira: investir até ter ${META_INDEPENDENCIA} vezes as despesas anuais que você terá aposentado.`,
    'Cada decisão de dinheiro mexe com a sua felicidade e com a sua saúde.',
  ] },
  { titulo: 'Felicidade', frases: [
    `A felicidade vai de ${FELICIDADE_MIN} a ${FELICIDADE_MAX}. Ao fechar o ano, ela precisa estar no mínimo de ${FELICIDADE_MINIMA_ANO}; anos seguidos abaixo disso encerram o jogo.`,
    `Sem carro a partir dos ${IDADE_CARRO} anos, você perde ${Math.abs(SEM_CARRO)} pontos por ano; morando de aluguel, ${Math.abs(ALUGUEL)}; morando com os pais a partir dos ${IDADE_PAIS_PENALIDADE} anos, ${Math.abs(SEM_MORADIA)}; e sem lazer no ano, ${Math.abs(SEM_LAZER)}.`,
    'Lazer, assinaturas, casa própria e família ajudam a subir.',
  ] },
  { titulo: 'Saúde', frases: [
    `A saúde vai de 0 a ${SAUDE_MAX} e cai com a idade, com doenças e com acidentes.`,
    'Academia e lazer ajudam a conservá-la; saúde baixa reduz o seu salário.',
    'A partir de certa idade, cada ano traz o risco de morte, que cresce com o tempo.',
  ] },
  { titulo: 'Ciclo do ano', frases: [
    'No começo do ano entram o salário e as despesas fixas. Você decide o que fazer e avança o ano.',
    'No fechamento, os investimentos rendem, os juros das dívidas são cobrados e a idade avança.',
    `Até ${MAX_IMPREVISTOS_ANO} imprevistos podem acontecer por ano.`,
  ] },
  { titulo: 'Carreiras e estudo', frases: [
    `Há carreiras como ${NOMES_CARREIRA.professor}, ${NOMES_CARREIRA.medico} e ${NOMES_CARREIRA.programador}; cada uma pede um curso.`,
    `Cursos públicos pedem o ENEM: sua nota depende do preparo, e o cursinho (${formatBRL(CURSINHO_CUSTO)}) soma um ponto de preparo. Com a nota, você se inscreve no SiSU com até duas opções de curso; o corte muda a cada ano.`,
    `Cursos particulares cobram mensalidade e podem ser financiados pelo FIES, a ${formatPct(FIES_JUROS)} ao ano em ${FIES_ANOS} anos, para quem tirou ${FIES_NOTA_MINIMA} ou mais no ENEM.`,
    `O bootcamp de programação custa ${formatBRL(BOOTCAMP_CUSTO)} à vista, e a residência médica dura ${RESIDENCIA_ANOS} anos.`,
    'Em tempo integral você fica sem renda e sem limite no cheque especial: qualquer imprevisto pode levar à falência. Estudar e trabalhar (meio período) é mais seguro.',
  ] },
  { titulo: 'Salário e educação', frases: [
    `O salário mínimo inicial é de ${formatBRL(SALARIO_MINIMO)} por mês, e quem tem carteira recebe ${MESES_RENDA_CLT} salários por ano, com o 13º.`,
    'Estudar e trabalhar ao mesmo tempo é possível, mas o curso fica mais longo.',
    'Pós, MBA e cursos online aumentam o salário da carreira.',
  ] },
  { titulo: 'Seguros', frases: [
    `Há ${NOMES_SEGUROS.length} seguros: ${NOMES_SEGUROS.slice(0, -1).join(', ')} e ${NOMES_SEGUROS[NOMES_SEGUROS.length - 1]}.`,
    'Eles custam todo ano, mas reduzem ou cobrem as perdas dos imprevistos.',
    'Vale contratar o que protege aquilo que você tem.',
  ] },
  { titulo: 'Inflação e Selic', frases: [
    `A inflação (IPCA) começa em ${formatPct(IPCA_INICIAL)} ao ano e a Selic em ${formatPct(SELIC_INICIAL)}. Os dois mudam a cada ano.`,
    'Os preços sobem com a inflação; dinheiro parado perde poder de compra.',
    'Uma Selic alta paga bem na renda fixa, mas encarece o crédito.',
  ] },
  { titulo: 'Banco', frases: [
    `Se o saldo ficar negativo, entra o cheque especial, com limite de ${formatPct(CHEQUE_ESPECIAL_LIMITE_FRACAO)} da renda mensal e juros de ${formatPct(CHEQUE_ESPECIAL_JUROS_MES)} ao mês, ou ${formatPct(compound(CHEQUE_ESPECIAL_JUROS_MES, 12))} ao ano.`,
    `O cartão tem fatura; o que não for pago vira rotativo, com ${formatPct(ROTATIVO_JUROS_MES)} ao mês.`,
    'Quite antes do fechamento do ano e você foge dos juros.',
  ] },
  { titulo: 'Empréstimo e financiamento', frases: [
    `O empréstimo pessoal dura de ${EMPRESTIMO.anosMin} a ${EMPRESTIMO.anosMax} anos e a parcela pode ocupar até ${formatPct(EMPRESTIMO.fracaoRendaMax)} da renda.`,
    `O financiamento da casa pede entrada de ${formatPct(FINANCIAMENTO.entradaMin)} e vai até ${FINANCIAMENTO.anosMax} anos, com parcela de até ${formatPct(FINANCIAMENTO.fracaoRendaMax)} da renda.`,
    'Você pode quitar antes do prazo.',
  ] },
  { titulo: 'Renda fixa', frases: [
    'Tesouro Selic, Tesouro IPCA+ e CDB são os investimentos mais calmos.',
    `O CDB paga ${formatPct(CDB_PERCENTUAL_CDI)} do CDI, e o Tesouro IPCA+ acompanha a inflação mais um juro fixo.`,
    `Sobre o lucro, na venda, o imposto de renda é de ${formatPct(IR_INVESTIMENTO)}.`,
  ] },
  { titulo: 'Ações e dividendos', frases: [
    'Cada empresa tem setor, tendência e oscilação próprios.',
    'Algumas pagam dividendos todo ano, outras apostam no crescimento.',
    'Em crise de mercado, as ações caem bastante; em euforia, sobem.',
  ] },
  { titulo: 'FIIs', frases: [
    'Fundos imobiliários pagam aluguel todo ano e têm preço de cota que oscila.',
    'Espalhar entre vários fundos reduz o risco de um só.',
    `O imposto sobre o lucro na venda é de ${formatPct(IR_INVESTIMENTO)}.`,
  ] },
  { titulo: 'Imóveis', frases: [
    `Imóvel para alugar rende de ${formatPct(Math.min(...Object.values(IMOVEL_ALUGUEL)))} a ${formatPct(Math.max(...Object.values(IMOVEL_ALUGUEL)))} do valor ao ano, conforme o padrão.`,
    'Os imóveis valorizam com a inflação, mas caem na crise e demoram para vender.',
    'Comprar e vender tem corretagem, e a venda forçada tem desconto.',
  ] },
  { titulo: 'Cripto', frases: [
    'Criptomoedas são o investimento mais arriscado do jogo.',
    `Todo ano há ${formatPct(CRIPTO.chanceDez)} de chance de valorizar muitas vezes e ${formatPct(CRIPTO.chanceZera)} de perder quase tudo.`,
    'Coloque só o que você pode perder.',
  ] },
  { titulo: 'Ouro', frases: [
    'O ouro acompanha a inflação e não paga rendimento.',
    `Na crise ele ganha um bônus de ${formatPct(OURO.bonusCrise)}, e por isso protege a carteira.`,
    'Serve para equilibrar a carteira, não para enriquecer.',
  ] },
  { titulo: 'Família', frases: [
    `Namoro, casamento e filhos dão felicidade: o casamento dá ${CASAMENTO_FELICIDADE} pontos e cada nascimento dá ${NASCIMENTO_FELICIDADE}.`,
    'Também aumentam as despesas, e filhos exigem lazer e moradia maior.',
    `Morar com os pais não tem aluguel: você contribui com ${formatPct(CUSTO_VIDA_PAIS_FRACAO_RENDA)} da renda. Até os ${IDADE_PAIS_PENALIDADE - 1} anos não tira felicidade; a partir dos ${IDADE_PAIS_PENALIDADE} anos, perde ${Math.abs(SEM_MORADIA)} pontos por ano.`,
  ] },
  { titulo: 'Imprevistos', frases: [
    'Doença, batida de carro, enchente, demissão e outros sustos custam dinheiro, saúde ou felicidade.',
    `Quem é demitido de emprego em tempo integral recebe o seguro-desemprego: ${SEGURO_DESEMPREGO.meses} meses de ${formatPct(SEGURO_DESEMPREGO.fracao)} do salário, até ${formatBRL(SEGURO_DESEMPREGO.teto)} por mês.`,
    'A lista completa fica em Imprevistos possíveis, no menu.',
  ] },
  { titulo: 'Aposentadoria', frases: [
    `Você alcança a independência quando os investimentos chegam a ${META_INDEPENDENCIA} vezes as despesas anuais que você terá aposentado, ou seja, uma retirada segura de ${formatPct(RETIRADA_SEGURA)} ao ano.`,
    `O INSS começa aos ${IDADE_INSS} anos, proporcional ao tempo de contribuição.`,
    'Quem se aposenta passa a viver dos investimentos.',
  ] },
];

export function ComoJogar({ onClose }: { onClose(): void }) {
  const [i, setI] = useState(0);
  const cartao = CARTOES[i];
  const primeiro = i === 0;
  const ultimo = i === CARTOES.length - 1;

  return (
    <Modal title="Como jogar" onClose={onClose}>
      <div className="tutorial" aria-live="polite">
        <div className="tutorial-cartao">
          <h3>{cartao.titulo}</h3>
          {cartao.frases.map(f => <p key={f}>{f}</p>)}
        </div>
        <p className="tutorial-indicador">{`${i + 1} de ${CARTOES.length}`}</p>
      </div>
      <div className="tutorial-nav">
        {/* aria-disabled em vez de disabled: o botão focado na ponta não perde o foco. */}
        <button type="button" className="btn" aria-disabled={primeiro} onClick={() => { if (!primeiro) setI(i - 1); }}>Anterior</button>
        <button type="button" className="btn" aria-disabled={ultimo} onClick={() => { if (!ultimo) setI(i + 1); }}>Próximo</button>
      </div>
    </Modal>
  );
}
