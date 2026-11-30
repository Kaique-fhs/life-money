import type { Cents } from '../engine/money';
import type { OpportunityId } from '../engine/types';

// Todos os valores abaixo são valores iniciais de balanceamento (centavos quando dinheiro; custos e prêmios passam por price).
export interface OportunidadeDef {
  nome: string; texto: string; condicao: string; custo?: Cents; // sem custo = não cobra nada ao aceitar
}

// A ordem do objeto é a ordem de sorteio.
export const OPORTUNIDADES: Record<OpportunityId, OportunidadeDef> = {
  hackathon: { nome: 'Hackathon', texto: 'Uma maratona de programação com premiação para os melhores colocados.', condicao: 'programador ou estudando computação', custo: 200000 },
  colecionador: { nome: 'Item de colecionador', texto: 'Um item raro que pode valorizar ou desvalorizar até a venda automática.', condicao: 'qualquer um', custo: 300000 },
  freela: { nome: 'Trabalho freelancer', texto: 'Um bico extra rende dinheiro, mas cansa.', condicao: 'quem tem emprego' },
  viagem_promocao: { nome: 'Viagem em promoção', texto: 'Uma viagem nacional pela metade do preço, que conta como lazer do ano.', condicao: 'qualquer um' },
};

// Hackathon: faixas acumuladas de um único sorteio.
export const HACKATHON_PREMIOS: { ate: number; nome: string; premio: Cents }[] = [
  { ate: 0.05, nome: '1º lugar', premio: 2000000 },
  { ate: 0.10, nome: '2º lugar', premio: 1000000 },
  { ate: 0.20, nome: '3º lugar', premio: 500000 },
];
export const COLECIONADOR_ANOS = 3;
export const COLECIONADOR_MULT: [number, number] = [0.4, 1.9];
export const FREELA_GANHO: [Cents, Cents] = [200000, 800000];
export const FREELA_FELICIDADE = -2;
// Fração do preço da viagem nacional paga na promoção.
export const VIAGEM_PROMOCAO_FRACAO = 0.5;
export const OPORTUNIDADES_ANO: [number, number] = [1, 3];
