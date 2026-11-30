import { useState } from 'react';
import { LAZER } from '../../config/lifestyle';
import { careerName, courseName } from '../../engine/careers';
import { INSURANCE_IDS } from '../../engine/insurance';
import { Grade, type ItemMenu } from '../components/Submenu';
import { useGame } from '../GameContext';
import { Carreiras } from './Carreiras';
import { Assinaturas } from './vida/Assinaturas';
import { Familia } from './vida/Familia';
import { Lazer } from './vida/Lazer';
import { Moradia } from './vida/Moradia';
import { EscolhaPagamento, FormaPagamentoProvider } from './vida/pagamento';
import { Seguros } from './vida/Seguros';
import { NOME_CARRO, NOME_TIER } from './vida/textos';
import { Transporte } from './vida/Transporte';

type Assunto = 'carreira' | 'estudo' | 'moradia' | 'familia' | 'transporte' | 'lazer' | 'assinaturas' | 'seguros';

// Assuntos em que dá para pagar algo: mostram a escolha conta/cartão.
const PAGA: Assunto[] = ['carreira', 'estudo', 'transporte', 'lazer', 'assinaturas'];

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function Vida() {
  const { state } = useGame();
  const [aberto, setAberto] = useState<Assunto | null>(null);
  if (!state) return null;

  const { current, job, study, pendingStudy, enem } = state.career;
  const { partner, children } = state.family;
  const h = state.housing;
  const lazeres = state.leisureThisYear.length;
  const assinaturas = Object.values(state.subscriptions).filter(Boolean).length;
  const seguros = INSURANCE_IDS.filter((id) => state.insurance[id]).length;

  const itens: ItemMenu<Assunto>[] = [
    {
      id: 'carreira', icone: '💼', titulo: 'Carreira',
      status: state.retired ? 'Aposentado' : job !== 'none' && current ? careerName(current) : 'Sem emprego',
    },
    {
      id: 'estudo', icone: '🎓', titulo: 'Estudo',
      status: study
        ? `${courseName(study.courseId)} (${study.yearsDone}/${study.yearsTotal})`
        : pendingStudy ? 'Matrícula no próximo ano' : enem.inscrito ? 'Inscrito no ENEM' : 'Sem curso',
    },
    {
      id: 'moradia', icone: '🏠', titulo: 'Moradia',
      status: h.kind === 'pais' ? 'Com os pais' : h.kind === 'aluguel' ? `Aluguel ${NOME_TIER[h.tier]}` : `Casa ${NOME_TIER[h.tier]}`,
    },
    {
      id: 'familia', icone: '👨‍👩‍👧', titulo: 'Família',
      status: [
        partner ? (partner.stage === 'casado' ? 'Casado(a)' : 'Namorando') : 'Solteiro(a)',
        children.length > 0 ? plural(children.length, 'filho', 'filhos') : null,
      ].filter(Boolean).join(' · '),
    },
    { id: 'transporte', icone: '🚗', titulo: 'Transporte', status: state.car ? `Carro ${NOME_CARRO[state.car.tier]}` : 'Transporte público' },
    { id: 'lazer', icone: '🎉', titulo: 'Lazer do ano', status: lazeres === 0 ? 'Nenhum ainda' : `${lazeres} de ${Object.keys(LAZER).length} feitos` },
    { id: 'assinaturas', icone: '📺', titulo: 'Assinaturas', status: assinaturas === 0 ? 'Nenhuma ligada' : plural(assinaturas, 'ligada', 'ligadas') },
    { id: 'seguros', icone: '🛡️', titulo: 'Seguros', status: seguros === 0 ? 'Nenhum contratado' : plural(seguros, 'contratado', 'contratados') },
  ];

  return (
    <FormaPagamentoProvider>
      <Grade rotulo="Vida" itens={itens} aberto={aberto} onAbrir={setAberto}>
        {aberto && PAGA.includes(aberto) && <EscolhaPagamento />}
        {aberto === 'carreira' && <Carreiras foco="trabalho" onVerEstudo={() => setAberto('estudo')} />}
        {aberto === 'estudo' && <Carreiras foco="estudo" />}
        {aberto === 'moradia' && <Moradia />}
        {aberto === 'familia' && <Familia />}
        {aberto === 'transporte' && <Transporte />}
        {aberto === 'lazer' && <Lazer />}
        {aberto === 'assinaturas' && <Assinaturas />}
        {aberto === 'seguros' && <Seguros />}
      </Grade>
    </FormaPagamentoProvider>
  );
}
