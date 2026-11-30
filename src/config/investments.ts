import type { AssetId } from '../engine/types';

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
