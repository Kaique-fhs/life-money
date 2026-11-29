import type { CarTier, Tier4 } from '../../../engine/types';

export const menos = (n: number): string => `−${Math.abs(n)}`;
export const NOME_TIER: Record<Tier4, string> = { economica: 'econômica', padrao: 'padrão', premium: 'premium', luxo: 'de luxo' };
export const NOME_CARRO: Record<CarTier, string> = { popular: 'popular', medio: 'médio', luxo: 'de luxo' };
export const TIERS: Tier4[] = ['economica', 'padrao', 'premium', 'luxo'];
export const CARROS: CarTier[] = ['popular', 'medio', 'luxo'];
