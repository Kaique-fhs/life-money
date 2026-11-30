import { Carteira } from './investir/Carteira';
import { Economia } from './investir/Economia';
import { Imoveis } from './investir/Imoveis';
import { Independencia } from './investir/Independencia';
import { ListaAtivos } from './investir/ListaAtivos';

export function Investir() {
  return (
    <>
      <Economia />
      <Carteira />
      <ListaAtivos />
      <Imoveis />
      <Independencia />
    </>
  );
}
