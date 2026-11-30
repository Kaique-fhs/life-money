import { QUALIFICACOES } from '../../../config/careers';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { QualificationId } from '../../../engine/types';
import { Botao } from '../../components/Botao';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';

const NOME: Record<QualificationId, string> = { curso_online: 'Curso online', pos: 'Pós-graduação', mba: 'MBA' };
const IDS: QualificationId[] = ['curso_online', 'pos', 'mba'];
const pct = (n: number): number => Math.round(n * 100);

export function Aprendizado() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state) return null;
  return (
    <Secao
      icone="📚"
      titulo="Crescer com cursos extras"
      resumo="Qualificações aumentam o salário da sua carreira, só trabalhando em tempo integral."
      regra="Cada qualificação sorteia um aumento dentro da faixa e soma ao salário. O curso online vale na hora; pós-graduação e MBA valem depois de alguns anos."
    >
      <ul className="opcoes">
        {IDS.map((id) => {
          const q = QUALIFICACOES[id];
          const prazo = q.anos === 0 ? 'na hora' : `em ${q.anos} ${q.anos === 1 ? 'ano' : 'anos'}`;
          return (
            <Opcao key={id} titulo={NOME[id]} fatos={[formatBRL(price(q.custo, state)), `+${pct(q.bonus[0])}% a ${pct(q.bonus[1])}% no salário`, `vale ${prazo}`]}>
              <Botao onClick={() => dispatch({ type: 'BUY_QUALIFICATION', id, pay: forma })}>{`Fazer ${NOME[id]}`}</Botao>
            </Opcao>
          );
        })}
      </ul>
    </Secao>
  );
}
