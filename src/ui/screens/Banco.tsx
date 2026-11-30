import { useState } from 'react';
import { SubAbas } from '../components/Submenu';
import { useGame } from '../GameContext';
import { Cartao } from './banco/Cartao';
import { Comparacao } from './banco/Comparacao';
import { Conta } from './banco/Conta';
import { Dividas } from './banco/Dividas';
import { Emprestimo } from './banco/Emprestimo';
import { Financiamento } from './banco/Financiamento';

type Assunto = 'conta' | 'cartao' | 'emprestimo' | 'financiamento' | 'dividas' | 'juros';

export function Banco() {
  const { state } = useGame();
  const [ativo, setAtivo] = useState<Assunto>('conta');
  if (!state) return null;
  const dividas = state.debts.length;
  const itens: { id: Assunto; titulo: string }[] = [
    { id: 'conta', titulo: 'Conta' },
    { id: 'cartao', titulo: 'Cartão' },
    { id: 'emprestimo', titulo: 'Empréstimo' },
    { id: 'financiamento', titulo: 'Financiamento' },
    { id: 'dividas', titulo: dividas > 0 ? `Dívidas (${dividas})` : 'Dívidas' },
    { id: 'juros', titulo: 'Comparar juros' },
  ];
  return (
    <SubAbas rotulo="Banco" itens={itens} ativo={ativo} onChange={setAtivo}>
      {ativo === 'conta' && <Conta />}
      {ativo === 'cartao' && <Cartao />}
      {ativo === 'emprestimo' && <Emprestimo />}
      {ativo === 'financiamento' && <Financiamento />}
      {ativo === 'dividas' && <Dividas />}
      {ativo === 'juros' && <Comparacao />}
    </SubAbas>
  );
}
