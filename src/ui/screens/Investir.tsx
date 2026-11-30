import { useState } from 'react';
import { SubAbas } from '../components/Submenu';
import { Carteira } from './investir/Carteira';
import { Economia } from './investir/Economia';
import { Imoveis } from './investir/Imoveis';
import { Independencia } from './investir/Independencia';
import { ListaAtivos } from './investir/ListaAtivos';

type Assunto = 'carteira' | 'comprar' | 'imoveis' | 'meta';

const ITENS: { id: Assunto; titulo: string }[] = [
  { id: 'carteira', titulo: 'Sua carteira' },
  { id: 'comprar', titulo: 'Investir' },
  { id: 'imoveis', titulo: 'Imóveis' },
  { id: 'meta', titulo: 'Independência' },
];

export function Investir() {
  const [ativo, setAtivo] = useState<Assunto>('carteira');
  return (
    <>
      <Economia />
      <SubAbas rotulo="Investimentos" itens={ITENS} ativo={ativo} onChange={setAtivo}>
        {ativo === 'carteira' && <Carteira onInvestir={() => setAtivo('comprar')} />}
        {ativo === 'comprar' && <ListaAtivos />}
        {ativo === 'imoveis' && <Imoveis />}
        {ativo === 'meta' && <Independencia />}
      </SubAbas>
    </>
  );
}
