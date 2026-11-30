import { BarraTempo } from '../components/Tempo';
import { Estudo } from './carreira/Estudo';
import { Trabalho } from './carreira/Trabalho';
import { EstadoCarreira } from './vida/EstadoCarreira';
import { Secao } from './vida/Secao';

export function Carreiras({ foco = 'trabalho', onVerEstudo }: { foco?: 'trabalho' | 'estudo'; onVerEstudo?: () => void }) {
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
      {foco === 'trabalho' ? <Trabalho onVerEstudo={onVerEstudo ?? (() => {})} /> : <Estudo />}
    </div>
  );
}
