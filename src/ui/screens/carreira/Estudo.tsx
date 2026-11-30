import { useState } from 'react';
import { TEMPO } from '../../../config/tempo';
import { CURSINHO_CUSTO, CURSOS, ENEM_PREPARO_MAX, SISU_CORTE } from '../../../config/careers';
import { courseName } from '../../../engine/careers';
import { chanceSisu, notaMediaEsperada } from '../../../engine/enem';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { CourseId, CursoSisu } from '../../../engine/types';
import { Alerta } from '../../components/Alerta';
import { Botao } from '../../components/Botao';
import { Campo } from '../../components/Campo';
import { Marcador } from '../../components/Marcador';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { CartaoCurso } from '../vida/CartaoCurso';
import { Secao } from '../vida/Secao';
import { useFormaPagamento } from '../vida/pagamento';

const CURSOS_SISU: CursoSisu[] = ['licenciatura', 'computacao', 'medicina'];
const TODOS: CourseId[] = ['licenciatura', 'computacao', 'medicina', 'bootcamp'];

export function Estudo() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  const [cursinho, setCursinho] = useState(false);
  const [primeira, setPrimeira] = useState<CursoSisu>('licenciatura');
  const [segunda, setSegunda] = useState<CursoSisu | ''>('');
  const [meioPeriodo, setMeioPeriodo] = useState(true);
  if (!state) return null;

  const { enem, study, pendingStudy } = state.career;
  const nota = enem.ultimaNota;
  const preparoEfetivo = cursinho ? Math.min(enem.preparo + 1, ENEM_PREPARO_MAX) : enem.preparo;
  const ocupado = study !== null || pendingStudy !== null;
  const mesmaOpcao = segunda === primeira;
  const opcoesEscolhidas = segunda ? [primeira, segunda] : [primeira];
  const semMeioPeriodo = opcoesEscolhidas.filter((c) => CURSOS[c].anosMeioPeriodo === null);
  const preparoMaximo = enem.preparo >= ENEM_PREPARO_MAX;
  const motivoOcupado = study !== null
    ? 'Você já tem um curso em andamento.'
    : pendingStudy !== null ? 'Você já tem matrícula para o próximo ano.' : null;
  // O motor registra o resultado no log; só vale o do ano em que a inscrição foi feita.
  const resultado = enem.sisuNoAno
    ? [...state.log].reverse().find((e) => e.text.startsWith('SiSU:'))?.text ?? null
    : null;

  return (
    <>
      <Secao
        icone="🎓"
        titulo="Seu preparo"
        resumo={study
          ? `Cursando ${courseName(study.courseId)}: ${study.yearsDone}/${study.yearsTotal} anos.`
          : `Preparo para o ENEM: ${enem.preparo}/${ENEM_PREPARO_MAX}.`}
        regra="Só o ano feito com cursinho soma 1 ano de preparo (até 3), e ele já vale na prova daquele ano. O preparo não cai e aumenta a nota média esperada."
      />

      <Secao
        icone="📝"
        titulo="1. ENEM deste ano"
        resumo={enem.inscrito
          ? `Você está inscrito${enem.inscrito.cursinho ? ' (com cursinho)' : ''}. A prova sai ao virar o ano.`
          : 'A prova acontece uma vez por ano e dá a nota que vale no SiSU.'}
        regra="A nota vai de 0 a 1000 e varia em torno da média esperada, que cresce com o preparo."
      >
        {!enem.inscrito && (
          <>
            <Marcador rotulo="Fazer cursinho" marcado={cursinho} onChange={setCursinho} />
            <p>
              {preparoMaximo
                ? `Cursinho: ${formatBRL(price(CURSINHO_CUSTO, state))}. Preparo no máximo: o cursinho não aumenta mais a nota. `
                : `Cursinho: ${formatBRL(price(CURSINHO_CUSTO, state))}, soma 1 ponto de preparo. `}
              <span className="fato">{`+${TEMPO.cursinho} h/sem`}</span>
            </p>
            <p>{`Nota média esperada: ${notaMediaEsperada(preparoEfetivo)}`}</p>
            <Botao
              disabled={ocupado}
              onClick={() => dispatch({ type: 'TAKE_ENEM', cursinho, pay: forma })}
            >Inscrever no ENEM</Botao>
            {motivoOcupado && <p role="status">{motivoOcupado}</p>}
          </>
        )}
      </Secao>

      <Secao
        icone="🏛️"
        titulo="2. SiSU (universidade pública)"
        resumo={nota === null ? 'Faça o ENEM para ter uma nota.' : `Sua nota: ${nota}`}
        regra="O corte de cada curso varia um pouco a cada ano. Com duas opções, vale a primeira em que a nota passar. Só uma inscrição por ano."
      >
        {nota !== null && (
          <>
            <ul className="opcoes">
              {CURSOS_SISU.map((c) => (
                <Opcao key={c} titulo={courseName(c)} fatos={[`corte ~${SISU_CORTE[c]}`, `chance ${Math.round(chanceSisu(nota, c) * 100)}%`]} />
              ))}
            </ul>
            <div className="campos">
              <Campo rotulo="1ª opção">
                {(id) => (
                  <select id={id} value={primeira} onChange={(e) => setPrimeira(e.target.value as CursoSisu)}>
                    {CURSOS_SISU.map((c) => <option key={c} value={c}>{courseName(c)}</option>)}
                  </select>
                )}
              </Campo>
              <Campo rotulo="2ª opção">
                {(id) => (
                  <select id={id} value={segunda} onChange={(e) => setSegunda(e.target.value as CursoSisu | '')}>
                    <option value="">Nenhuma</option>
                    {CURSOS_SISU.map((c) => <option key={c} value={c}>{courseName(c)}</option>)}
                  </select>
                )}
              </Campo>
            </div>
            <Marcador rotulo="Estudar e trabalhar (meio período)" marcado={meioPeriodo} onChange={setMeioPeriodo} />
            {meioPeriodo && semMeioPeriodo.length > 0 && (
              <Alerta>
                {`${semMeioPeriodo.map(courseName).join(' e ')} não permite estudar e trabalhar: nela o curso é em tempo integral.`}
              </Alerta>
            )}
            {!meioPeriodo && (
              <Alerta>
                Em tempo integral você fica sem renda e sem limite no cheque especial: qualquer imprevisto pode levar à falência.
              </Alerta>
            )}
            {mesmaOpcao && <Alerta>Escolha cursos diferentes.</Alerta>}
            <Botao
              disabled={ocupado || enem.sisuNoAno || mesmaOpcao}
              onClick={() => dispatch({ type: 'APPLY_SISU', primeira, segunda: segunda || null, partTime: meioPeriodo })}
            >Inscrever no SiSU</Botao>
            {motivoOcupado && <p role="status">{motivoOcupado}</p>}
            {enem.sisuNoAno && <p>SiSU já feito neste ano.</p>}
            {resultado && <p role="status">{resultado}</p>}
          </>
        )}
      </Secao>

      <Secao
        icone="🏫"
        titulo="Outras formas"
        resumo="Cursos particulares cobram mensalidade, com FIES opcional. O bootcamp é rápido e à vista."
        regra="O FIES financia a mensalidade, mas exige nota do ENEM de 450 ou mais em alguma prova. Estudar e trabalhar em meio período alonga o curso e paga meio salário mínimo."
      >
        {TODOS.map((c) => <CartaoCurso key={c} course={c} />)}
      </Secao>
    </>
  );
}
