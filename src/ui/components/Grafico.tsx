// Gráfico de linha simples (SVG responsivo) para o histórico do índice de um ativo.
export function Grafico({ pontos, rotulo }: { pontos: number[]; rotulo: string }) {
  if (pontos.length < 2) return <p className="rotulo">Sem histórico ainda.</p>;
  const min = Math.min(...pontos);
  const max = Math.max(...pontos);
  const faixa = max - min || 1;
  const largura = 100;
  const altura = 48;
  const margem = 3;
  const coords = pontos
    .map((p, i) => {
      const x = (i / (pontos.length - 1)) * largura;
      const y = altura - margem - ((p - min) / faixa) * (altura - 2 * margem);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
  return (
    <svg className="grafico" role="img" aria-label={rotulo} viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio="none" width="100%" height={altura}>
      <polyline points={coords} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
