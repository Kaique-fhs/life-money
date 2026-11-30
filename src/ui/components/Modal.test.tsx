import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

function Host() {
  const [aberto, setAberto] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setAberto(true)}>Abrir</button>
      {aberto && (
        <Modal title="Detalhe" onClose={() => setAberto(false)}>
          <input aria-label="Campo" />
        </Modal>
      )}
    </div>
  );
}

describe('Modal', () => {
  it('por padrão mostra Fechar e largura normal; com semFechar e larga, não e sim', () => {
    const { rerender } = render(<Modal title="T" onClose={() => {}}><p>x</p></Modal>);
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
    expect(screen.getByRole('dialog')).not.toHaveClass('modal-largo');
    rerender(<Modal title="T" onClose={() => {}} semFechar larga><p>x</p></Modal>);
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
    expect(screen.getByRole('dialog')).toHaveClass('modal-largo');
  });

  it('Esc fecha', async () => {
    const onClose = vi.fn();
    render(<Modal title="T" onClose={onClose}><p>x</p></Modal>);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('foco volta a quem abriu', async () => {
    render(<Host />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    await userEvent.click(abrir);
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(abrir).toHaveFocus();
  });

  it('rerender não rouba o foco de um campo dentro do modal', async () => {
    const { rerender } = render(
      <Modal title="T" onClose={() => {}}><input aria-label="Campo" /></Modal>,
    );
    const campo = screen.getByLabelText('Campo');
    campo.focus();
    expect(campo).toHaveFocus();
    rerender(<Modal title="T" onClose={() => {}}><input aria-label="Campo" /></Modal>);
    expect(campo).toHaveFocus();
  });

  it('Tab fica preso dentro do modal', async () => {
    render(
      <div>
        <button type="button">Fora</button>
        <Modal title="T" onClose={() => {}}><input aria-label="Campo" /></Modal>
      </div>,
    );
    const campo = screen.getByLabelText('Campo');
    const fechar = screen.getByRole('button', { name: 'Fechar' });
    expect(fechar).toHaveFocus();
    await userEvent.tab();
    expect(campo).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(fechar).toHaveFocus();
    // do último item o Tab volta ao primeiro (campo); do primeiro o Shift+Tab vai ao último (Fechar)
    await userEvent.tab();
    expect(campo).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(fechar).toHaveFocus();
  });
  it('com semFechar: o foco inicial vai ao primeiro focável e Esc ainda fecha', async () => {
    const onClose = vi.fn();
    render(
      <Modal title="T" onClose={onClose} semFechar>
        <button type="button">Primeiro</button>
        <button type="button">Segundo</button>
      </Modal>,
    );
    expect(screen.getByRole('button', { name: 'Primeiro' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
