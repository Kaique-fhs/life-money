import { useState } from 'react';
import { BOOTCAMP_CUSTO, CURSOS, FIES_NOTA_MINIMA } from '../../../config/careers';
import { courseName } from '../../../engine/careers';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import { incomeOfYear } from '../../../engine/year';
import type { CourseId } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { useFormaPagamento } from './pagamento';

export function CartaoCurso({ course }: { course: CourseId }) {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  const c = CURSOS[course];
  // Meio período é o padrão quando o curso permite: em tempo integral não há renda.
  const [meioPeriodo, setMeioPeriodo] = useState(c.anosMeioPeriodo !== null);
  const [fies, setFies] = useState(false);
  if (!state) return null;
  const bootcamp = course === 'bootcamp';
  const mensalidadeAnual = price(c.mensalidade * 12, state);
  const renda = incomeOfYear(state);
  const semNotaParaFies = (state.career.enem.melhorNota ?? 0) < FIES_NOTA_MINIMA;
  const partTime = meioPeriodo && c.anosMeioPeriodo !== null;
  const anos = partTime && c.anosMeioPeriodo !== null ? c.anosMeioPeriodo : c.anos;
  return (
    <div className="curso">
      <p className="curso-titulo">
        {bootcamp
          ? `${courseName(course)} · ${anos} ano · ${formatBRL(price(BOOTCAMP_CUSTO, state))} à vista`
          : `${courseName(course)} · ${anos} anos · particular ${formatBRL(price(c.mensalidade, state))}/mês`}
      </p>
      {!bootcamp && (
        <p>{`Mensalidade anual: ${formatBRL(mensalidadeAnual)} (sem FIES, sai da conta todo ano do curso).`}</p>
      )}
      {!bootcamp && !(fies && !semNotaParaFies) && mensalidadeAnual > renda && (
        <p role="status" className="alerta">
          {`Atenção: a mensalidade anual de ${formatBRL(mensalidadeAnual)} é maior que a sua renda líquida anual (${formatBRL(renda)}). A conta pode ficar negativa e levar à falência.`}
        </p>
      )}
      {c.anosMeioPeriodo !== null && (
        <label>
          <input type="checkbox" checked={meioPeriodo} onChange={(e) => setMeioPeriodo(e.target.checked)} />
          {' Estudar e trabalhar (meio período)'}
        </label>
      )}
      {!partTime && (
        <p role="status" className="alerta">
          Em tempo integral você fica sem renda e sem limite no cheque especial: qualquer imprevisto pode levar à falência.
        </p>
      )}
      {!bootcamp && (
        <label>
          <input type="checkbox" checked={fies && !semNotaParaFies} disabled={semNotaParaFies} onChange={(e) => setFies(e.target.checked)} />
          {' Usar FIES'}
        </label>
      )}
      {!bootcamp && semNotaParaFies && <p>{`O FIES exige nota do ENEM de ${FIES_NOTA_MINIMA} ou mais.`}</p>}
      <div className="acoes">
        <button
          type="button"
          className="btn"
          onClick={() => dispatch({ type: 'ENROLL_PRIVATE', course, fies: fies && !semNotaParaFies, partTime, pay: forma })}
        >Matricular na particular</button>
      </div>
    </div>
  );
}
