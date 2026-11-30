import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FIES_NOTA_MINIMA, SISU_CORTE } from '../../../config/careers';
import { chanceSisu, notaMediaEsperada } from '../../../engine/enem';
import { brl } from '../../../engine/money';
import type { GameState } from '../../../engine/types';
import { startGame } from '../../../engine/year';
import { renderWithGame } from '../../testUtils';
import { Carreiras } from '../Carreiras';

const novo = (): GameState => ({ ...startGame('Ana', '👩', 1), cash: brl(20000) });
const comNota = (nota: number | null, melhor: number | null = nota): GameState => {
  const s = novo();
  return { ...s, career: { ...s.career, enem: { ...s.career.enem, ultimaNota: nota, melhorNota: melhor } } };
};
const botao = (nome: string | RegExp) => screen.getByRole('button', { name: nome });
const irParaEstudo = () => userEvent.click(screen.getByRole('tab', { name: /Estudo/ }));

describe('aba Trabalho', () => {
  it('abre em Trabalho com os empregos disponíveis e os que pedem graduação', async () => {
    renderWithGame(<Carreiras />, novo());
    expect(screen.getByRole('tab', { name: /Trabalho/ })).toHaveAttribute('aria-selected', 'true');
    expect(botao('Aceitar emprego: Sem formação')).toBeInTheDocument();
    expect(botao('Aceitar emprego: Influenciador')).toBeInTheDocument();
    const secao = screen.getByRole('heading', { name: 'Precisam de graduação' }).closest('section, div.card, article') as HTMLElement;
    for (const nome of ['Professor', 'Programador', 'Médico']) {
      expect(within(secao).getByRole('group', { name: nome })).toBeInTheDocument();
    }
    expect(within(secao).getByText(/Licenciatura/)).toBeInTheDocument();
    await userEvent.click(within(secao).getAllByRole('button', { name: 'Ver em Estudo' })[0]);
    expect(screen.getByRole('tab', { name: /Estudo/ })).toHaveAttribute('aria-selected', 'true');
    expect(botao('Inscrever no ENEM')).toBeInTheDocument();
  });

  it('aceitar emprego mostra experiência, demissão e cursos extras', async () => {
    renderWithGame(<Carreiras />, novo());
    await userEvent.click(botao('Aceitar emprego: Sem formação'));
    expect(screen.getByText(/0 anos de experiência/)).toBeInTheDocument();
    expect(botao('Pedir demissão')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Crescer com cursos extras' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Comprar equipamento/ })).not.toBeInTheDocument();
  });

  it('influenciador também vê o equipamento', async () => {
    renderWithGame(<Carreiras />, novo());
    await userEvent.click(botao('Aceitar emprego: Influenciador'));
    expect(botao(/Comprar equipamento/)).toBeInTheDocument();
  });
});

describe('aba Estudo', () => {
  it('jogo novo: ENEM com nota esperada e SiSU travado', async () => {
    renderWithGame(<Carreiras />, novo());
    await irParaEstudo();
    expect(botao('Inscrever no ENEM')).toBeInTheDocument();
    expect(screen.getByText(`Nota média esperada: ${notaMediaEsperada(0)}`)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Fazer cursinho' }));
    expect(screen.getByText(`Nota média esperada: ${notaMediaEsperada(1)}`)).toBeInTheDocument();
    expect(screen.getByText('Faça o ENEM para ter uma nota.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inscrever no SiSU' })).not.toBeInTheDocument();
  });

  it('inscrever no ENEM aparece no estado da carreira', async () => {
    renderWithGame(<Carreiras />, novo());
    await irParaEstudo();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Fazer cursinho' }));
    await userEvent.click(botao('Inscrever no ENEM'));
    expect(screen.getByText('📝 Inscrito no ENEM deste ano (com cursinho)')).toBeInTheDocument();
  });

  it('com nota: mostra corte e chance, escolhe opções e mostra o resultado do SiSU', async () => {
    renderWithGame(<Carreiras />, comNota(532));
    await irParaEstudo();
    expect(screen.getByText('Última nota do ENEM: 532')).toBeInTheDocument();
    const lic = screen.getByRole('group', { name: 'Licenciatura' });
    expect(lic).toHaveTextContent(`corte ~${SISU_CORTE.licenciatura}`);
    expect(lic).toHaveTextContent(`chance ${Math.round(chanceSisu(532, 'licenciatura') * 100)}%`);
    expect(screen.getByRole('group', { name: 'Medicina' })).toHaveTextContent('chance 0%');
    expect(screen.getByLabelText('1ª opção')).toBeInTheDocument();
    const segunda = screen.getByLabelText('2ª opção');
    expect(within(segunda).getByRole('option', { name: 'Nenhuma' })).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox', { name: 'Estudar e trabalhar (meio período)' })[0]).toBeChecked();
    await userEvent.selectOptions(screen.getByLabelText('1ª opção'), 'medicina');
    await userEvent.click(botao('Inscrever no SiSU'));
    expect(screen.getByText(/SiSU: /)).toBeInTheDocument();
  });

  it('FIES fica desativado sem nota de 450', async () => {
    renderWithGame(<Carreiras />, comNota(null));
    await irParaEstudo();
    expect(screen.getAllByRole('checkbox', { name: 'Usar FIES' })[0]).toBeDisabled();
    expect(screen.getAllByText(`O FIES exige nota do ENEM de ${FIES_NOTA_MINIMA} ou mais.`).length).toBeGreaterThan(0);
  });

  it('FIES liberado com melhor nota de 450 ou mais', async () => {
    renderWithGame(<Carreiras />, comNota(300, 480));
    await irParaEstudo();
    expect(screen.getAllByRole('checkbox', { name: 'Usar FIES' })[0]).toBeEnabled();
  });
});
