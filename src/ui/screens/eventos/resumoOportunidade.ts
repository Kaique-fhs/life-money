import {
  COLECIONADOR_ANOS, COLECIONADOR_MULT, FREELA_FELICIDADE, FREELA_GANHO, HACKATHON_PREMIOS, OPORTUNIDADES, VIAGEM_PROMOCAO_FRACAO,
} from '../../../config/opportunities';
import { LAZER } from '../../../config/lifestyle';
import { formatBRL, formatPct, type Cents } from '../../../engine/money';
import { price } from '../../../engine/state';
import type { GameState, OpportunityId } from '../../../engine/types';

const num = (n: number): string => String(n).replace('.', ',');

// Custo ao aceitar (0 = "Sem custo"), tudo lido da config.
export function custoOportunidade(s: GameState, id: OpportunityId): Cents {
  if (id === 'viagem_promocao') return price(Math.round(LAZER.viagem_nacional.custo * VIAGEM_PROMOCAO_FRACAO), s);
  return price(OPORTUNIDADES[id].custo ?? 0, s);
}

// Linhas do cartão de oportunidade: custo e o que se pode ganhar.
export function resumoOportunidade(s: GameState, id: OpportunityId): string[] {
  const custo = custoOportunidade(s, id);
  const linhas = [custo > 0 ? `Custo: ${formatBRL(custo)}` : 'Sem custo'];
  switch (id) {
    case 'hackathon': {
      let antes = 0;
      const premios = HACKATHON_PREMIOS.map((f) => {
        const t = `${f.nome}: ${formatBRL(price(f.premio, s))} (${formatPct(f.ate - antes)})`;
        antes = f.ate;
        return t;
      });
      linhas.push(`Prêmios: ${premios.join('; ')}.`);
      break;
    }
    case 'colecionador':
      linhas.push(`Vendido sozinho em ${COLECIONADOR_ANOS} anos por ${num(COLECIONADOR_MULT[0])}× a ${num(COLECIONADOR_MULT[1])}× o preço pago.`);
      break;
    case 'freela':
      linhas.push(`Ganho de ${formatBRL(price(FREELA_GANHO[0], s))} a ${formatBRL(price(FREELA_GANHO[1], s))}; felicidade −${Math.abs(FREELA_FELICIDADE)}.`);
      break;
    case 'viagem_promocao':
      linhas.push(`Preço com desconto (${formatPct(1 - VIAGEM_PROMOCAO_FRACAO)} a menos); conta como lazer do ano.`);
      break;
  }
  return linhas;
}
