"use client";

import { useEffect, useState } from "react";

/**
 * OVERLAY DA GRADE — só em desenvolvimento (npm run dev).
 *
 * Mostra as colunas, as calhas e as margens da grade do site (12/8/4 colunas,
 * tokens --cols, --margem, --calha, --largura-max) por cima da página, para
 * conferir o alinhamento. Liga e desliga com Ctrl+Shift+G ou com ?grade na
 * URL; a escolha fica guardada no localStorage.
 *
 * Na versão publicada (next build) NODE_ENV é "production": o componente
 * devolve null e o bloco abaixo é eliminado do pacote, então o overlay não
 * existe no site no ar.
 */
export function GradeDebug() {
  if (process.env.NODE_ENV === "production") return null;
  return <Overlay />;
}

function Overlay() {
  const [ligada, setLigada] = useState(false);
  const [cols, setCols] = useState(12);

  useEffect(() => {
    setLigada(new URLSearchParams(location.search).has("grade") || localStorage.getItem("malu-grade") === "1");
    const medir = () => setCols(parseInt(getComputedStyle(document.documentElement).getPropertyValue("--cols")) || 12);
    medir();
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        setLigada((v) => {
          localStorage.setItem("malu-grade", v ? "0" : "1");
          return !v;
        });
      }
    };
    addEventListener("resize", medir);
    addEventListener("keydown", tecla);
    return () => {
      removeEventListener("resize", medir);
      removeEventListener("keydown", tecla);
    };
  }, []);

  if (!ligada) return null;
  return (
    <div className="grade-debug" aria-hidden="true">
      <div className="grade grade-debug__grade">
        {Array.from({ length: cols }, (_, i) => (
          <span key={i} className="grade-debug__coluna">
            <b>{i + 1}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
