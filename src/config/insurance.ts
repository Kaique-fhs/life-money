// Valores iniciais de balanceamento dos seguros (Plano 5).
export type InsuranceId = 'saude' | 'auto' | 'residencial' | 'vida';

export const SEGUROS: Record<InsuranceId, { nome: string; protege: string }> = {
  saude: { nome: 'Plano de saúde', protege: 'metade da perda de saúde e do custo de doença, acidente e filho doente' },
  auto: { nome: 'Seguro auto', protege: 'custo de batida de carro, com franquia' },
  residencial: { nome: 'Seguro residencial', protege: 'conserto (parte) e enchente ou incêndio (tudo)' },
  vida: { nome: 'Seguro de vida', protege: 'legado para a família e custo de morte na família' },
};

export const PLANO_SAUDE_MENSAL = 45000;            // valor inicial (centavos, passa por price)
export const PLANO_SAUDE_POR_FILHO_MENSAL = 15000;  // valor inicial
export const SEGURO_AUTO_FRACAO = 0.04;             // valor inicial: do valor do carro, ao ano
export const SEGURO_RESIDENCIAL_FRACAO = 0.001;     // valor inicial: do valor da casa própria, ao ano
export const SEGURO_RESIDENCIAL_MIN_ANUAL = 30000;  // valor inicial (inquilino paga o mínimo)
export const SEGURO_VIDA_MENSAL = 5000;             // valor inicial
export const SEGURO_VIDA_COBERTURA = 50000000;      // valor inicial (legado, passa por price)
