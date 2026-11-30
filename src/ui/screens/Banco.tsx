import { Cartao } from './banco/Cartao';
import { Comparacao } from './banco/Comparacao';
import { Conta } from './banco/Conta';
import { Dividas } from './banco/Dividas';
import { Emprestimo } from './banco/Emprestimo';
import { Financiamento } from './banco/Financiamento';

export function Banco() {
  return (
    <>
      <Conta />
      <Cartao />
      <Emprestimo />
      <Financiamento />
      <Dividas />
      <Comparacao />
    </>
  );
}
