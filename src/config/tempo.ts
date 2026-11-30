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
  lazer: { restaurantes: 3, viagem_nacional: 6, viagem_internacional: 8 } as Record<LeisureId, number>,
};

// Abaixo disto a tela avisa que o tempo livre está apertado.
export const POUCO_TEMPO_LIVRE = 10;

// Nomes para exibição de carreiras e cursos.
export const NOME_CARREIRA: Record<string, string> = {
  sem_formacao: 'Sem formação', professor: 'Professor', medico: 'Médico', programador: 'Programador', influenciador: 'Influenciador',
};
export const NOME_CURSO: Record<string, string> = {
  licenciatura: 'Licenciatura', computacao: 'Computação', medicina: 'Medicina', bootcamp: 'Bootcamp',
};
