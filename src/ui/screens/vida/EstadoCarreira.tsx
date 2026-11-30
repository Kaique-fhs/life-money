import { careerName, courseName } from '../../../engine/careers';
import { useGame } from '../../GameContext';

export function EstadoCarreira() {
  const { state } = useGame();
  if (!state) return null;
  const { study, pendingStudy, pendingVestibular, current, job } = state.career;
  return (
    <div>
      {state.retired && <p><strong>Aposentado</strong></p>}
      <p>{study ? `${study.yearsDone}/${study.yearsTotal} anos de ${courseName(study.courseId)}` : 'Sem curso em andamento'}</p>
      {pendingStudy && <p>{`Matrícula em ${courseName(pendingStudy.courseId)} começa no próximo ano.`}</p>}
      {pendingVestibular && (
        <p>{`Vestibular de ${courseName(pendingVestibular.courseId)} neste ano${pendingVestibular.cursinho ? ' (com cursinho)' : ''}.`}</p>
      )}
      <p>{job !== 'none' && current ? `Trabalhando como ${careerName(current)}${job === 'part' ? ' (meio período)' : ''}` : 'Sem emprego'}</p>
    </div>
  );
}
