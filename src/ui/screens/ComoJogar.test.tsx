import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CUSTO_VIDA_PAIS_FRACAO_RENDA } from '../../config/lifestyle';
import { META_INDEPENDENCIA } from '../../config/retirement';
import { ALUGUEL, FELICIDADE_MIN, FELICIDADE_MINIMA_ANO, IDADE_CARRO, IDADE_INICIAL, IDADE_PAIS_PENALIDADE, SEM_CARRO, SEM_LAZER, SEM_MORADIA } from '../../config/wellbeing';
import { formatPct } from '../../engine/money';
import { ComoJogar } from './ComoJogar';

describe('ComoJogar', () => {
  it('carrossel anda e mostra 19 cartões', async () => {
    const onClose = vi.fn();
    render(<ComoJogar onClose={onClose} />);
    expect(screen.getByText('1 de 19')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Objetivo', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(screen.getByText('2 de 19')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Felicidade', level: 3 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText('1 de 19')).toBeInTheDocument();
    for (let i = 1; i < 19; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
      expect(document.body.textContent).not.toMatch(/undefined|NaN/);
    }
    expect(screen.getByText('19 de 19')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Aposentadoria', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próximo' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('19 de 19').closest('[aria-live="polite"]')).not.toBeNull();
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('cartão de felicidade usa o mínimo da config', async () => {
    render(<ComoJogar onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(screen.getByText(new RegExp(`mínimo de ${FELICIDADE_MINIMA_ANO}`))).toBeInTheDocument();
  });

  const irPara = async (titulo: string) => {
    while (!screen.queryByRole('heading', { name: titulo, level: 3 })) {
      await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    }
  };

  it('nas pontas do carrossel o foco fica no botão e o clique não sai do lugar', async () => {
    render(<ComoJogar onClose={() => {}} />);
    const anterior = screen.getByRole('button', { name: 'Anterior' });
    anterior.focus();
    await userEvent.click(anterior);
    expect(screen.getByText('1 de 19')).toBeInTheDocument();
    expect(anterior).toHaveFocus();
    const proximo = screen.getByRole('button', { name: 'Próximo' });
    for (let i = 1; i < 19; i++) await userEvent.click(proximo);
    expect(screen.getByText('19 de 19')).toBeInTheDocument();
    expect(proximo).toHaveFocus();
    await userEvent.click(proximo);
    expect(screen.getByText('19 de 19')).toBeInTheDocument();
    expect(proximo).not.toBeDisabled();
  });

  it('objetivo e aposentadoria leem a idade inicial e medem pela despesa de aposentado', async () => {
    render(<ComoJogar onClose={() => {}} />);
    expect(screen.getByText(new RegExp(`começa aos ${IDADE_INICIAL} anos`))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${META_INDEPENDENCIA} vezes as despesas anuais que você terá aposentado`))).toBeInTheDocument();
    await irPara('Aposentadoria');
    expect(screen.getByText(new RegExp(`${META_INDEPENDENCIA} vezes as despesas anuais que você terá aposentado`))).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/as despesas anuais,/);
  });

  it('cartão de felicidade fala das perdas sem duplo negativo e com "a partir dos"', async () => {
    render(<ComoJogar onClose={() => {}} />);
    await irPara('Felicidade');
    const texto = document.body.textContent ?? '';
    expect(texto).toContain(`de ${FELICIDADE_MIN} a`);
    expect(texto).toContain(`Sem carro a partir dos ${IDADE_CARRO} anos, você perde ${Math.abs(SEM_CARRO)} pontos por ano`);
    expect(texto).toContain(`morando de aluguel, ${Math.abs(ALUGUEL)}`);
    expect(texto).toContain(`morando com os pais a partir dos ${IDADE_PAIS_PENALIDADE} anos, ${Math.abs(SEM_MORADIA)}`);
    expect(texto).toContain(`sem lazer no ano, ${Math.abs(SEM_LAZER)}`);
    expect(texto).not.toMatch(/-\d+ pontos|custa -|tira -|sem moradia/);
  });

  it('cartão de família diz que quem mora com os pais paga parte da renda', async () => {
    render(<ComoJogar onClose={() => {}} />);
    await irPara('Família');
    const texto = document.body.textContent ?? '';
    expect(texto).not.toContain('de graça');
    expect(texto).toContain(`você contribui com ${formatPct(CUSTO_VIDA_PAIS_FRACAO_RENDA)} da renda`);
    expect(texto).toContain(`a partir dos ${IDADE_PAIS_PENALIDADE} anos, perde ${Math.abs(SEM_MORADIA)} pontos por ano`);
  });

  it('cartão de carreiras avisa do risco de estudar em tempo integral', async () => {
    render(<ComoJogar onClose={() => {}} />);
    await irPara('Carreiras e estudo');
    expect(screen.getByText(/Em tempo integral você fica sem renda e sem limite no cheque especial: qualquer imprevisto pode levar à falência/)).toBeInTheDocument();
  });
});
