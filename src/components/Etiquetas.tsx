/** Palavras em blocos de cor, empilhadas em escada (motivo gráfico do site). */
export function Etiquetas({ itens, cores, className = "" }: { itens: string[]; cores?: string[]; className?: string }) {
  const paleta = cores ?? ["var(--rosa)", "var(--amarelo)", "var(--lilas)"];
  // largura do conjunto em em: palavra (≈ 0,52 em por letra na Georgia) + recuo da escada + respiro da etiqueta
  const medida = Math.max(...itens.map((t, i) => t.length * 0.52 + Math.min(i, 2) * 1.5 + 0.9));
  return (
    <span className={`etiquetas ${className}`} style={{ "--etiquetas-medida": medida.toFixed(2) } as React.CSSProperties}>
      {itens.map((t, i) => (
        <span key={t + i} style={{ "--c": paleta[i % paleta.length] } as React.CSSProperties}>
          {t}
        </span>
      ))}
    </span>
  );
}
