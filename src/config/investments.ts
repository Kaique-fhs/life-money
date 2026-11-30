import type { AssetId, Phase, Tier4 } from '../engine/types';

export type AssetClass = 'renda_fixa' | 'acao' | 'fii' | 'cripto' | 'ouro';

// Todos os valores abaixo são valores iniciais de balanceamento.
export const ATIVOS: Record<AssetId, {
  nome: string; classe: AssetClass; setor?: string; dividendos?: number; tendencia?: number; vol?: number; aluguel?: number;
}> = {
  tesouro_selic: { nome: 'Tesouro Selic', classe: 'renda_fixa' },
  tesouro_ipca: { nome: 'Tesouro IPCA+', classe: 'renda_fixa' },
  cdb: { nome: 'CDB Banco Aurora (FGC)', classe: 'renda_fixa' },
  vitalis: { nome: 'Vitalis Saúde', classe: 'acao', setor: 'saúde', dividendos: 0.02, tendencia: 0.02, vol: 0.10 },
  nuvra: { nome: 'Nuvra Tecnologia', classe: 'acao', setor: 'tecnologia', dividendos: 0, tendencia: 0.05, vol: 0.20 },
  aurora: { nome: 'Banco Aurora', classe: 'acao', setor: 'banco', dividendos: 0.06, tendencia: 0, vol: 0.10 },
  voltara: { nome: 'Voltara Energia', classe: 'acao', setor: 'energia', dividendos: 0.07, tendencia: 0, vol: 0.08 },
  ipe: { nome: 'Lojas Ipê', classe: 'acao', setor: 'varejo', dividendos: 0.03, tendencia: -0.01, vol: 0.12 },
  terrafertil: { nome: 'Terrafértil Agro', classe: 'acao', setor: 'agro', dividendos: 0.04, tendencia: 0.02, vol: 0.10 },
  fii_logos: { nome: 'Logos Logística', classe: 'fii', aluguel: 0.09 },
  fii_praca: { nome: 'Praça Shoppings', classe: 'fii', aluguel: 0.095 },
  fii_torre: { nome: 'Torre Lajes', classe: 'fii', aluguel: 0.085 },
  bitnova: { nome: 'BitNova', classe: 'cripto' },
  lumacoin: { nome: 'LumaCoin', classe: 'cripto' },
  ouro: { nome: 'Ouro', classe: 'ouro' },
};

export const IR_INVESTIMENTO = 0.15; // sobre o lucro na venda
export const IR_ALUGUEL = 0.15;
export const CORRETAGEM_IMOVEL = 0.06;
export const CDB_PERCENTUAL_CDI = 1.05;
export const IPCA_MAIS_JURO = 0.055;

// Retorno anual por fase (valores iniciais de balanceamento).
export const MERCADO_ACOES: Record<Phase, [number, number]> = { normal: [-0.05, 0.2], crise: [-0.4, -0.2], euforia: [0.2, 0.4] };
export const FII_PRECO: Record<Phase, [number, number]> = { normal: [-0.05, 0.06], crise: [-0.15, -0.05], euforia: [0.05, 0.12] };
export const CRIPTO = {
  chanceDez: 0.03, retornoDez: 9, chanceZera: 0.03, retornoZera: -0.95,
  faixa: { normal: [-0.5, 1], crise: [-0.7, -0.3], euforia: [0.3, 1.5] } as Record<Phase, [number, number]>,
};
export const OURO = { faixa: [-0.05, 0.08] as [number, number], bonusCrise: 0.1 }; // retorno = IPCA + sorteio (+ bônus na crise)
export const IPCA_MAIS_MARCACAO: [number, number] = [-0.03, 0.03];

// Imóveis: aluguel bruto sobre o valor; valorização somada ao IPCA.
export const IMOVEL_ALUGUEL: Record<Tier4, number> = { economica: 0.07, padrao: 0.06, premium: 0.05, luxo: 0.03 };
export const IMOVEL_VALORIZACAO: Record<Tier4, number> = { economica: -0.01, padrao: 0, premium: 0.015, luxo: 0 };
export const IMOVEL_CRISE: Record<Tier4, number> = { economica: -0.15, padrao: -0.05, premium: -0.05, luxo: -0.05 };
export const IMOVEL_EUFORIA = 0.05;
