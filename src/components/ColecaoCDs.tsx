"use client";

import { useEffect, useRef, useState } from "react";
import type { Disco } from "@/content/discos";
import cds from "@/content/cds.json";
import { asset } from "@/lib/asset";
import { fonteImagem } from "@/lib/imagens";
import { useLingua } from "@/lib/useLingua";
import { Icone } from "@/components/Icone";
import type { Estante, EstadoFoco, Modo } from "@/lib/estante3d";

type Edicao = { edicao: { pais: string | null; data: string | null; pagina: string }; bandeja: boolean };
const edicoes = cds as unknown as Record<string, Edicao>;

/**
 * A ESTANTE (v13, rodada 11) — os quinze CDs como objetos físicos em 3D.
 *
 * A cena fica em lib/estante3d.ts (Three.js, carregado só nesta página). Cada
 * caixa usa as digitalizações da própria edição em CD (frente, verso com as
 * lombadas, face do disco e, quando existe, a bandeja): ver content/cds.json.
 *
 * Aqui ficam o que não é 3D: a ficha do disco, as setas, os botões do disco em
 * destaque (verso, abrir a caixa, voltar), o teclado, a lista acessível e a
 * alternativa sem WebGL (as capas em grade).
 */
export function ColecaoCDs({ discos, rotulo }: { discos: Disco[]; rotulo: string }) {
  const { t } = useLingua();
  const n = discos.length;
  const [ativo, setAtivo] = useState(0);
  const [modo, setModo] = useState<Modo>("leque");
  const [foco, setFoco] = useState<EstadoFoco>({ aberto: false, virado: false, tampa: false });
  const [estado, setEstado] = useState<"carregando" | "pronto" | "sem-3d">("carregando");
  const palco = useRef<HTMLDivElement>(null);
  const estante = useRef<Estante | null>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const d = discos[ativo];
  const ed = edicoes[d.capa]?.edicao;
  const lugar = ed ? [ed.pais === "XE" ? t("Europa", "Europe") : ed.pais, ed.data?.slice(0, 4)].filter(Boolean).join(", ") : "";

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
      const { criarEstante } = await import("@/lib/estante3d");
      if (!vivo) return;
      const pasta = (k: string) => asset(`/img/cds/${k}/`);
      const lista = discos.map((x) => ({
        frente: pasta(x.capa) + "frente.webp",
        verso: pasta(x.capa) + "verso.webp",
        disco: pasta(x.capa) + "disco.webp",
        bandeja: edicoes[x.capa]?.bandeja ? pasta(x.capa) + "bandeja.webp" : undefined,
        titulo: x.titulo,
        artista: x.artista,
        lombada: x.lombada,
      }));
      try {
        estante.current = criarEstante(el, lista, {
          modo: m0,
          ativo: 0,
          reduzido,
          aoEscolher: (i) => setAtivo(i),
          aoFoco: (e) => setFoco(e),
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
      estante.current?.modo(m);
    };
    mq.addEventListener("change", trocar);
    // a troca de lado (visível ↔ simbólico) muda o fundo, a base e a sombra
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
    if (ev.target !== palco.current) return;
    if (ev.key === "Escape" && foco.aberto) {
      estante.current?.fechar();
      ev.preventDefault();
    } else if (ev.key === "Enter" || ev.key === " ") {
      if (foco.aberto) estante.current?.virar();
      else estante.current?.abrir();
      ev.preventDefault();
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
      ev.preventDefault();
      andar(ev.key === "ArrowRight" ? 1 : -1);
    } else if (ev.key === "Home" || ev.key === "End") {
      ev.preventDefault();
      escolher(ev.key === "Home" ? 0 : n - 1);
    }
  };

  return (
    <div className={`colecao colecao--${modo} ${foco.aberto ? "colecao--aberta" : ""}`}>
      <p id="estante-ajuda" className="sr-only">
        {t(
          "Setas para passar os discos, Enter para ver o disco da vez de perto (Enter de novo vira a caixa), Esc para voltar à coleção.",
          "Arrow keys move through the records, Enter brings the current one up close (Enter again turns the case over), Esc goes back to the collection.",
        )}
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
      </div>

      {foco.aberto && (
        <div className="estante__foco">
          <button type="button" className="estante__botao estante__botao--forte" onClick={() => estante.current?.fechar()}>
            <Icone nome="seta-esquerda" /> {t("Voltar à coleção", "Back to the collection")}
          </button>
          <button type="button" className="estante__botao" onClick={() => estante.current?.virar()} aria-pressed={foco.virado}>
            {foco.virado ? t("Ver a frente", "See the front") : t("Ver o verso", "See the back")}
          </button>
          <button type="button" className="estante__botao" onClick={() => estante.current?.tampa()} aria-pressed={foco.tampa}>
            {foco.tampa ? t("Fechar a caixa", "Close the case") : t("Abrir a caixa", "Open the case")}
          </button>
        </div>
      )}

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
        <button type="button" className="colecao__seta" onClick={() => andar(-1)} aria-label={t("Disco anterior", "Previous record")}>
          <Icone nome="seta-esquerda" />
        </button>
        <p className="rotulo colecao__contador" aria-hidden="true">
          {String(ativo + 1).padStart(2, "0")} <span className="suave">/ {String(n).padStart(2, "0")}</span>
        </p>
        <button type="button" className="colecao__seta" onClick={() => andar(1)} aria-label={t("Próximo disco", "Next record")}>
          <Icone nome="seta-direita" />
        </button>
        {!foco.aberto && estado === "pronto" && (
          <button type="button" className="botao colecao__abrir" onClick={() => estante.current?.abrir()}>
            {t("Ver de perto", "See up close")}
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
        {ed && (
          <p className="ui suave ficha-disco__edicao">
            {t("Caixa e disco da edição em CD", "Case and disc from the CD edition")}
            {lugar && ` (${lugar})`}
            {" · "}
            <a href={ed.pagina} target="_blank" rel="noopener noreferrer">
              MusicBrainz
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
