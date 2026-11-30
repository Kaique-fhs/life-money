import { useState } from 'react';
import { BOOTCAMP_CUSTO, CURSINHO_BONUS, CURSINHO_CUSTO, CURSOS } from '../../../config/careers';
import { courseName, vestibularChance } from '../../../engine/careers';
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
  const [cursinho, setCursinho] = useState(false);
  // Meio período é o padrão quando o curso permite: em tempo integral não há renda.
  const [meioPeriodo, setMeioPeriodo] = useState(c.anosMeioPeriodo !== null);
  const [fies, setFies] = useState(false);
  if (!state) return null;
  const bootcamp = course === 'bootcamp';
  const mensalidadeAnual = price(c.mensalidade * 12, state);
  const renda = incomeOfYear(state);
  const partTime = meioPeriodo && c.anosMeioPeriodo !== null;
  const anos = partTime && c.anosMeioPeriodo !== null ? c.anosMeioPeriodo : c.anos;
  return (
    <div className="curso">
      <p className="curso-titulo">
        {bootcamp
          ? `${courseName(course)} · ${anos} ano · ${formatBRL(price(BOOTCAMP_CUSTO, state))} à vista`
          : `${courseName(course)} · ${anos} anos · particular ${formatBRL(price(c.mensalidade, state))}/mês · vestibular ${Math.round(vestibularChance(course, cursinho) * 100)}% de chance`}
      </p>
      {!bootcamp && (
        <p>{`Mensalidade anual: ${formatBRL(mensalidadeAnual)} (sem FIES, sai da conta todo ano do curso).`}</p>
      )}
      {!bootcamp && !fies && mensalidadeAnual > renda && (
        <p role="status" className="alerta">
          {`Atenção: a mensalidade anual de ${formatBRL(mensalidadeAnual)} é maior que a sua renda líquida anual (${formatBRL(renda)}). A conta pode ficar negativa e levar à falência.`}
        </p>
      )}
      {!bootcamp && (
        <label>
          <input type="checkbox" checked={cursinho} onChange={(e) => setCursinho(e.target.checked)} />
          {` Cursinho (${formatBRL(price(CURSINHO_CUSTO, state))}, +${Math.round(CURSINHO_BONUS * 100)}% de chance)`}
        </label>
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
          <input type="checkbox" checked={fies} onChange={(e) => setFies(e.target.checked)} />
          {' Usar FIES'}
        </label>
      )}
      <div className="acoes">
        {!bootcamp && (
          <button
            type="button"
            className="btn"
            onClick={() => dispatch({ type: 'TAKE_VESTIBULAR', course, cursinho, partTime, pay: forma })}
          >Prestar vestibular</button>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => dispatch({ type: 'ENROLL_PRIVATE', course, fies, partTime, pay: forma })}
        >Matricular na particular</button>
      </div>
    </div>
  );
}
