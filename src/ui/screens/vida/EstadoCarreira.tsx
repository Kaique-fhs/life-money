import { careerName, courseName } from '../../../engine/careers';
import { useGame } from '../../GameContext';

export function EstadoCarreira() {
  const { state } = useGame();
  if (!state) return null;
  const { study, pendingStudy, current, job, enem } = state.career;
  return (
    <div className="fatos estado">
      {state.retired && <span className="fato"><strong>Aposentado</strong></span>}
      <span className="fato">{job !== 'none' && current ? `💼 Trabalhando como ${careerName(current)}${job === 'part' ? ' (meio período)' : ''}` : '💼 Sem emprego'}</span>
      <span className="fato">{study ? `🎓 ${study.yearsDone}/${study.yearsTotal} anos de ${courseName(study.courseId)}` : '🎓 Sem curso em andamento'}</span>
      {pendingStudy && <span className="fato">{`Matrícula em ${courseName(pendingStudy.courseId)} começa no próximo ano.`}</span>}
      {enem.inscrito && <span className="fato">{`📝 Inscrito no ENEM deste ano${enem.inscrito.cursinho ? ' (com cursinho)' : ''}`}</span>}
      {enem.ultimaNota !== null && <span className="fato">{`Última nota do ENEM: ${enem.ultimaNota}`}</span>}
    </div>
  );
}
