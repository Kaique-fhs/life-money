import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FELICIDADE_MINIMA_ANO } from '../../config/wellbeing';
import { ComoJogar } from './ComoJogar';

describe('ComoJogar', () => {
  it('carrossel anda e mostra 19 cartões', async () => {
    const onClose = vi.fn();
    render(<ComoJogar onClose={onClose} />);
    expect(screen.getByText('1 de 19')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Objetivo', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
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
    expect(screen.getByRole('button', { name: 'Próximo' })).toBeDisabled();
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
});
