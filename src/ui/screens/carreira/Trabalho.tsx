import { CARREIRAS } from '../../../config/careers';
import { careerName, courseName, monthlyGross } from '../../../engine/careers';
import { IDADE_MAIORIDADE } from '../../../config/wellbeing';
import { TEMPO } from '../../../config/tempo';
import { formatBRL } from '../../../engine/money';
import { fixedRng } from '../../../engine/rng';
import type { CareerId, GameState } from '../../../engine/types';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { Aprendizado } from '../vida/Aprendizado';
import { Influenciador } from '../vida/Influenciador';
import { Secao } from '../vida/Secao';

const ORDEM: CareerId[] = ['sem_formacao', 'influenciador', 'professor', 'programador', 'medico'];

const ICONE: Record<CareerId, string> = {
  sem_formacao: '🧰', professor: '📚', medico: '🩺', programador: '💻', influenciador: '📣',
};

// Uma linha com o jeito de cada profissão, para comparar antes de escolher.
const PERFIL: Record<CareerId, string> = {
  sem_formacao: 'Começa já, sem estudar. Paga pouco e quase não cresce.',
  professor: 'Salário estável que cresce devagar.',
  medico: 'O maior salário, depois de 6 anos de curso e residência.',
  programador: 'Cresce rápido nos primeiros anos.',
  influenciador: 'Renda baixa e incerta, mas pode viralizar.',
};

// Mesma fórmula de monthlyGross, com estado hipotético: demanda 1, sem bônus nem penalidades.
function salarioInicial(s: GameState, career: CareerId): number {
  const hipotetico: GameState = {
    ...s,
    demand: 1,
    burnoutPenalty: false,
    health: 100,
    career: { ...s.career, current: career, job: 'full', experience: 0, qualificationBonus: 0, residencyYearsLeft: 0 },
  };
  return monthlyGross(hipotetico, fixedRng([0.5]));
}

const liberada = (s: GameState, id: CareerId) =>
  CARREIRAS[id].requires.length === 0 || CARREIRAS[id].requires.some((r) => s.career.graduated.includes(r));

// Mesma regra de TAKE_JOB: meio período com estudo em meio período ou menor de 18.
const horasDoEmprego = (s: GameState) =>
  s.career.study?.partTime || s.career.pendingStudy?.partTime || s.age < IDADE_MAIORIDADE ? TEMPO.empregoMeio : TEMPO.empregoIntegral;

const requisito = (id: CareerId) => `🔒 ${CARREIRAS[id].requires.map(courseName).join(' ou ')}`;

export function Trabalho({ onVerEstudo }: { onVerEstudo(): void }) {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const { current, job, experience } = state.career;
  const atual = job !== 'none' ? current : null;
  const disponiveis = ORDEM.filter((id) => id !== atual && liberada(state, id));
  const bloqueadas = ORDEM.filter((id) => !liberada(state, id));

  return (
    <>
      <Secao
        titulo="Seu emprego"
        resumo={atual
          ? `${careerName(atual)}${job === 'part' ? ' (meio período)' : ''} · ${experience} ${experience === 1 ? 'ano' : 'anos'} de experiência`
          : 'Você está sem emprego.'}
        regra="Você trabalha em uma profissão por vez. Trocar de emprego zera os anos de experiência."
      >
        {atual && (
          <button type="button" className="btn btn-sec" onClick={() => dispatch({ type: 'QUIT_JOB' })}>Pedir demissão</button>
        )}
      </Secao>

      {atual && (
        <>
          <Aprendizado />
          {atual === 'influenciador' && <Influenciador />}
        </>
      )}

      <Secao
        titulo="Disponíveis agora"
        resumo={atual ? `Trocar de ${careerName(atual)} zera a experiência.` : 'Empregos que você já pode aceitar.'}
      >
        {disponiveis.length > 0 && (
          <ul className="opcoes">
            {disponiveis.map((id) => (
              <Opcao key={id} titulo={`${ICONE[id]} ${careerName(id)}`} fatos={[`${formatBRL(salarioInicial(state, id))}/mês`, `${horasDoEmprego(state)} h/sem`, PERFIL[id]]}>
                <button type="button" className="btn" onClick={() => dispatch({ type: 'TAKE_JOB', career: id })}>
                  {`Aceitar emprego: ${careerName(id)}`}
                </button>
              </Opcao>
            ))}
          </ul>
        )}
      </Secao>

      {bloqueadas.length > 0 && (
        <Secao titulo="Precisam de graduação" resumo="Estude o curso indicado para liberar estas profissões.">
          <ul className="opcoes">
            {bloqueadas.map((id) => (
              <Opcao key={id} titulo={careerName(id)} fatos={[requisito(id), PERFIL[id]]}>
                <button type="button" className="btn btn-sec" onClick={onVerEstudo}>Ver em Estudo</button>
              </Opcao>
            ))}
          </ul>
        </Secao>
      )}
    </>
  );
}
