import { useState } from 'react';
import { Modal } from '../components/Modal';
import { Carreiras } from './Carreiras';
import { Aprendizado } from './vida/Aprendizado';
import { Assinaturas } from './vida/Assinaturas';
import { EstadoCarreira } from './vida/EstadoCarreira';
import { Familia } from './vida/Familia';
import { Influenciador } from './vida/Influenciador';
import { Lazer } from './vida/Lazer';
import { Moradia } from './vida/Moradia';
import { EscolhaPagamento, FormaPagamentoProvider } from './vida/pagamento';
import { Secao } from './vida/Secao';
import { Seguros } from './vida/Seguros';
import { Transporte } from './vida/Transporte';

export function Vida() {
  const [carreiras, setCarreiras] = useState(false);
  return (
    <FormaPagamentoProvider>
      <EscolhaPagamento />
      <Secao
        titulo="Carreira e estudo"
        resumo="Estude para abrir carreiras melhores ou aceite um emprego agora."
        regra="Cursos públicos exigem vestibular (o cursinho aumenta a chance); cursos particulares cobram mensalidade, com FIES opcional. Estudar e trabalhar em meio período alonga o curso e paga meio salário mínimo."
      >
        <EstadoCarreira />
        <button type="button" className="btn" onClick={() => setCarreiras(true)}>Ver carreiras</button>
      </Secao>
      <Aprendizado />
      <Moradia />
      <Familia />
      <Transporte />
      <Lazer />
      <Assinaturas />
      <Seguros />
      <Influenciador />
      {carreiras && <Modal title="Carreiras" onClose={() => setCarreiras(false)}><Carreiras /></Modal>}
    </FormaPagamentoProvider>
  );
}
