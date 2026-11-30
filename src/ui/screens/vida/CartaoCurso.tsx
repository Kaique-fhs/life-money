import { useState } from 'react';
import { BOOTCAMP_CUSTO, CURSOS, FIES_NOTA_MINIMA } from '../../../config/careers';
import { faltaParaBootcamp } from '../../../engine/arvore';
import { courseName } from '../../../engine/careers';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import { incomeOfYear } from '../../../engine/year';
import type { CourseId } from '../../../engine/types';
import { Alerta } from '../../components/Alerta';
import { Botao } from '../../components/Botao';
import { Marcador } from '../../components/Marcador';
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
  const travado = bootcamp ? faltaParaBootcamp(state) : null;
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
        <Alerta>
          {`Atenção: a mensalidade anual de ${formatBRL(mensalidadeAnual)} é maior que a sua renda líquida anual (${formatBRL(renda)}). A conta pode ficar negativa e levar à falência.`}
        </Alerta>
      )}
      {c.anosMeioPeriodo !== null && (
        <Marcador rotulo="Estudar e trabalhar (meio período)" marcado={meioPeriodo} onChange={setMeioPeriodo} />
      )}
      {!partTime && (
        <Alerta>
          Em tempo integral você fica sem renda e sem limite no cheque especial: qualquer imprevisto pode levar à falência.
        </Alerta>
      )}
      {!bootcamp && (
        <Marcador rotulo="Usar FIES" marcado={fies && !semNotaParaFies} desabilitado={semNotaParaFies} onChange={setFies} />
      )}
      {!bootcamp && semNotaParaFies && <p>{`O FIES exige nota do ENEM de ${FIES_NOTA_MINIMA} ou mais.`}</p>}
      {travado && <Alerta>{`🔒 ${travado} O bootcamp vem depois do curso online, em Crescer com cursos extras.`}</Alerta>}
      <div className="acoes">
        <Botao
          disabled={travado !== null}
          onClick={() => dispatch({ type: 'ENROLL_PRIVATE', course, fies: fies && !semNotaParaFies, partTime, pay: forma })}
        >Matricular na particular</Botao>
      </div>
    </div>
  );
}
