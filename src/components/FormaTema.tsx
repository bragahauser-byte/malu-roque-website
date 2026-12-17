import { useId } from "react";

/**
 * As pequenas formas dos Temas de atuação.
 *
 * Uma coleção, não seis símbolos soltos: todas na mesma caixa de 32 × 32,
 * com a MESMA luz (vinda do alto à esquerda, em coordenadas da caixa, então
 * o brilho cai no mesmo ponto em todas), três tons de uma cor só e nenhum
 * contorno. O volume vem do degradê (luz → cor → sombra da própria cor) e de
 * um brilho pequeno; a sombra projetada fica no CSS (.forma-tema), tingida
 * com a sombra da cor, nunca preta.
 *
 * Tamanho óptico: as silhuetas não têm a mesma área matemática, têm o mesmo
 * peso visual. O círculo é a referência (raio 11); quadrado e losango, que
 * pesam mais por causa das quinas, ficam um pouco menores; estrela, meia-lua e
 * gota, que têm menos massa, ocupam mais da caixa. A meia-lua tem o centro de
 * massa no meio da caixa (não a base), para alinhar com o título.
 *
 * Cores: as quatro da identidade (lilás, amarelo, rosa e menta, ver
 * tokens.css), cada uma no tom do site como cor principal, com uma luz e uma
 * sombra derivadas dela.
 */
export type Forma = "circulo" | "losango" | "quadrado" | "estrela" | "meia-lua" | "gota";
export type Tom = "lilas" | "amarelo" | "verde" | "rosa";

const TONS: Record<Tom, [luz: string, cor: string, sombra: string]> = {
  lilas: ["#f1f0ff", "#b8b7fb", "#8784e6"],
  amarelo: ["#fff4cc", "#f0ce5b", "#d2a233"],
  verde: ["#d8f7e5", "#8adfb2", "#4cb681"],
  rosa: ["#ffe3fb", "#f897f0", "#d96bd2"],
};

/* desenhos (caixa 32 × 32, centro em 16,16) */
const DESENHOS: Record<Forma, string> = {
  circulo: "M16 5a11 11 0 1 1 0 22a11 11 0 1 1 0-22Z",
  quadrado: "M11.4 6h9.2a5.4 5.4 0 0 1 5.4 5.4v9.2a5.4 5.4 0 0 1-5.4 5.4h-9.2a5.4 5.4 0 0 1-5.4-5.4v-9.2A5.4 5.4 0 0 1 11.4 6Z",
  losango: "M13.6 4.4a3.4 3.4 0 0 1 4.8 0l9.2 9.2a3.4 3.4 0 0 1 0 4.8l-9.2 9.2a3.4 3.4 0 0 1-4.8 0l-9.2-9.2a3.4 3.4 0 0 1 0-4.8Z",
  estrela: "M16 2.5Q18.9 13.1 29.5 16Q18.9 18.9 16 29.5Q13.1 18.9 2.5 16Q13.1 13.1 16 2.5Z",
  "meia-lua": "M4.5 21.5a2 2 0 0 1-2-2.1A13.5 13.5 0 0 1 29.5 19.4a2 2 0 0 1-2 2.1Z",
  gota: "M16 3.5C19.5 8.6 25.2 14 25.2 19.6a9.2 9.2 0 0 1-18.4 0C6.8 14 12.5 8.6 16 3.5Z",
};

export function FormaTema({ forma, tom, className = "" }: { forma: Forma; tom: Tom; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [luz, cor, sombra] = TONS[tom];
  const d = DESENHOS[forma];
  return (
    <svg
      className={`forma-tema ${className}`}
      viewBox="0 0 32 32"
      width="32"
      height="32"
      aria-hidden="true"
      focusable="false"
      style={{ "--forma-sombra": sombra } as React.CSSProperties}
    >
      <defs>
        {/* corpo: a luz entra pelo alto à esquerda e a cor escurece na própria sombra */}
        <radialGradient id={`c${id}`} gradientUnits="userSpaceOnUse" cx="11" cy="9" r="23">
          <stop offset="0" stopColor={luz} />
          <stop offset="0.42" stopColor={cor} />
          <stop offset="1" stopColor={sombra} />
        </radialGradient>
        {/* brilho: pequeno, suave, no mesmo ponto em todas as formas */}
        <radialGradient id={`b${id}`} gradientUnits="userSpaceOnUse" cx="11.5" cy="10" r="6.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={d} fill={`url(#c${id})`} />
      <path d={d} fill={`url(#b${id})`} />
    </svg>
  );
}
