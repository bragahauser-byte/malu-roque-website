"use client";

import { useEffect, useRef, useState } from "react";
import type { Disco } from "@/content/discos";
import cds from "@/content/cds.json";
import { asset } from "@/lib/asset";
import { fonteImagem } from "@/lib/imagens";
import { useLingua } from "@/lib/useLingua";
import { Icone } from "@/components/Icone";
import type { Estante } from "@/lib/estante3d";

type Faixa = { titulo: string; duracao: number; previa: string | null };
type Edicao = {
  edicao: { pais: string | null; data: string | null; pagina: string };
  bandeja: boolean;
  apple: { url: string; genero: string };
  faixas: Faixa[];
};
const edicoes = cds as unknown as Record<string, Edicao>;

const generos: Record<string, [string, string]> = {
  Alternative: ["Alternativo", "Alternative"],
  Rock: ["Rock", "Rock"],
  "Indie Rock": ["Indie rock", "Indie rock"],
  "R&B/Soul": ["R&B/soul", "R&B/soul"],
  Pop: ["Pop", "Pop"],
};
const tempo = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * A ESTANTE (v14, rodada 12) — os quinze CDs como objetos físicos em 3D.
 *
 * A cena fica em lib/estante3d.ts (Three.js, carregado só nesta página): a
 * fileira que anda devagar, o voo até o destaque, a caixa que abre e o CD que
 * gira enquanto toca. Aqui ficam o que não é 3D: a ficha do disco aberto
 * (faixas, tocar, aleatório), o áudio (prévias de 30 s da Apple Music), as
 * setas, o teclado, a lista acessível e a alternativa sem WebGL.
 */
export function ColecaoCDs({ discos, rotulo }: { discos: Disco[]; rotulo: string }) {
  const { t, l: lingua } = useLingua();
  const n = discos.length;
  const [centro, setCentro] = useState(0);
  const [aberto, setAberto] = useState<number | null>(null);
  const [tocando, setTocando] = useState(false);
  const [faixa, setFaixa] = useState(0);
  const [aleatorio, setAleatorio] = useState(false);
  const [estado, setEstado] = useState<"carregando" | "pronto" | "sem-3d">("carregando");
  const palco = useRef<HTMLDivElement>(null);
  const estante = useRef<Estante | null>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const tocarBtn = useRef<HTMLButtonElement>(null);

  const d = aberto !== null ? discos[aberto] : null;
  const ed = d ? edicoes[d.capa] : null;
  const faixas = ed?.faixas ?? [];

  // ── áudio ──
  const tocarFaixa = (k: number) => {
    const a = audio.current;
    const f = faixas[k];
    if (!a || !f?.previa) return;
    setFaixa(k);
    a.src = f.previa;
    estante.current?.tocar(true);
    setTocando(true);
    a.play().catch(() => {
      setTocando(false);
      estante.current?.tocar(false);
    });
  };
  const pausar = () => {
    audio.current?.pause();
    setTocando(false);
    estante.current?.tocar(false);
  };
  const alternar = () => {
    const a = audio.current;
    if (!a) return;
    if (tocando) return pausar();
    if (a.src && faixas[faixa]?.previa === a.src && a.currentTime > 0 && !a.ended) {
      estante.current?.tocar(true);
      setTocando(true);
      a.play().catch(() => pausar());
    } else tocarFaixa(faixa);
  };
  const sortear = () => {
    setAleatorio(true);
    tocarFaixa(Math.floor(Math.random() * faixas.length));
  };
  const proxima = () => {
    if (!faixas.length) return;
    const k = aleatorio ? Math.floor(Math.random() * faixas.length) : faixa + 1;
    if (k < faixas.length) tocarFaixa(k);
    else {
      pausar();
      setFaixa(0);
    }
  };

  // ── abrir / voltar ──
  const abrir = (i: number) => {
    audio.current?.pause();
    setTocando(false);
    setFaixa(0);
    setAleatorio(false);
    setAberto(i);
    estante.current?.abrir(i);
  };
  const voltar = () => {
    audio.current?.pause();
    setTocando(false);
    setAberto(null);
    estante.current?.fechar();
    palco.current?.focus({ preventScroll: true });
  };

  // a cena guarda só uma função: sempre chama a versão atual destas
  const acoes = useRef({ abrir, voltar, alternar, proxima });
  acoes.current = { abrir, voltar, alternar, proxima };

  useEffect(() => {
    // aberto, o foco vai para "Tocar" (Enter toca; Esc volta)
    if (aberto !== null) tocarBtn.current?.focus({ preventScroll: true });
  }, [aberto]);

  useEffect(() => {
    const a = new Audio();
    a.preload = "none";
    a.addEventListener("ended", () => acoes.current.proxima());
    audio.current = a;
    return () => {
      a.pause();
      a.removeAttribute("src");
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    let vivo = true;
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
          reduzido,
          aoCentro: (i) => setCentro(i),
          aoAbrir: (i) => acoes.current.abrir(i),
          aoFora: () => acoes.current.voltar(),
          aoCaixa: () => acoes.current.alternar(),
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
    // a troca de lado (visível ↔ simbólico) muda o fundo e a sombra
    const obs = new MutationObserver(() => estante.current?.cores());
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mundo"] });
    return () => {
      vivo = false;
      obs.disconnect();
      estante.current?.destruir();
      estante.current = null;
    };
  }, [discos]);

  const andar = (passos: number) => {
    const e = estante.current;
    if (e) e.andar(passos);
    else setCentro((c) => (((c + passos) % n) + n) % n);
  };

  const teclas = (ev: React.KeyboardEvent) => {
    if (ev.key === "Escape" && aberto !== null) {
      voltar();
      ev.preventDefault();
      return;
    }
    if (ev.target !== palco.current) return;
    if (ev.key === "Enter" || ev.key === " ") {
      if (aberto !== null) alternar();
      else abrir(estante.current?.centro() ?? centro);
      ev.preventDefault();
    } else if (aberto === null && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) {
      ev.preventDefault();
      andar(ev.key === "ArrowRight" ? 1 : -1);
    }
  };

  const ano = ed?.edicao.data?.slice(0, 4);
  const lugar = ed ? [ed.edicao.pais === "XE" ? t("Europa", "Europe") : ed.edicao.pais, ano].filter(Boolean).join(", ") : "";
  const total = Math.round(faixas.reduce((s, f) => s + f.duracao, 0) / 60);
  const genero = ed ? (generos[ed.apple.genero]?.[lingua === "pt" ? 0 : 1] ?? ed.apple.genero) : "";

  return (
    <div className={`colecao ${aberto !== null ? "colecao--aberta" : ""}`} onKeyDown={teclas}>
      <p id="estante-ajuda" className="sr-only">
        {t(
          "Setas para passar os discos, Enter para abrir o disco do centro; aberto, Enter toca ou para, Esc volta à coleção.",
          "Arrow keys move through the records, Enter opens the one in the middle; once open, Enter plays or stops, Esc goes back to the collection.",
        )}
      </p>
      <div
        className={`estante estante--${estado}`}
        ref={palco}
        role="group"
        aria-label={rotulo}
        aria-roledescription={t("coleção em 3D", "3D collection")}
        aria-describedby="estante-ajuda"
        tabIndex={estado === "pronto" ? 0 : -1}
      >
        {estado === "sem-3d" && (
          <ul className="estante__plana">
            {discos.map((x, i) => {
              const f = fonteImagem(x.capa);
              return (
                <li key={x.capa}>
                  <button type="button" aria-pressed={i === aberto} onClick={() => abrir(i)}>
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
        {aberto !== null && (
          <button type="button" className="colecao__seta estante__voltar" onClick={voltar} aria-label={t("Voltar à coleção", "Back to the collection")}>
            <Icone nome="seta-esquerda" />
          </button>
        )}
      </div>

      {d && ed && (
        <section className="disco-aberto" key={d.capa} aria-label={`${d.titulo}, ${d.artista}`}>
          <div className="disco-aberto__ficha">
            <h3 className="disco-aberto__titulo">{d.titulo}</h3>
            <p className="ui disco-aberto__meta">
              <span>{d.artista}</span>
              <span className="suave">{genero}</span>
              <span className="suave">{d.ano}</span>
            </p>
            <div className="disco-aberto__botoes">
              <button type="button" ref={tocarBtn} className="estante__botao" onClick={alternar} aria-pressed={tocando}>
                {tocando ? t("Pausar", "Pause") : t("Tocar", "Play")}
              </button>
              <button type="button" className="estante__botao" onClick={sortear} aria-pressed={aleatorio}>
                {t("Aleatório", "Shuffle")}
              </button>
            </div>
            {d.nota && <p className="ui suave disco-aberto__nota">{d.nota}</p>}
          </div>
          <div className="disco-aberto__lista">
            <ol className="disco-aberto__faixas">
              {faixas.map((f, k) => (
                <li key={k}>
                  <button
                    type="button"
                    className={k === faixa && (tocando || audio.current?.currentTime) ? "atual" : ""}
                    aria-current={k === faixa && tocando ? "true" : undefined}
                    onClick={() => (k === faixa && tocando ? pausar() : tocarFaixa(k))}
                    disabled={!f.previa}
                  >
                    <span className="disco-aberto__n">{String(k + 1).padStart(2, "0")}</span>
                    <span className="disco-aberto__nome">{f.titulo}</span>
                    <span className="disco-aberto__tempo">{tempo(f.duracao)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="ui suave disco-aberto__rodape">
              <a href={ed.apple.url} target="_blank" rel="noopener noreferrer">
                {t("Prévias: Apple Music", "Previews: Apple Music")} <Icone nome="seta-diagonal" />
              </a>
              <span>
                {faixas.length} {t("faixas", "songs")}
              </span>
              <span>{total} min</span>
            </p>
            <p className="ui suave disco-aberto__edicao">
              {t("Caixa e disco da edição em CD", "Case and disc from the CD edition")}
              {lugar && ` (${lugar})`}
              {" · "}
              <a href={ed.edicao.pagina} target="_blank" rel="noopener noreferrer">
                MusicBrainz
              </a>
            </p>
          </div>
          <p className="sr-only" aria-live="polite">
            {tocando && faixas[faixa] ? t(`Tocando: ${faixas[faixa].titulo}`, `Playing: ${faixas[faixa].titulo}`) : ""}
          </p>
        </section>
      )}

      {/* escolha acessível: leitores de tela e teclado abrem o disco pela lista */}
      <ul className="sr-only" aria-label={t("Discos da coleção", "Records in the collection")}>
        {discos.map((x, i) => (
          <li key={x.capa}>
            <button type="button" aria-pressed={i === aberto} onClick={() => abrir(i)}>
              {`${x.titulo}, ${x.artista}, ${x.ano}`}
            </button>
          </li>
        ))}
      </ul>

      {aberto === null && (
        <div className="colecao__controles">
          <button type="button" className="colecao__seta" onClick={() => andar(-1)} aria-label={t("Disco anterior", "Previous record")}>
            <Icone nome="seta-esquerda" />
          </button>
          <p className="rotulo colecao__contador" aria-hidden="true">
            {String(centro + 1).padStart(2, "0")} <span className="suave">/ {String(n).padStart(2, "0")}</span>
          </p>
          <button type="button" className="colecao__seta" onClick={() => andar(1)} aria-label={t("Próximo disco", "Next record")}>
            <Icone nome="seta-direita" />
          </button>
        </div>
      )}
    </div>
  );
}
