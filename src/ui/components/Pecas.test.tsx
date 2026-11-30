import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { comRenda } from '../../engine/testFixtures';
import { Secao } from '../screens/vida/Secao';
import { renderWithGame } from '../testUtils';
import { Alerta } from './Alerta';
import { AvisoConta } from './AvisoConta';
import { Botao } from './Botao';
import { Marcador } from './Marcador';
import { Campo } from './Campo';
import { CampoDinheiro } from './CampoDinheiro';
import { SeletorPrazo } from './SeletorPrazo';
import { Simulacao } from './Simulacao';

describe('Botao', () => {
  it('principal por padrão, type button e onClick', async () => {
    const onClick = vi.fn();
    render(<Botao onClick={onClick}>Ok</Botao>);
    const b = screen.getByRole('button', { name: 'Ok' });
    expect(b).toHaveClass('btn');
    expect(b).not.toHaveClass('btn-sec');
    expect(b).toHaveAttribute('type', 'button');
    await userEvent.click(b);
    expect(onClick).toHaveBeenCalled();
  });
  it('secundário e className extra', () => {
    render(<Botao variante="secundario" className="x">Ok</Botao>);
    const b = screen.getByRole('button');
    expect(b).toHaveClass('btn', 'btn-sec', 'x');
  });
});

describe('Campo', () => {
  it('liga o rótulo ao controle', () => {
    render(<Campo rotulo="Tipo de casa">{(id) => <select id={id}><option>a</option></select>}</Campo>);
    expect(screen.getByLabelText('Tipo de casa')).toBe(screen.getByRole('combobox'));
  });
});

describe('Alerta', () => {
  it('é um status', () => {
    render(<Alerta>Cuidado</Alerta>);
    expect(screen.getByRole('status')).toHaveTextContent('Cuidado');
  });
});

describe('CampoDinheiro', () => {
  it('spinbutton com prefixo R$ e onChange em texto', async () => {
    const onChange = vi.fn();
    render(<CampoDinheiro rotulo="Valor (R$)" valor="" onChange={onChange} />);
    const campo = screen.getByLabelText('Valor (R$)');
    expect(campo).toBe(screen.getByRole('spinbutton'));
    expect(screen.getByText('R$')).toBeVisible();
    await userEvent.type(campo, '12');
    expect(onChange).toHaveBeenCalledWith('1');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('SeletorPrazo', () => {
  const montar = () => {
    const onChange = vi.fn();
    render(<SeletorPrazo rotulo="Prazo do empréstimo (anos)" opcoes={[1, 2, 3]} valor={1} onChange={onChange} />);
    return onChange;
  };
  it('radiogroup com opção marcada e clique', async () => {
    const onChange = montar();
    expect(screen.getByRole('radiogroup', { name: 'Prazo do empréstimo (anos)' })).toBeInTheDocument();
    expect(screen.getByText('Prazo do empréstimo (anos)')).toBeVisible();
    expect(screen.getByRole('radio', { name: '1 ano' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('radio', { name: '3 anos' }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
  it('setas trocam a opção e dão a volta', async () => {
    const onChange = montar();
    screen.getByRole('radio', { name: '1 ano' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(screen.getByRole('radio', { name: '2 anos' })).toHaveFocus();
    screen.getByRole('radio', { name: '1 ano' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenLastCalledWith(3);
  });
  it('roving tabindex', () => {
    montar();
    expect(screen.getByRole('radio', { name: '1 ano' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: '2 anos' })).toHaveAttribute('tabindex', '-1');
  });
});

describe('Simulacao', () => {
  it('null vira traço', () => {
    render(<Simulacao linhas={[{ rotulo: 'Parcela', valor: null }]} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
  it.each([
    [150000, 388014, '39'],
    [100, 0, '0'],
    [999999, 100, '100'],
  ])('barra com usado %i e disponível %i marca %s', (usado, disponivel, esperado) => {
    render(<Simulacao linhas={[{ rotulo: 'A', valor: 100 }]} limite={{ usado, disponivel }} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', esperado);
  });
  it('sem limite disponível não diz 0%', () => {
    render(<Simulacao linhas={[]} limite={{ usado: 0, disponivel: 0 }} />);
    expect(screen.getByText('Sem limite disponível')).toBeInTheDocument();
    expect(screen.queryByText(/Usando/)).toBeNull();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
  it('mostra o texto do limite', () => {
    render(<Simulacao linhas={[]} limite={{ usado: 150000, disponivel: 388014 }} />);
    expect(screen.getByText(/Usando 39% do limite · R\$ 3\.880,14 disponível/)).toBeInTheDocument();
  });
});

describe('AvisoConta', () => {
  it('avisa com saldo negativo', () => {
    renderWithGame(<AvisoConta />, comRenda(-31416));
    const a = screen.getByRole('status');
    expect(a).toHaveTextContent('Conta no vermelho');
    expect(a).toHaveTextContent('-R$ 314,16');
  });
  it('some com saldo positivo', () => {
    renderWithGame(<AvisoConta />, comRenda(100));
    expect(screen.queryByText(/Conta no vermelho/)).toBeNull();
  });
});

describe('Secao com ícone', () => {
  it('título acessível e ícone aria-hidden', () => {
    render(<Secao titulo="Empréstimo pessoal" resumo="r" icone="🪙" />);
    expect(screen.getByRole('heading', { name: 'Empréstimo pessoal' })).toBeInTheDocument();
    expect(screen.getByText('🪙')).toHaveAttribute('aria-hidden', 'true');
  });
  it('sem ícone mantém o markup antigo', () => {
    const { container } = render(<Secao titulo="T" resumo="r" />);
    expect(container.querySelector('.secao-topo')).toBeNull();
    expect(container.querySelector('section > h2')).not.toBeNull();
  });
});

describe('Marcador', () => {
  it('checkbox com rótulo ao lado, marcado e alternando', async () => {
    const onChange = vi.fn();
    render(<Marcador rotulo="Fazer cursinho" marcado={false} onChange={onChange} />);
    const c = screen.getByRole('checkbox', { name: 'Fazer cursinho' });
    expect(c).not.toBeChecked();
    await userEvent.click(c);
    expect(onChange).toHaveBeenCalledWith(true);
  });
  it('papel switch e desabilitado', () => {
    render(<Marcador rotulo="Netflix" marcado papel="switch" desabilitado onChange={() => {}} />);
    const s = screen.getByRole('switch', { name: 'Netflix' });
    expect(s).toBeChecked();
    expect(s).toBeDisabled();
  });
});
