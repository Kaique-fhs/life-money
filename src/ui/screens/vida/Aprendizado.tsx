import { QUALIFICACOES } from '../../../config/careers';
import { estadoQualificacao, faltaParaQualificacao, NOME_QUALIFICACAO, ORDEM_QUALIFICACOES } from '../../../engine/arvore';
import { formatBRL } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { EstadoNo } from '../../../engine/arvore';
import { Botao } from '../../components/Botao';
import { Opcao } from '../../components/Opcao';
import { useGame } from '../../GameContext';
import { Secao } from './Secao';
import { useFormaPagamento } from './pagamento';

const pct = (n: number): number => Math.round(n * 100);
const SELO: Record<Exclude<EstadoNo, 'disponivel'>, string> = { feito: '✓ Feito', andamento: '⏳ Em andamento', bloqueado: '🔒 Bloqueado' };

// Árvore de capacitação (ADR-005): cada nível libera o próximo.
export function Aprendizado() {
  const { state, dispatch } = useGame();
  const { forma } = useFormaPagamento();
  if (!state) return null;
  return (
    <Secao
      icone="📚"
      titulo="Crescer com cursos extras"
      resumo="Uma trilha em níveis: cada curso libera o próximo, com experiência na carreira."
      regra="Cada curso só pode ser feito uma vez e sorteia um aumento dentro da faixa. Pós-graduação e MBA pedem diploma de graduação (bootcamp não conta). O curso online vale na hora; pós e MBA valem depois de alguns anos."
    >
      <ol className="opcoes arvore">
        {ORDEM_QUALIFICACOES.map((id) => {
          const q = QUALIFICACOES[id];
          const estado = estadoQualificacao(state, id);
          const prazo = q.anos === 0 ? 'vale na hora' : `vale em ${q.anos} ${q.anos === 1 ? 'ano' : 'anos'}`;
          const falta = estado === 'bloqueado' ? faltaParaQualificacao(state, id) ?? undefined : undefined;
          return (
            <Opcao
              key={id}
              titulo={NOME_QUALIFICACAO[id]}
              fatos={[formatBRL(price(q.custo, state)), `+${pct(q.bonus[0])}% a ${pct(q.bonus[1])}% no salário`, prazo]}
              nota={falta}
            >
              {estado === 'disponivel'
                ? <Botao onClick={() => dispatch({ type: 'BUY_QUALIFICATION', id, pay: forma })}>{`Fazer ${NOME_QUALIFICACAO[id]}`}</Botao>
                : <span className={`no-estado no-${estado}`}>{SELO[estado]}</span>}
            </Opcao>
          );
        })}
      </ol>
    </Secao>
  );
}
