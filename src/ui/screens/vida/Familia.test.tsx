import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { comRenda } from '../../../engine/testFixtures';
import { brl } from '../../../engine/money';
import type { Child, GameState, Partner } from '../../../engine/types';
import { useGame } from '../../GameContext';
import { renderWithGame } from '../../testUtils';
import { Familia } from './Familia';

const partner = (over: Partial<Partner> = {}): Partner => ({
  name: 'Ana', job: 'analista', monthlyNet: 650000, stage: 'namoro', yearsTogether: 0, regime: null, netWorthAtMarriage: 0, ...over,
});
const comFamilia = (family: Partial<GameState['family']>, cash = brl(100000)): GameState => {
  const s = comRenda(cash);
  return { ...s, family: { ...s.family, ...family } };
};
const filho = (over: Partial<Child> = {}): Child => ({ name: 'Leo', age: 10, school: 'publica', college: 'publica', withEx: false, ...over });

function Saldo() {
  const { state } = useGame();
  return <output aria-label="saldo">{state?.cash}</output>;
}

it('aceita encontro e mostra namoro', async () => {
  renderWithGame(<Familia />, comFamilia({ offer: { name: 'Ana', job: 'analista', monthlyNet: 650000 } }));
  expect(screen.getByText(/Você conheceu Ana \(analista,/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Começar a namorar' }));
  expect(screen.getByText('Namorando Ana (analista) há 0 ano(s)')).toBeInTheDocument();
});

it('sem oferta explica a chance', () => {
  renderWithGame(<Familia />, comFamilia({}));
  expect(screen.getByText(/Ninguém novo este ano\. A cada ano há 25%/)).toBeInTheDocument();
});

it('pedir em casamento escolhendo festa e regime', async () => {
  renderWithGame(<><Familia /><Saldo /></>, comFamilia({ partner: partner({ yearsTogether: 1 }) }, brl(100000)));
  await userEvent.selectOptions(screen.getByLabelText('Festa'), 'simples');
  await userEvent.selectOptions(screen.getByLabelText('Regime de bens'), 'comunhao');
  await userEvent.click(screen.getByRole('button', { name: 'Pedir em casamento' }));
  expect(screen.getByText('Casado com Ana (analista)')).toBeInTheDocument();
  expect(screen.getByLabelText('saldo')).toHaveTextContent(String(brl(100000) - brl(5000)));
});

it('tentar filho alterna', async () => {
  renderWithGame(<Familia />, comFamilia({ partner: partner({ stage: 'casado', regime: 'comunhao' }) }));
  const b = screen.getByRole('button', { name: 'Tentar ter filho' });
  expect(b).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(b);
  expect(screen.getByRole('button', { name: 'Tentar ter filho' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByRole('button', { name: 'Tentar ter filho' }));
  expect(screen.getByRole('button', { name: 'Tentar ter filho' })).toHaveAttribute('aria-pressed', 'false');
});

it('escolher escola particular muda o custo mostrado', async () => {
  renderWithGame(<Familia />, comFamilia({ children: [filho()] }));
  expect(screen.getByText(/R\$\s300,00\/mês/)).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Escola de Leo'), 'particular');
  expect(screen.getByText(/R\$\s1\.400,00\/mês/)).toBeInTheDocument();
});

it('filho com o ex-cônjuge aparece com a pensão', () => {
  renderWithGame(<Familia />, comFamilia({ children: [filho({ withEx: true })], alimony: true }));
  expect(screen.getByText(/com o ex-cônjuge/)).toBeInTheDocument();
  expect(screen.getByText(/Pensão: R\$\s12\.000,00\/ano/)).toBeInTheDocument();
});

it('divorciar volta a solteiro', async () => {
  renderWithGame(<Familia />, comFamilia({ partner: partner({ stage: 'casado', regime: 'separacao' }) }));
  await userEvent.click(screen.getByRole('button', { name: 'Divorciar' }));
  expect(screen.queryByText(/Ninguém novo este ano/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar divórcio' }));
  expect(screen.getByText(/Ninguém novo este ano/)).toBeInTheDocument();
});

it('divorciar pede confirmação, mostra a partilha da comunhão e permite cancelar', async () => {
  renderWithGame(<><Familia /><Saldo /></>, comFamilia({ partner: partner({ stage: 'casado', regime: 'comunhao' }) }, brl(100000)));
  await userEvent.click(screen.getByRole('button', { name: 'Divorciar' }));
  expect(screen.getByText(/partilha estimada é de R\$\s50\.000,00/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.getByRole('button', { name: 'Divorciar' })).toBeInTheDocument();
  expect(screen.getByLabelText('saldo')).toHaveTextContent(String(brl(100000)));
});
