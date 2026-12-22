"use client";

import { useState } from "react";
import { perfilEm } from "@/content/perfil";
import { useLingua } from "@/lib/useLingua";
import { vozesEm } from "@/content/vozes";
import { Lado } from "./Lado";
import { Obra } from "./Obra";
import { obra as obraEm } from "@/content/arte";
import { Arco } from "./Arco";
import { FormaTema } from "./FormaTema";

/**
 * Temas de atuação: lista com pequenas formas de cor (FormaTema.tsx; homenagem à lista
 * de programas da Obama Foundation). Ao passar o mouse, focar ou tocar,
 * o tema se abre e o arco ao lado troca de obra.
 */
export function Temas() {
  const { l } = useLingua();
  const { temas } = perfilEm(l);
  const [ativo, setAtivo] = useState(0);
  const obra = obraEm(temas[ativo].imagem, l);
  return (
    <div className="temas grade">
      <ul className="temas__lista">
        {temas.map((t, i) => (
          <li key={t.titulo} className={i === ativo ? "temas__li--ativo" : ""}>
            <button
              className="temas__item"
              aria-expanded={i === ativo}
              onPointerEnter={(e) => e.pointerType === "mouse" && setAtivo(i)}
              onFocus={() => setAtivo(i)}
              onClick={() => setAtivo(i)}
            >
              <span className="rotulo temas__n">{String(i + 1).padStart(2, "0")}</span>
              <FormaTema forma={t.forma} tom={t.tom} className="temas__forma" />
              <span className="temas__titulo">{t.titulo}</span>
            </button>
            <div className="temas__texto" hidden={i !== ativo}>
              <p>
                <Lado v={t.texto} s={vozesEm(l).temas[i]} />
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="temas__arco" aria-hidden="true">
        <Arco>
          {temas.map((t, i) => (
            <Obra key={t.titulo} chave={t.imagem} alt="" className={i === ativo ? "ativa" : ""} tamanhos="(max-width: 1023px) 0px, 30vw" />
          ))}
        </Arco>
        <p className="credito">
          {obra.artista}, <em>{obra.titulo}</em> ({obra.ano})
        </p>
      </div>
    </div>
  );
}
