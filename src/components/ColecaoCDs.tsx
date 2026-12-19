"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Disco } from "@/content/discos";
import cds from "@/content/cds.json";
import { asset } from "@/lib/asset";
import { fonteImagem } from "@/lib/imagens";
import { useLingua } from "@/lib/useLingua";
import { Icone } from "@/components/Icone";
import type { Estante } from "@/lib/estante3d";
import {
  appleMusicConectado,
  appleMusicConfigurado,
  carregarMusicKit,
  conectarAppleMusic,
  idAlbumApple,
  motorAppleMusic,
  motorPrevias,
  type Estado,
  type Motor,
} from "@/lib/player";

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
const tempo = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
const parado: Estado = { modo: "previa", tocando: false, carregando: false, faixa: 0, tempo: 0, duracao: 0, erro: null };

/**
 * A ESTANTE (rodada 13) — os quinze CDs como objetos físicos em 3D.
 *
 * A cena fica em lib/estante3d.ts (Three.js, carregado só nesta página). Aqui:
 * - o PALCO (.colecao__palco): um elemento do layout, na grade, que a cena
 *   mede para pôr o disco em destaque; o título começa na mesma borda
 *   esquerda, então abrir a caixa não desalinha nada;
 * - a ficha (título, artista, caixa, player) e a lista de faixas;
 * - o PLAYER (lib/player.ts): Apple Music com faixas completas para quem
 *   assina e conecta a conta; sem isso, as prévias de 30 s, ditas como prévias;
 * - setas, teclado, lista acessível e a alternativa sem WebGL.
 */
export function ColecaoCDs({ discos, rotulo }: { discos: Disco[]; rotulo: string }) {
  const { t, l: lingua } = useLingua();
  const n = discos.length;
  const [centro, setCentro] = useState(0);
  const [aberto, setAberto] = useState<number | null>(null);
  const [caixaAberta, setCaixaAberta] = useState(false);
  const [player, setPlayer] = useState<Estado>(parado);
  const [aleatorio, setAleatorio] = useState(false);
  const [conectado, setConectado] = useState(false);
  const [conectando, setConectando] = useState(false);
  const [estado, setEstado] = useState<"carregando" | "pronto" | "sem-3d">("carregando");
  const raiz = useRef<HTMLDivElement>(null);
  const cenaEl = useRef<HTMLDivElement>(null);
  const palcoEl = useRef<HTMLDivElement>(null);
  const estante = useRef<Estante | null>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | null>(null);
  const tocarBtn = useRef<HTMLButtonElement>(null);
  const aleatorioRef = useRef(false);
  aleatorioRef.current = aleatorio;

  const d = aberto !== null ? discos[aberto] : null;
  const ed = d ? edicoes[d.capa] : null;
  const faixas = ed?.faixas ?? [];
  const albumApple = ed ? idAlbumApple(ed.apple.url) : null;

  // ── o motor do player: um por disco aberto (e troca ao conectar o Apple Music) ──
  useEffect(() => {
    if (aberto === null || !ed) return;
    let vivo = true;
    let m: Motor | null = null;
    setPlayer({ ...parado, modo: conectado && albumApple ? "apple" : "previa" });
    (async () => {
      if (conectado && albumApple) {
        try {
          const mk = await carregarMusicKit();
          if (!vivo) return;
          m = motorAppleMusic(mk, albumApple, (e) => vivo && setPlayer(e));
        } catch {
          if (!vivo) return;
          setConectado(false);
          return;
        }
      } else m = motorPrevias(ed.faixas, (e) => vivo && setPlayer(e), () => aleatorioRef.current);
      motor.current = m;
    })();
    return () => {
      vivo = false;
      m?.destruir();
      motor.current = null;
    };
  }, [aberto, ed, conectado, albumApple]);

  // a pessoa já autorizou o site numa visita anterior? (só com token e só ao abrir um disco)
  useEffect(() => {
    if (aberto === null || !appleMusicConfigurado || conectado) return;
    let vivo = true;
    appleMusicConectado().then((sim) => vivo && sim && setConectado(true));
    return () => {
      vivo = false;
    };
  }, [aberto, conectado]);

  // o CD gira só enquanto o áudio toca de verdade
  useEffect(() => {
    estante.current?.tocar(player.tocando);
  }, [player.tocando]);

  // ── caixa ──
  const mudarCaixa = useCallback((abrir: boolean) => {
    setCaixaAberta(abrir);
    estante.current?.caixa(abrir);
    // fechada, o disco não toca (está guardado na caixa)
    if (!abrir) motor.current?.parar();
  }, []);

  // ── áudio ──
  const tocarFaixa = (k: number) => {
    if (!caixaAberta) mudarCaixa(true);
    void motor.current?.tocar(k);
  };
  const alternar = () => {
    if (!player.tocando && !caixaAberta) mudarCaixa(true);
    void motor.current?.alternar();
  };
  const sortear = () => {
    setAleatorio((v) => !v);
    if (!aleatorio && faixas.length) tocarFaixa(Math.floor(Math.random() * faixas.length));
  };
  const conectar = async () => {
    setConectando(true);
    try {
      const sim = await conectarAppleMusic();
      if (sim) {
        motor.current?.parar();
        setConectado(true);
      }
    } catch {
      setPlayer((p) => ({ ...p, erro: navigator.onLine ? "autorizacao" : "rede" }));
    } finally {
      setConectando(false);
    }
  };

  // ── abrir / voltar ──
  const abrir = (i: number) => {
    motor.current?.parar();
    setAleatorio(false);
    setCaixaAberta(false);
    setAberto(i);
    estante.current?.abrir(i);
  };
  const voltar = () => {
    motor.current?.parar();
    setAberto(null);
    setCaixaAberta(false);
    estante.current?.fechar();
    cenaEl.current?.focus({ preventScroll: true });
  };

  // a cena guarda só uma função: sempre chama a versão atual destas
  const acoes = useRef({ abrir, voltar, mudarCaixa, caixaAberta });
  acoes.current = { abrir, voltar, mudarCaixa, caixaAberta };

  useEffect(() => {
    // aberto, o foco vai para "Tocar" (Enter toca; Esc volta)
    if (aberto !== null) tocarBtn.current?.focus({ preventScroll: true });
    // a ficha entrou ou saiu do layout: a cena mede o palco de novo
    estante.current?.medir();
  }, [aberto]);

  // a largura da tela SEM a barra de rolagem (100vw a inclui): o palco vai de borda a borda
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const medir = () => el.style.setProperty("--vw", `${document.documentElement.clientWidth}px`);
    medir();
    addEventListener("resize", medir);
    return () => removeEventListener("resize", medir);
  }, []);

  useEffect(() => {
    const el = cenaEl.current;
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
          palco: () => palcoEl.current?.getBoundingClientRect() ?? null,
          aoCentro: (i) => setCentro(i),
          aoAbrir: (i) => acoes.current.abrir(i),
          aoFora: () => acoes.current.voltar(),
          aoCaixa: () => acoes.current.mudarCaixa(!acoes.current.caixaAberta),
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
    if (ev.target !== cenaEl.current) return;
    if (ev.key === "Enter" || ev.key === " ") {
      if (aberto !== null) mudarCaixa(!caixaAberta);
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
  const faixaAtual = faixas[player.faixa];
  const duracao = player.duracao || (player.modo === "previa" ? 30 : faixaAtual?.duracao ?? 0);
  const ativo = player.tocando || player.tempo > 0;
  const erros: Record<NonNullable<Estado["erro"]>, string> = {
    assinatura: t(
      "Esta conta Apple não tem assinatura do Apple Music, então aqui só tocam as prévias. O álbum completo está no Apple Music.",
      "This Apple account has no Apple Music subscription, so only previews play here. The full album is on Apple Music.",
    ),
    autorizacao: t("A Apple não autorizou a conexão. Tente de novo.", "Apple did not authorise the connection. Please try again."),
    rede: t("Sem conexão com a internet. A música volta quando a conexão voltar.", "No internet connection. Music resumes when the connection is back."),
    indisponivel: t("Esta faixa não está disponível agora.", "This track is not available right now."),
  };

  return (
    <div className={`colecao ${aberto !== null ? "colecao--aberta" : ""} ${caixaAberta ? "colecao--caixa-aberta" : ""}`} ref={raiz} onKeyDown={teclas}>
      <p id="estante-ajuda" className="sr-only">
        {t(
          "Setas para passar os discos, Enter para abrir o disco do centro; aberto, Enter abre ou fecha a caixa, Esc volta à coleção.",
          "Arrow keys move through the records, Enter opens the one in the middle; once open, Enter opens or closes the case, Esc goes back to the collection.",
        )}
      </p>
      <div
        className={`estante estante--${estado}`}
        ref={cenaEl}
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
      </div>

      {/* A CAMADA DO DISCO ABERTO: na grade do site. No largo ela fica por cima
          da cena (palco + título à esquerda, faixas à direita); no estreito o
          palco fica sobre a cena e a ficha vem logo abaixo. */}
      <div className="colecao__camada" role={d ? "region" : undefined} aria-label={d ? `${d.titulo}, ${d.artista}` : undefined}>
        <div className="colecao__palco" ref={palcoEl} aria-hidden="true" />
        {aberto !== null && (
          <button type="button" className="colecao__seta colecao__voltar" onClick={voltar} aria-label={t("Voltar à coleção", "Back to the collection")}>
            <Icone nome="seta-esquerda" />
          </button>
        )}
        {d && ed && (
          <>
            <div className="disco-aberto__ficha" key={`f-${d.capa}`}>
              <h3 className="disco-aberto__titulo">{d.titulo}</h3>
              <p className="ui disco-aberto__meta">
                <span>{d.artista}</span>
                <span className="suave">{genero}</span>
                <span className="suave">{d.ano}</span>
              </p>

              {d.nota && <p className="ui suave disco-aberto__nota">{d.nota}</p>}
            </div>

            <div className="player disco-aberto__player" aria-label={t("Player", "Player")} role="group">
              <div className="player__botoes">
                <button type="button" className="player__icone" onClick={() => void motor.current?.anterior()} aria-label={t("Faixa anterior", "Previous track")} disabled={!ativo}>
                  <Icone nome="anterior" />
                </button>
                <button type="button" ref={tocarBtn} className="player__icone player__tocar" onClick={alternar} aria-label={player.tocando ? t("Pausar", "Pause") : t("Tocar", "Play")} data-carregando={player.carregando || undefined}>
                  <Icone nome={player.tocando ? "pausar" : "tocar"} />
                </button>
                <button type="button" className="player__icone" onClick={() => void motor.current?.proxima()} aria-label={t("Próxima faixa", "Next track")} disabled={!ativo}>
                  <Icone nome="proxima" />
                </button>
                <button type="button" className="player__icone" onClick={sortear} aria-pressed={aleatorio} aria-label={t("Aleatório", "Shuffle")}>
                  <Icone nome="aleatorio" />
                </button>
                <button type="button" className="estante__botao player__caixa" onClick={() => mudarCaixa(!caixaAberta)} aria-pressed={caixaAberta}>
                  {caixaAberta ? t("Fechar a caixa", "Close the case") : t("Abrir a caixa", "Open the case")}
                </button>
              </div>

              <p className="player__agora ui" aria-live="polite">
                <span className="player__faixa">{ativo && faixaAtual ? faixaAtual.titulo : t("Nada tocando", "Nothing playing")}</span>
                <span className="suave">{ativo ? (player.tocando ? t("Tocando", "Playing") : player.carregando ? t("Carregando", "Loading") : t("Pausado", "Paused")) : ""}</span>
              </p>
              <div className="player__linha">
                <span className="player__tempo">{tempo(player.tempo)}</span>
                <input
                  type="range"
                  className="player__progresso"
                  min={0}
                  max={Math.max(1, duracao)}
                  step={0.1}
                  value={Math.min(player.tempo, duracao || 0)}
                  onChange={(e) => motor.current?.buscar(Number(e.target.value))}
                  disabled={!ativo}
                  aria-label={t("Posição na faixa", "Position in track")}
                  aria-valuetext={`${tempo(player.tempo)} ${t("de", "of")} ${tempo(duracao)}`}
                  style={{ "--p": `${duracao ? (100 * player.tempo) / duracao : 0}%` } as React.CSSProperties}
                />
                <span className="player__tempo">{tempo(duracao)}</span>
                <label className="player__volume">
                  <Icone nome="volume" />
                  <span className="sr-only">{t("Volume", "Volume")}</span>
                  <input type="range" min={0} max={1} step={0.01} defaultValue={1} onChange={(e) => motor.current?.volume(Number(e.target.value))} />
                </label>
              </div>

              <p className="player__fonte ui suave">
                {player.modo === "apple" ? (
                  <span>{t("Apple Music · faixas completas", "Apple Music · full tracks")}</span>
                ) : (
                  <span>{t("Prévias de 30 s · Apple Music", "30-second previews · Apple Music")}</span>
                )}
                {appleMusicConfigurado && !conectado ? (
                  <button type="button" className="link-linha" onClick={conectar} disabled={conectando}>
                    {conectando ? t("Conectando…", "Connecting…") : t("Ouvir completo: conectar o Apple Music", "Listen in full: connect Apple Music")}
                  </button>
                ) : (
                  <a href={ed.apple.url} target="_blank" rel="noopener noreferrer" className="link-linha">
                    {t("Álbum completo no Apple Music", "Full album on Apple Music")} <Icone nome="seta-diagonal" />
                  </a>
                )}
              </p>
              {player.erro && (
                <p className="player__erro ui" role="status">
                  {erros[player.erro]}
                </p>
              )}
            </div>

            <div className="disco-aberto__lista" key={`l-${d.capa}`}>
              <ol className="disco-aberto__faixas">
                {faixas.map((f, k) => {
                  const atual = k === player.faixa && ativo;
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        className={atual ? "atual" : ""}
                        aria-current={atual && player.tocando ? "true" : undefined}
                        onClick={() => (atual && player.tocando ? motor.current?.parar() : tocarFaixa(k))}
                        disabled={player.modo === "previa" && !f.previa}
                      >
                        <span className="disco-aberto__n">{atual && player.tocando ? <Icone nome="volume" /> : String(k + 1).padStart(2, "0")}</span>
                        <span className="disco-aberto__nome">{f.titulo}</span>
                        <span className="disco-aberto__tempo">{tempo(f.duracao)}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="ui suave disco-aberto__rodape">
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
          </>
        )}
      </div>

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
