// Sinal de menos tipográfico (U+2212), como nos valores em reais.
export const horasTexto = (h: number) => `${h < 0 ? '−' : ''}${Math.abs(h)} h`;
