import type { ElementType } from "react";

/**
 * Título editorial.
 * Use *asteriscos* para o destaque ("Entre o *visível*") e | para quebrar a linha.
 * `simbolico`: outra versão do título para o lado simbólico (ver Lado.tsx);
 * as duas ficam no mesmo elemento, e o CSS mostra a do lado atual.
 * Aparece uma vez, com a mesma revelação discreta do resto do site.
 */
export function Palavras({ texto, simbolico, como: Tag = "h2", className = "", id }: { texto: string; simbolico?: string; como?: ElementType; className?: string; id?: string }) {
  const linhas = (t: string) =>
    t.split("|").map((linha, i) => (
      <span key={i} className="titulo__linha">
        {linha
          .trim()
          .split(/(\*[^*]+\*)/)
          .filter(Boolean)
          .map((parte, k) => (parte.startsWith("*") ? <em key={k}>{parte.slice(1, -1)}</em> : <span key={k}>{parte}</span>))}
      </span>
    ));
  return (
    <Tag className={`titulo revelar ${className}`} id={id}>
      {simbolico ? (
        <>
          <span className="titulo__lado so-visivel">{linhas(texto)}</span>
          <span className="titulo__lado so-simbolico">{linhas(simbolico)}</span>
        </>
      ) : (
        linhas(texto)
      )}
    </Tag>
  );
}
