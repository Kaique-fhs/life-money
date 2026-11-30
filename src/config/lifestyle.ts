import type { Cents } from '../engine/money';
import type { CarTier, LeisureId, SubscriptionId, Tier4 } from '../engine/types';

// Todos os valores abaixo são valores iniciais de balanceamento (centavos quando dinheiro).
export const ALUGUEL_MENSAL: Record<Tier4, Cents> = { economica: 100000, padrao: 250000, premium: 600000, luxo: 1500000 };
export const CASA_PRECO: Record<Tier4, Cents> = { economica: 20000000, padrao: 45000000, premium: 120000000, luxo: 300000000 };
export const NOME_CASA: Record<Tier4, string> = { economica: 'econômica', padrao: 'padrão', premium: 'premium', luxo: 'de luxo' };
// Condomínio + IPTU sobre o valor da casa.
export const CASA_CUSTO_ANUAL_FRACAO = 0.008;
export const NOME_IMOVEL: Record<Tier4, string> = { economica: 'econômico', padrao: 'padrão', premium: 'premium', luxo: 'de luxo' };
export const CUSTO_VIDA_SOZINHO_MENSAL: Cents = 120000;
// Morando com os pais: contribuição sobre a renda líquida anual.
export const CUSTO_VIDA_PAIS_FRACAO_RENDA = 0.1;
// Aposentado que mora com os pais: custo de vida mensal fixo (valor inicial).
export const CUSTO_VIDA_PAIS_APOSENTADO_MENSAL: Cents = 150000;
export const TRANSPORTE_PUBLICO_MENSAL: Cents = 25000;
export const CARRO_PRECO: Record<CarTier, Cents> = { popular: 7500000, medio: 15000000, luxo: 40000000 };
// Fração do valor atual do carro.
export const CARRO_CUSTO_ANUAL_FRACAO = 0.1;
export const CARRO_DEPRECIACAO = 0.1;
export const LAZER: Record<LeisureId, { nome: string; custo: Cents; felicidade: number }> = {
  restaurantes: { nome: 'Restaurantes e saídas', custo: 240000, felicidade: 2 },
  viagem_nacional: { nome: 'Viagem nacional', custo: 600000, felicidade: 5 },
  viagem_internacional: { nome: 'Viagem internacional', custo: 2500000, felicidade: 10 },
};
export const ASSINATURAS: Record<SubscriptionId, { nome: string; custoAnual: Cents; felicidade: number; saude: number }> = {
  academia: { nome: 'Academia', custoAnual: 120000, felicidade: 3, saude: 3 },
  streaming: { nome: 'Streaming', custoAnual: 60000, felicidade: 1, saude: 0 },
  delivery: { nome: 'Delivery', custoAnual: 360000, felicidade: 2, saude: 0 },
  clube: { nome: 'Clube', custoAnual: 600000, felicidade: 3, saude: 0 },
};
export const EXTRA_CARRO: Record<CarTier, number> = { popular: 0, medio: 3, luxo: 6 };
export const EXTRA_CASA_PROPRIA: Record<Tier4, number> = { economica: 0, padrao: 3, premium: 6, luxo: 10 };
