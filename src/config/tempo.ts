import type { LeisureId, SubscriptionId } from '../engine/types';

// Horas por semana (valores iniciais de balanceamento).
export const TEMPO = {
  semana: 168,
  sono: 56,
  necessidades: 28,
  empregoIntegral: 44,
  empregoMeio: 20,
  estudoIntegral: 40,
  estudoMeio: 20,
  ensinoMedio: 25,
  cursinho: 12,
  filho: 10,
  parceiro: 5,
  assinatura: { academia: 4, clube: 3 } as Partial<Record<SubscriptionId, number>>,
  lazer: { restaurantes: 3, viagem_nacional: 2, viagem_internacional: 3 } as Record<LeisureId, number>,
};

// Abaixo disto a tela avisa que o tempo livre está apertado.
export const POUCO_TEMPO_LIVRE = 10;
