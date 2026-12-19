"use client";

import { useEffect, useRef, useState } from "react";
import { ENCERRAMENTOS } from "@/content/encerramentos";
import { aoMudarEncerramento, escolhaAtual, iniciarEncerramento } from "@/lib/encerramento";
import { fonteImagem } from "@/lib/imagens";
import type { Mundo } from "@/lib/mundo";

/**
 * A imagem da frase de encerramento de um lado (rodapé). O espaço é o mesmo
 * para todas (a forma e a largura em "em" da Frase): trocar a imagem não
 * mexe no layout. A troca é um fade curto: a imagem nova entra por cima,
 * só depois de carregada, e a anterior sai em seguida.
 */
export function ImagemEncerramento({ lado }: { lado: Mundo }) {
  const lista = ENCERRAMENTOS[lado];
  const [k, setK] = useState(() => escolhaAtual()[lado]); // igual no servidor e na hidratação
  const [camadas, setCamadas] = useState<{ chave: string; id: number; pronta: boolean }[]>(() => [{ chave: lista[k], id: 0, pronta: true }]);
  const id = useRef(0);

  useEffect(() => {
    const ler = () => setK(escolhaAtual()[lado]);
    const sair = aoMudarEncerramento(ler);
    iniciarEncerramento();
    ler();
    return sair;
  }, [lado]);

  useEffect(() => {
    const chave = lista[k];
    setCamadas((c) => (c[c.length - 1].chave === chave ? c : [...c.slice(-1), { chave, id: ++id.current, pronta: false }]));
  }, [k, lista]);

  const pronta = (i: number) => {
    setCamadas((c) => c.map((x) => (x.id === i ? { ...x, pronta: true } : x)));
    // a anterior fica por baixo até o fim do fade (o tempo do CSS)
    window.setTimeout(() => setCamadas((c) => (c.length > 1 && c[c.length - 1].id === i ? c.slice(-1) : c)), 700);
  };

  return (
    <>
      {camadas.map((c) => {
        const f = fonteImagem(c.chave);
        return (
          <img
            key={c.id}
            src={f.src}
            srcSet={f.srcSet}
            sizes="240px"
            alt=""
            loading="lazy"
            decoding="async"
            className={`frase__camada ${c.pronta ? "frase__camada--pronta" : ""}`}
            onLoad={c.pronta ? undefined : () => pronta(c.id)}
            ref={(el) => {
              // já em cache: o load pode ter acontecido antes do React ligar o evento
              if (el && !c.pronta && el.complete && el.naturalWidth) queueMicrotask(() => pronta(c.id));
            }}
          />
        );
      })}
    </>
  );
}
