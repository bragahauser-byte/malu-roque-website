"use client";

import { useEffect, useRef, useState } from "react";
import type { Disco } from "@/content/discos";
import { fonteImagem } from "@/lib/imagens";
import { useLingua } from "@/lib/useLingua";
import { Icone } from "@/components/Icone";
import type { Estante, Modo } from "@/lib/estante3d";

/**
 * A ESTANTE (v12, rodada 10) — a coleção de CDs em 3D real (Three.js).
 *
 * A cena fica em lib/estante3d.ts (carregada só nesta página, sob demanda).
 * Aqui ficam o que não é 3D: a ficha do disco, as setas e o contador, o
 * teclado, a lista acessível (leitores de tela escolhem o disco por ela) e
 * a alternativa sem WebGL (as capas em grade).
 *
 * Desktop/tablet: o leque da Belinatti (dois grupos em camadas, frente à
 * direita, verso à esquerda). Celular: o anel do vídeo de referência; tocar na
 * caixa da vez a traz para a frente, grande, e "Voltar à coleção" a devolve.
 *
 * O disco (geometria real, com furo e borda) só aparece com foto verdadeira
 * (campo `disco` em content/discos.ts). Hoje nenhuma: só as caixas.
 */
export function ColecaoCDs({ discos, rotulo }: { discos: Disco[]; rotulo: string }) {
  const { t } = useLingua();
  const n = discos.length;
  const [ativo, setAtivo] = useState(0);
  const [modo, setModo] = useState<Modo>("leque");
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<"carregando" | "pronto" | "sem-3d">("carregando");
  const palco = useRef<HTMLDivElement>(null);
  const estante = useRef<Estante | null>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const d = discos[ativo];

  // cria a cena (uma vez) e troca a composição conforme a largura
  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    let vivo = true;
    const mq = matchMedia("(max-width: 639px)");
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const m0: Modo = mq.matches ? "anel" : "leque";
    setModo(m0);
    const temWebGL = (() => {
      try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        return false;
      }
    })();
    if (!temWebGL) {
      setEstado("sem-3d");
      return;
    }
    (async () => {
      const fonte = getComputedStyle(document.documentElement).getPropertyValue("--gotham").trim() || "sans-serif";
      const [{ criarEstante }] = await Promise.all([
        import("@/lib/estante3d"),
        Promise.all(["700", "500", "400"].map((p) => document.fonts.load(`${p} 40px ${fonte}`).catch(() => null))),
      ]);
      if (!vivo) return;
      const lista = discos.map((x) => ({
        capa: fonteImagem(x.capa).src,
        disco: x.disco ? fonteImagem(x.disco).src : undefined,
        titulo: x.titulo,
        artista: x.artista,
        ano: x.ano,
        faixas: x.faixas,
        lombada: x.lombada,
        tinta: x.tinta,
      }));
      try {
        estante.current = criarEstante(el, lista, {
          modo: m0,
          ativo: 0,
          reduzido,
          fonte,
          aoEscolher: (i) => setAtivo(i),
          aoAbrir: (a) => setAberto(a),
          aoPassar: (i, x, y) => {
            const et = etiqueta.current;
            if (!et) return;
            if (i === null) {
              et.hidden = true;
              return;
            }
            et.hidden = false;
            et.firstElementChild!.textContent = discos[i].titulo;
            et.lastElementChild!.textContent = discos[i].artista;
            et.style.transform = `translate(${Math.round(x + 16)}px, ${Math.round(y + 18)}px)`;
          },
        });
        setEstado("pronto");
      } catch {
        setEstado("sem-3d");
      }
    })();
    const trocar = () => {
      const m: Modo = mq.matches ? "anel" : "leque";
      setModo(m);
      setAberto(false);
      estante.current?.modo(m);
    };
    mq.addEventListener("change", trocar);
    // a troca de lado (visível ↔ simbólico) muda a cor da base e da sombra
    const obs = new MutationObserver(() => estante.current?.cores());
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mundo"] });
    return () => {
      vivo = false;
      mq.removeEventListener("change", trocar);
      obs.disconnect();
      estante.current?.destruir();
      estante.current = null;
    };
  }, [discos]);

  /** vai até o disco j pelo caminho mais curto (a coleção é circular) */
  const escolher = (j: number) => {
    const alvo = ((j % n) + n) % n;
    setAtivo(alvo);
    const e = estante.current;
    if (!e) return;
    const p = e.posicao();
    let delta = (((alvo - p) % n) + n) % n;
    if (delta > n / 2) delta -= n;
    e.ir(Math.round(p + delta));
  };
  const andar = (passos: number) => {
    const e = estante.current;
    if (e) e.andar(passos);
    else setAtivo((a) => (((a + passos) % n) + n) % n);
  };

  const teclas = (ev: React.KeyboardEvent) => {
    if (ev.key === "Escape" && aberto) {
      estante.current?.fechar();
      ev.preventDefault();
      return;
    }
    if (ev.key === "Enter" && modo === "anel" && !aberto && ev.target === palco.current) {
      estante.current?.abrir();
      ev.preventDefault();
      return;
    }
    if (aberto) return;
    const mov = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (mov) {
      ev.preventDefault();
      andar(mov);
    } else if (ev.key === "Home" || ev.key === "End") {
      ev.preventDefault();
      escolher(ev.key === "Home" ? 0 : n - 1);
    }
  };

  return (
    <div className={`colecao colecao--${modo} ${aberto ? "colecao--aberta" : ""}`}>
      <p id="estante-ajuda" className="sr-only">
        {modo === "anel"
          ? t("Setas para girar o anel, Enter para abrir o disco da vez, Esc para voltar.", "Arrow keys turn the ring, Enter opens the current record, Esc goes back.")
          : t("Setas para passar os discos; Início e Fim vão ao primeiro e ao último.", "Arrow keys move through the records; Home and End go to the first and last.")}
      </p>
      <div
        className={`estante estante--${modo} estante--${estado}`}
        ref={palco}
        role="group"
        aria-label={rotulo}
        aria-roledescription={t("coleção em 3D", "3D collection")}
        aria-describedby="estante-ajuda"
        tabIndex={estado === "pronto" ? 0 : -1}
        onKeyDown={teclas}
      >
        {estado === "sem-3d" && (
          <ul className="estante__plana">
            {discos.map((x, i) => {
              const f = fonteImagem(x.capa);
              return (
                <li key={x.capa}>
                  <button type="button" aria-pressed={i === ativo} onClick={() => setAtivo(i)}>
                    <img src={f.src} srcSet={f.srcSet} sizes="200px" alt="" loading="lazy" decoding="async" />
                    <span className="sr-only">{`${x.titulo}, ${x.artista}`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="estante__etiqueta" ref={etiqueta} hidden aria-hidden="true">
          <b />
          <span />
        </div>
        {modo === "anel" && aberto && (
          <button type="button" className="estante__fechar" onClick={() => estante.current?.fechar()}>
            <Icone nome="seta-esquerda" /> {t("Voltar à coleção", "Back to the collection")}
          </button>
        )}
      </div>

      {/* escolha acessível: leitores de tela e teclado escolhem o disco pela lista */}
      <ul className="sr-only" aria-label={t("Discos da coleção", "Records in the collection")}>
        {discos.map((x, i) => (
          <li key={x.capa}>
            <button type="button" aria-pressed={i === ativo} onClick={() => escolher(i)}>
              {`${x.titulo}, ${x.artista}, ${x.ano}`}
            </button>
          </li>
        ))}
      </ul>

      <div className="colecao__controles">
        <button type="button" className="colecao__seta" onClick={() => andar(-1)} disabled={aberto} aria-label={t("Disco anterior", "Previous record")}>
          <Icone nome="seta-esquerda" />
        </button>
        <p className="rotulo colecao__contador" aria-hidden="true">
          {String(ativo + 1).padStart(2, "0")} <span className="suave">/ {String(n).padStart(2, "0")}</span>
        </p>
        <button type="button" className="colecao__seta" onClick={() => andar(1)} disabled={aberto} aria-label={t("Próximo disco", "Next record")}>
          <Icone nome="seta-direita" />
        </button>
        {modo === "anel" && !aberto && estado === "pronto" && (
          <button type="button" className="botao colecao__abrir" onClick={() => estante.current?.abrir()}>
            {t("Ver este disco", "See this record")}
          </button>
        )}
      </div>

      <div className="ficha-disco" aria-live="polite" key={d.capa}>
        <p className="rotulo suave">
          {String(ativo + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </p>
        <h3 className="ficha-disco__titulo">{d.titulo}</h3>
        <p className="chapeu ficha-disco__artista">{d.artista}</p>
        <p className="ui suave">
          {t("Lançado em", "Released in")} {d.ano}
        </p>
        <div className="ficha-disco__faixas">
          <p className="rotulo suave">{t("Faixas conhecidas do disco", "Well-known tracks")}</p>
          <ol>
            {d.faixas.map((faixa) => (
              <li key={faixa}>{faixa}</li>
            ))}
          </ol>
        </div>
        {d.nota && <p className="ficha-disco__nota">{d.nota}</p>}
      </div>
    </div>
  );
}
