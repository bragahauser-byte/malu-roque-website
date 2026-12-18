import type { ReactNode } from "react";

/**
 * UMA FRASE, DUAS VOZES (v9).
 * O site tem dois lados, e cada um tem a sua linguagem: o VISÍVEL é claro,
 * acolhedor e informativo; o SIMBÓLICO é mais autoral e poético. Este
 * componente coloca as duas versões no mesmo elemento (um título, um
 * parágrafo, um botão); o CSS mostra só a do lado atual (.so-visivel /
 * .so-simbolico em base.css). Como a troca acontece DENTRO do elemento,
 * ids, aria-labelledby e a hierarquia de títulos não se duplicam, e o
 * nome acessível é sempre o da versão à vista.
 *
 * Regra: muda a linguagem, nunca a informação. Dados de atendimento,
 * formação, contato e avisos clínicos ficam iguais nos dois lados.
 */
export function Lado({ v, s }: { v: ReactNode; s: ReactNode }) {
  return (
    <>
      <span className="so-visivel">{v}</span>
      <span className="so-simbolico">{s}</span>
    </>
  );
}
