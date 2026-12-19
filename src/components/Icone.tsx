/**
 * Ícones do site: Feather Icons, traço 2,2 (a seleção do Gabriel no Figma,
 * arquivo Mindflow, página "portfolio", nós 640:2102–640:2130). Os traçados
 * abaixo são os exportados de lá, sem retoque: grade 24 × 24, pontas e
 * junções arredondadas.
 *
 * Um só desenho para o site inteiro; muda só a direção, conforme a função:
 *   seta-direita   → ir para outra página ou seção (avançar, atravessar)
 *   seta-esquerda  → voltar (ao caderno, ao destino anterior)
 *   seta-baixo     → descer na mesma página
 *   seta-diagonal  → sai do site (WhatsApp, redes, fontes externas)
 *   menu / fechar  → a folha do menu no celular
 *   volume         → a faixa que está tocando na estante de CDs
 *
 * Tamanho em em (acompanha o texto ao lado, ver .icone em base.css);
 * sempre decorativo: quem dá o nome à ação é o texto ou o aria-label.
 */
const TRACOS = {
  "seta-direita": ["M5 12H19", "M12 5L19 12L12 19"],
  "seta-esquerda": ["M19 12H5", "M12 19L5 12L12 5"],
  "seta-cima": ["M12 19V5", "M5 12L12 5L19 12"],
  "seta-baixo": ["M12 5V19", "M19 12L12 19L5 12"],
  "seta-diagonal": ["M7 17L17 7", "M7 7H17V17"],
  "seta-diagonal-esquerda": ["M17 17L7 7", "M7 17V7H17"],
  "seta-baixo-direita": ["M7 7L17 17", "M17 7V17H7"],
  "seta-baixo-esquerda": ["M17 7L7 17", "M17 17H7V7"],
  fechar: ["M18 6L6 18", "M6 6L18 18"],
  menu: ["M3 12H21", "M3 6H21", "M3 18H21"],
  // a faixa que está tocando na estante de CDs (Feather volume-2)
  volume: ["M11 5L6 9H2V15H6L11 19V5Z", "M19.07 4.93A10 10 0 0 1 19.07 19.07", "M15.54 8.46A5 5 0 0 1 15.54 15.53"],
} as const;

export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome, className = "" }: { nome: NomeIcone; className?: string }) {
  return (
    <svg
      className={`icone icone--${nome} ${className}`}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {TRACOS[nome].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
