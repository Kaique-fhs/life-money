import type { Cents } from '../engine/money';

// Todos os valores abaixo são valores iniciais de balanceamento.
export const FELICIDADE_MIN = 0;
export const FELICIDADE_MAX = 200;
export const FELICIDADE_MINIMA_ANO = 50;
export const SAUDE_MIN = 0;
export const SAUDE_MAX = 100;

// Idade em que toda partida começa.
export const IDADE_INICIAL = 17;
// Aos 18 o jovem aprendiz vira emprego de tempo integral.
export const IDADE_MAIORIDADE = 18;
export const IDADE_CARRO = 22;
export const SEM_CARRO = -5;
export const ALUGUEL = -5;
export const IDADE_PAIS_PENALIDADE = 25;
export const SEM_MORADIA = -10;
export const SEM_LAZER = -5;
// Aplica só a mais grave (lista em ordem crescente de limite).
export const SAUDE_BAIXA: { abaixo: number; delta: number }[] = [
  { abaixo: 30, delta: -10 },
  { abaixo: 50, delta: -5 },
];
export const ESTRESSE_PARCELAS = { fracao: 0.3, delta: -3 };
export const ESTRESSE_SALDO_NEGATIVO = -5;
export const ESTRESSE_ROTATIVO = -5;

export const ENVELHECIMENTO: { ate: number; delta: number }[] = [
  { ate: 40, delta: -1 },
  { ate: 60, delta: -4 },
  { ate: Infinity, delta: -6 },
];
export const SAUDE_LAZER = 1;
export const GASTO_MEDICO: { abaixo: number; min: Cents; max: Cents } = { abaixo: 50, min: 100000, max: 500000 };
export const MORTE = { idadeInicio: 60, base: 0.01, dobraACada: 8 };

// Família (valores iniciais). Namoro e casado são extras com retorno decrescente.
export const NAMORO_FELICIDADE = 4;
export const CASAMENTO_FELICIDADE = 10;
export const DIVORCIO_FELICIDADE = -25;
export const CASADO_FELICIDADE = 3;

// Filhos (valores iniciais).
export const NASCIMENTO_FELICIDADE = 15;
export const FILHOS_ECONOMICA = { minimo: 2, delta: -5 };
export const LAZER_FAMILIA_FATOR = 2;
