import { useState } from 'react';
import { BarraTempo } from '../components/Tempo';
import { SubAbas } from '../components/Submenu';
import { Estudo } from './carreira/Estudo';
import { Trabalho } from './carreira/Trabalho';
import { EstadoCarreira } from './vida/EstadoCarreira';
import { Secao } from './vida/Secao';

type Aba = 'trabalho' | 'estudo';

export function Carreiras() {
  const [aba, setAba] = useState<Aba>('trabalho');
  return (
    <div>
      <Secao
        icone="💼"
        titulo="Sua situação"
        resumo="Você trabalha em uma profissão por vez e pode estudar para outra ao mesmo tempo."
        regra="Cursos públicos exigem nota do ENEM e inscrição no SiSU; cursos particulares cobram mensalidade, com FIES opcional. Estudar e trabalhar em meio período alonga o curso e paga meio salário mínimo. Trocar de emprego zera os anos de experiência."
      >
        <EstadoCarreira />
      </Secao>
      <Secao icone="⏱️" titulo="Seu tempo" resumo="Horas livres por semana, depois do sono, das necessidades e dos seus compromissos.">
        <BarraTempo />
      </Secao>
      <SubAbas<Aba>
        rotulo="Carreira"
        itens={[{ id: 'trabalho', titulo: '💼 Trabalho' }, { id: 'estudo', titulo: '🎓 Estudo' }]}
        ativo={aba}
        onChange={setAba}
      >
        {aba === 'trabalho' ? <Trabalho onVerEstudo={() => setAba('estudo')} /> : <Estudo />}
      </SubAbas>
    </div>
  );
}
