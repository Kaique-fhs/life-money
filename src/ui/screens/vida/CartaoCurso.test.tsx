import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CURSOS } from '../../../config/careers';
import { brl } from '../../../engine/money';
import { startGame } from '../../../engine/year';
import { useGame } from '../../GameContext';
import { renderWithGame } from '../../testUtils';
import { CartaoCurso } from './CartaoCurso';

const AVISO = /Em tempo integral você fica sem renda e sem limite no cheque especial/;

function Matricula() {
  const { state } = useGame();
  const p = state?.career.pendingStudy;
  return <p>{p ? `matrícula marcada, meio período: ${p.partTime ? 'sim' : 'não'}` : 'sem matrícula'}</p>;
}

const comSaldo = () => ({ ...startGame('Ana', '👩', 1), cash: brl(10000) });

it('curso que permite meio período começa em estudar e trabalhar, sem o aviso', () => {
  renderWithGame(<CartaoCurso course="licenciatura" />, comSaldo());
  expect(screen.getByRole('checkbox', { name: /Estudar e trabalhar \(meio período\)/ })).toBeChecked();
  expect(screen.getByText(new RegExp(`Licenciatura · ${CURSOS.licenciatura.anosMeioPeriodo} anos`))).toBeInTheDocument();
  expect(screen.queryByText(AVISO)).not.toBeInTheDocument();
});

it('a matrícula vai em meio período por padrão', async () => {
  renderWithGame(<><CartaoCurso course="licenciatura" /><Matricula /></>, comSaldo());
  await userEvent.click(screen.getByRole('button', { name: 'Matricular na particular' }));
  expect(screen.getByText('matrícula marcada, meio período: sim')).toBeInTheDocument();
});

it('desmarcar o meio período mostra o aviso de tempo integral', async () => {
  renderWithGame(<CartaoCurso course="licenciatura" />, comSaldo());
  await userEvent.click(screen.getByRole('checkbox', { name: /Estudar e trabalhar/ }));
  expect(screen.getByText(AVISO)).toBeInTheDocument();
  expect(screen.getByText(/qualquer imprevisto pode levar à falência/)).toBeInTheDocument();
});

it('curso sem meio período não oferece a opção, mostra o aviso e manda tempo integral', async () => {
  renderWithGame(<><CartaoCurso course="medicina" /><Matricula /></>, comSaldo());
  expect(screen.queryByRole('checkbox', { name: /Estudar e trabalhar/ })).not.toBeInTheDocument();
  expect(screen.getByText(AVISO)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Matricular na particular' }));
  expect(screen.getByText('matrícula marcada, meio período: não')).toBeInTheDocument();
});

it('bootcamp sem o curso online fica travado com o motivo', () => {
  renderWithGame(<CartaoCurso course="bootcamp" />, comSaldo());
  expect(screen.getByText(/🔒 Precisa concluir Curso online antes\./)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Matricular na particular' })).toBeDisabled();
});

it('bootcamp com o curso online feito libera a matrícula', () => {
  const s = comSaldo();
  renderWithGame(<CartaoCurso course="bootcamp" />, { ...s, cash: brl(20000), career: { ...s.career, qualificacoesFeitas: ['curso_online'] } });
  expect(screen.queryByText(/🔒/)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Matricular na particular' })).toBeEnabled();
});
