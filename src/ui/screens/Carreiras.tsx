import { CARREIRAS, CURSOS } from '../../config/careers';
import { careerName, courseName, monthlyGross } from '../../engine/careers';
import { formatBRL } from '../../engine/money';
import { fixedRng } from '../../engine/rng';
import type { CareerId, CourseId, GameState } from '../../engine/types';
import { Card } from '../components/Card';
import { useGame } from '../GameContext';
import { CartaoCurso } from './vida/CartaoCurso';
import { EstadoCarreira } from './vida/EstadoCarreira';

const ORDEM: CareerId[] = ['sem_formacao', 'professor', 'medico', 'programador', 'influenciador'];
const CURSOS_IDS = Object.keys(CURSOS) as CourseId[];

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

export function Carreiras() {
  const { state, dispatch } = useGame();
  if (!state) return null;
  const { graduated, current, job } = state.career;
  return (
    <div>
      <EstadoCarreira />
      {job !== 'none' && (
        <button type="button" className="btn" onClick={() => dispatch({ type: 'QUIT_JOB' })}>Pedir demissão</button>
      )}
      {ORDEM.map((id) => {
        const c = CARREIRAS[id];
        const cursos = CURSOS_IDS.filter((cid) => CURSOS[cid].carreira === id);
        const liberada = c.requires.length === 0 || c.requires.some((r) => graduated.includes(r));
        const trabalhando = current === id && job !== 'none';
        return (
          <Card key={id} title={careerName(id)}>
            <p>
              {c.requires.length === 0 ? 'Requisito: nenhum' : `Requisito: ${c.requires.map(courseName).join(' ou ')}`}
            </p>
            <p>{`Salário inicial: ${formatBRL(salarioCom(state, id, 0))}/mês`}</p>
            <p>{`Salário estimado em 10 anos: ${formatBRL(salarioCom(state, id, 10))}/mês`}</p>
            {cursos.map((cid) => <CartaoCurso key={cid} course={cid} />)}
            {liberada && !trabalhando && (
              <button type="button" className="btn" onClick={() => dispatch({ type: 'TAKE_JOB', career: id })}>
                {`Aceitar emprego: ${careerName(id)}`}
              </button>
            )}
          </Card>
        );
      })}
    </div>
  );
}
