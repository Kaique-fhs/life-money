import type { Cents } from '../engine/money';

// Todos os valores são iniciais (balanceamento), em centavos a preços do ano 1.
// Salário líquido mensal do parceiro, a preços iniciais.
export const PROFISSOES_PARCEIRO: { nome: string; mensal: Cents }[] = [
  { nome: 'enfermeira(o)', mensal: 450000 },
  { nome: 'vendedor(a)', mensal: 280000 },
  { nome: 'engenheira(o)', mensal: 950000 },
  { nome: 'professor(a)', mensal: 400000 },
  { nome: 'autônoma(o)', mensal: 350000 },
  { nome: 'analista', mensal: 650000 },
];

export const NOMES = [
  'Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabriela', 'Henrique', 'Isabela',
  'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Paula', 'Rafael', 'Sofia', 'Tiago',
];

// Valor inicial.
export const NAMORO_CUSTO_MENSAL: Cents = 30000;
// Despesas próprias do cônjuge na comunhão de bens (valor inicial).
export const CONJUGE_CUSTO_MENSAL: Cents = 100000;

// Valores iniciais.
export const FILHO_CUSTO_MENSAL = {
  bebe: 90000, escolaPublica: 30000, escolaParticular: 140000, faculdadePublica: 60000, faculdadeParticular: 200000,
};
export const FILHO_FAIXAS = { bebeAte: 3, escolaAte: 17, saiDeCasaAos: 22 };

// Fração da moradia e do custo de vida paga pelo cônjuge na separação de bens (valor inicial).
export const SEPARACAO_CONTRIBUICAO = 0.5;
// Fração da renda de trabalho do ano paga de pensão (valor inicial).
export const PENSAO_FRACAO = 0.2;

// Encontro e casamento (valores iniciais).
export const CHANCE_CONHECER = 0.25;
export const IDADE_CONHECER: [number, number] = [18, 60];
export const NAMORO_MIN_ANOS = 1;
export const FESTA = { nenhuma: 0, simples: 500000, grande: 6000000 };
// Chance anual de divórcio: base, mais estresse financeiro, mais infelicidade (valores iniciais).
export const DIVORCIO = { base: 0.01, estresse: 0.05, infeliz: 0.05, felicidadeAbaixo: 70 };

// Filhos (valores iniciais).
export const CHANCE_FILHO_TENTANDO = 0.6;
export const CHANCE_FILHO_SURPRESA = 0.05;
export const IDADE_MAX_FILHO = 45;

// Velhice: ajuda entre pais e filhos adultos, em centavos a preços do ano 1 (valores iniciais).
export const VELHICE = { idade: 65, chance: 0.1, ajuda: [500000, 2000000] as [Cents, Cents], pobreAbaixo: 2000000, ricoAcima: 100000000 };
