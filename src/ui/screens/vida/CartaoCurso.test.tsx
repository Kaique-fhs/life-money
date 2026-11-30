import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CURSOS } from '../../../config/careers';
import { brl } from '../../../engine/money';
import { startGame } from '../../../engine/year';
import { useGame } from '../../GameContext';
import { renderWithGame } from '../../testUtils';
import { CartaoCurso } from './CartaoCurso';

const AVISO = /Em tempo integral você fica sem renda e sem limite no cheque especial/;

function Vestibular() {
  const { state } = useGame();
  const v = state?.career.pendingVestibular;
  return <p>{v ? `vestibular marcado, meio período: ${v.partTime ? 'sim' : 'não'}` : 'sem vestibular'}</p>;
}

const comSaldo = () => ({ ...startGame('Ana', '👩', 1), cash: brl(10000) });

it('curso que permite meio período começa em estudar e trabalhar, sem o aviso', () => {
  renderWithGame(<CartaoCurso course="licenciatura" />, comSaldo());
  expect(screen.getByRole('checkbox', { name: /Estudar e trabalhar \(meio período\)/ })).toBeChecked();
  expect(screen.getByText(new RegExp(`Licenciatura · ${CURSOS.licenciatura.anosMeioPeriodo} anos`))).toBeInTheDocument();
  expect(screen.queryByText(AVISO)).not.toBeInTheDocument();
});

it('o vestibular vai em meio período por padrão', async () => {
  renderWithGame(<><CartaoCurso course="licenciatura" /><Vestibular /></>, comSaldo());
  await userEvent.click(screen.getByRole('button', { name: 'Prestar vestibular' }));
  expect(screen.getByText('vestibular marcado, meio período: sim')).toBeInTheDocument();
});

it('desmarcar o meio período mostra o aviso de tempo integral', async () => {
  renderWithGame(<CartaoCurso course="licenciatura" />, comSaldo());
  await userEvent.click(screen.getByRole('checkbox', { name: /Estudar e trabalhar/ }));
  expect(screen.getByText(AVISO)).toBeInTheDocument();
  expect(screen.getByText(/qualquer imprevisto pode levar à falência/)).toBeInTheDocument();
});

it('curso sem meio período não oferece a opção, mostra o aviso e manda tempo integral', async () => {
  renderWithGame(<><CartaoCurso course="medicina" /><Vestibular /></>, comSaldo());
  expect(screen.queryByRole('checkbox', { name: /Estudar e trabalhar/ })).not.toBeInTheDocument();
  expect(screen.getByText(AVISO)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Prestar vestibular' }));
  expect(screen.getByText('vestibular marcado, meio período: não')).toBeInTheDocument();
});
