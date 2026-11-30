import { useState } from 'react';
import { CARREIRAS, CURSOS } from '../../config/careers';
import { careerName, courseName, monthlyGross } from '../../engine/careers';
import { formatBRL } from '../../engine/money';
import { fixedRng } from '../../engine/rng';
import type { CareerId, CourseId, GameState } from '../../engine/types';
import { loadSeguindo, saveSeguindo } from '../../storage/seguindo';
import { Numeros } from '../components/Numeros';
import { SubAbas } from '../components/Submenu';
import { useGame } from '../GameContext';
import { Aprendizado } from './vida/Aprendizado';
import { CartaoCurso } from './vida/CartaoCurso';
import { EstadoCarreira } from './vida/EstadoCarreira';
import { Influenciador } from './vida/Influenciador';
import { Secao } from './vida/Secao';

const ORDEM: CareerId[] = ['sem_formacao', 'professor', 'medico', 'programador', 'influenciador'];
const CURSOS_IDS = Object.keys(CURSOS) as CourseId[];

const ICONE: Record<CareerId, string> = {
  sem_formacao: '🧰', professor: '📚', medico: '🩺', programador: '💻', influenciador: '📣',
};

// Uma linha com o jeito de cada profissão, para comparar antes de escolher.
const PERFIL: Record<CareerId, string> = {
  sem_formacao: 'Começa já, sem estudar. Paga pouco e quase não cresce.',
  professor: 'Licenciatura de 4 anos. Salário estável que cresce devagar.',
  medico: 'Medicina de 6 anos, vestibular muito difícil e residência. O maior salário.',
  programador: 'Computação (4 anos) ou bootcamp (1 ano). Cresce rápido nos primeiros anos.',
  influenciador: 'Começa sem estudar. Renda baixa e incerta, mas pode viralizar.',
};

type Aba = CareerId | 'todas';

// Mesma fórmula de monthlyGross, com estado hipotético: demanda 1, sem bônus nem penalidades.
function salarioCom(s: GameState, career: CareerId, experience: number): number {
  const hipotetico: GameState = {
    ...s,
    demand: 1,
    burnoutPenalty: false,
    health: 100,
    career: { ...s.career, current: career, job: 'full', experience, qualificationBonus: 0, residencyYearsLeft: 0 },
  };
  return monthlyGross(hipotetico, fixedRng([0.5]));
}

const cursosDe = (id: CareerId) => CURSOS_IDS.filter((cid) => CURSOS[cid].carreira === id);
const liberada = (s: GameState, id: CareerId) =>
  CARREIRAS[id].requires.length === 0 || CARREIRAS[id].requires.some((r) => s.career.graduated.includes(r));

// Profissões que o jogo já liga a você: o emprego atual e a do curso em andamento ou marcado.
function automaticas(s: GameState): CareerId[] {
  const { current, job, study, pendingStudy, pendingVestibular } = s.career;
  const ids: CareerId[] = [];
  if (current && job !== 'none') ids.push(current);
  for (const c of [study?.courseId, pendingStudy?.courseId, pendingVestibular?.courseId]) {
    if (c) ids.push(CURSOS[c].carreira);
  }
  return ids;
}

function Salarios({ state, id }: { state: GameState; id: CareerId }) {
  return (
    <Numeros
      itens={[
        { rotulo: 'Salário inicial', valor: <span className="num">{`${formatBRL(salarioCom(state, id, 0))}/mês`}</span> },
        { rotulo: 'Em 10 anos (estimado)', valor: <span className="num">{`${formatBRL(salarioCom(state, id, 10))}/mês`}</span> },
      ]}
    />
  );
}

const requisito = (id: CareerId) =>
  CARREIRAS[id].requires.length === 0 ? 'Requisito: nenhum' : `Requisito: ${CARREIRAS[id].requires.map(courseName).join(' ou ')}`;

export function Carreiras() {
  const { state, dispatch } = useGame();
  const [escolhidas, setEscolhidas] = useState<CareerId[]>(loadSeguindo);
  const [aba, setAba] = useState<Aba | null>(null);
  if (!state) return null;

  const auto = automaticas(state);
  const seguindo = ORDEM.filter((id) => auto.includes(id) || escolhidas.includes(id));
  const { current, job } = state.career;
  const atual = job !== 'none' ? current : null;
  const ativa: Aba = aba && (aba === 'todas' || seguindo.includes(aba)) ? aba
    : atual ?? seguindo[0] ?? 'todas';

  const mudar = (ids: CareerId[]) => {
    setEscolhidas(ids);
    saveSeguindo(ids);
  };
  const seguir = (id: CareerId) => {
    if (!escolhidas.includes(id)) mudar([...escolhidas, id]);
    setAba(id);
  };
  const deixar = (id: CareerId) => {
    mudar(escolhidas.filter((e) => e !== id));
    setAba(null);
  };

  const abas = [
    ...seguindo.map((id) => ({ id: id as Aba, titulo: `${ICONE[id]} ${careerName(id)}${id === atual ? ' · atual' : ''}` })),
    { id: 'todas' as Aba, titulo: seguindo.length === 0 ? 'Escolher profissão' : '+ Outras profissões' },
  ];

  return (
    <div>
      <Secao
        titulo="Sua situação"
        resumo="Escolha as profissões que quer seguir. Você trabalha em uma por vez e pode estudar para outra ao mesmo tempo."
        regra="Cursos públicos exigem vestibular (o cursinho aumenta a chance); cursos particulares cobram mensalidade, com FIES opcional. Estudar e trabalhar em meio período alonga o curso e paga meio salário mínimo. Trocar de emprego zera os anos de experiência."
      >
        <EstadoCarreira />
        {job !== 'none' && (
          <button type="button" className="btn btn-sec" onClick={() => dispatch({ type: 'QUIT_JOB' })}>Pedir demissão</button>
        )}
      </Secao>
      <SubAbas rotulo="Profissões" itens={abas} ativo={ativa} onChange={setAba}>
        {ativa === 'todas'
          ? <Todas state={state} seguindo={seguindo} atual={atual} onSeguir={seguir} />
          : (
            <Profissao
              id={ativa}
              atual={atual}
              podeDeixar={!auto.includes(ativa)}
              onDeixar={() => deixar(ativa)}
            />
          )}
      </SubAbas>
    </div>
  );
}

// Visão geral: um cartão curto por profissão, para comparar e escolher qual seguir.
function Todas({ state, seguindo, atual, onSeguir }: {
  state: GameState; seguindo: CareerId[]; atual: CareerId | null; onSeguir(id: CareerId): void;
}) {
  return (
    <>
      <ul className="grade-cartoes perfis">
        {ORDEM.map((id) => (
          <li key={id} className="card perfil" aria-label={careerName(id)}>
            <h3><span aria-hidden="true">{ICONE[id]}</span> {careerName(id)}</h3>
            <p>{PERFIL[id]}</p>
            <div className="fatos">
              <span className="fato">{requisito(id)}</span>
              {id === atual && <span className="fato fato-ok">Seu emprego atual</span>}
              {id !== atual && liberada(state, id) && <span className="fato fato-ok">Liberada</span>}
            </div>
            <Salarios state={state} id={id} />
            <button type="button" className={seguindo.includes(id) ? 'btn btn-sec' : 'btn'} onClick={() => onSeguir(id)}>
              {seguindo.includes(id) ? `Ver ${careerName(id)}` : `Seguir ${careerName(id)}`}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

// Uma profissão escolhida: como entrar, trabalhar nela e crescer.
function Profissao({ id, atual, podeDeixar, onDeixar }: {
  id: CareerId; atual: CareerId | null; podeDeixar: boolean; onDeixar(): void;
}) {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const aqui = atual === id;
  const aberta = liberada(state, id);
  const cursos = cursosDe(id);
  const formado = cursos.filter((c) => state.career.graduated.includes(c));
  return (
    <>
      <Secao titulo={careerName(id)} resumo={PERFIL[id]} regra={requisito(id)}>
        <Salarios state={state} id={id} />
      </Secao>

      {cursos.length > 0 && (
        <Secao
          titulo="1. Formação"
          resumo={formado.length > 0 ? `Você já é formado em ${formado.map(courseName).join(' e ')}.` : 'Escolha um curso para liberar esta profissão.'}
        >
          {formado.length === 0 && cursos.map((cid) => <CartaoCurso key={cid} course={cid} />)}
        </Secao>
      )}

      <Secao
        titulo={cursos.length > 0 ? '2. Trabalhar' : 'Trabalhar'}
        resumo={aqui
          ? `Seu emprego atual${state.career.job === 'part' ? ' (meio período)' : ''}, com ${state.career.experience} ${state.career.experience === 1 ? 'ano' : 'anos'} de experiência.`
          : !aberta ? 'Termine a formação para poder trabalhar aqui.'
            : atual ? `Trocar de ${careerName(atual)} para ${careerName(id)} zera a experiência.`
              : 'Você pode começar a trabalhar aqui agora.'}
      >
        {aberta && !aqui && (
          <button type="button" className="btn" onClick={() => dispatch({ type: 'TAKE_JOB', career: id })}>
            {`Aceitar emprego: ${careerName(id)}`}
          </button>
        )}
      </Secao>

      {aqui ? (
        <>
          <Aprendizado />
          {id === 'influenciador' && <Influenciador />}
        </>
      ) : (
        <Secao
          titulo={cursos.length > 0 ? '3. Crescer' : 'Crescer'}
          resumo={id === 'influenciador'
            ? 'Trabalhando aqui, você compra equipamento para viralizar e faz cursos que aumentam a renda.'
            : 'Trabalhando aqui, os anos de experiência e cursos como pós e MBA aumentam o salário.'}
        />
      )}

      {podeDeixar && (
        <button type="button" className="btn btn-sec" onClick={onDeixar}>{`Deixar de seguir ${careerName(id)}`}</button>
      )}
    </>
  );
}
