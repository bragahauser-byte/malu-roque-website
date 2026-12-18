"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Disco } from "@/content/discos";
import { fonteImagem } from "@/lib/imagens";
import { useLingua } from "@/lib/useLingua";
import { Icone } from "@/components/Icone";

/**
 * A ESTANTE (v11, rodada 9) — caixas de CD como objetos em três dimensões.
 *
 * Duas referências estudadas em funcionamento (ver DIRECAO-DE-ARTE.md):
 *
 * DESKTOP e TABLET — Belinatti, Music Playground (belinatti.com/playground/music).
 *   As capas ficam em pé, numa fileira que se abre como um livro: as da
 *   direita mostram a FRENTE, viradas para fora, com a borda interna mais
 *   perto de quem olha; as da esquerda já passaram pelo centro e mostram o
 *   VERSO. No centro fica um vão, onde a capa que atravessa está de perfil.
 *   O giro é contínuo (≈ 90° no centro, abrindo até ≈ 35° nas pontas), e
 *   quanto mais longe do centro, mais ao fundo. A câmera fica um pouco acima.
 *   Aqui: o modo "leque".
 *
 * CELULAR — vídeo de referência (Downloads/6b141ea13c9caf4b5e1bcd49.mp4).
 *   Os cartões ficam em pé num ANEL sobre uma base redonda, vistos de cima
 *   (≈ 25°); cada um é um raio do círculo: os da frente aparecem de perfil,
 *   os dos lados mostram a face. Deslizar o dedo gira o anel; o item
 *   escolhido SOBE do anel, à frente e à direita, vira de frente para quem
 *   olha e cresce. Aqui: o modo "anel".
 *
 * As duas apresentações dividem a mesma caixa (seis faces: frente, verso,
 * duas lombadas, topo e base, todas com backface-visibility: hidden), a
 * mesma luz (cada face escurece conforme se vira para longe da luz), a mesma
 * posição contínua `pos` e a mesma navegação: clique/toque numa caixa,
 * arrastar, setas na tela, teclado (← → Home End). A coleção é circular,
 * como nas duas referências. Com "reduzir movimento", a troca é imediata.
 *
 * VOLUME DOS DOIS LADOS: antes a caixa tinha só a lombada da direita e
 * ficava oca ao girar para o outro lado. Agora as duas bordas existem (no
 * jewel case, o encarte de trás dobra nas duas pontas, então as duas
 * lombadas levam o nome do disco).
 *
 * O DISCO: as fotos da face impressa dos CDs que existem na web são de
 * colecionadores e lojas, sem licença de uso, e a pasta da Malu só tem as
 * capas. Pela regra dela ("se não existir uma imagem confiável, preserve a
 * apresentação da caixa sem inventar uma representação"), nenhum disco
 * aparece. Se ela fotografar os próprios CDs, basta pôr a chave da foto em
 * `disco` (content/discos.ts): o disco sai pela borda da caixa escolhida.
 */

type Modo = "leque" | "anel";

const graus = Math.PI / 180;
const tanh = Math.tanh;
/** subida suave (0 → 1) */
const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Luz vinda da frente e um pouco da esquerda (como nas duas referências). */
const LUZ = (() => {
  const x = -0.38,
    z = 1,
    n = Math.hypot(x, z);
  return { x: x / n, z: z / n };
})();
/** sombra de uma face cuja normal, depois do giro `yaw`, é (nx, nz) */
function sombra(nx: number, nz: number) {
  const l = Math.max(0, nx * LUZ.x + nz * LUZ.z);
  return (0.62 * (1 - l)).toFixed(3);
}

type Lugar = { transform: string; yaw: number; opacidade: number; perto: number; z: number };

/**
 * LEQUE (Belinatti). Medidas em mm da caixa real (jewel case 142 × 125 × 10);
 * o CSS converte com --u. `s` = distância contínua até a escolhida.
 * A escolhida fica na primeira posição à direita do vão (u = 0,5).
 */
function noLeque(s: number): Lugar {
  const u = s + 0.5;
  const a = Math.abs(u);
  const lado = u >= 0 ? 1 : -1;
  // giro: 90° no centro (de perfil), abrindo para ~45° na primeira e ~35° nas pontas
  const abre = 52 * tanh(2.4 * a) + (5 * Math.min(a, 4)) / 4;
  const yaw = u >= 0 ? 90 - abre : 90 + abre; // à esquerda passa de 90°: aparece o verso
  const x = lado * (64 * tanh(2.4 * a) + 33 * a);
  const z = 30 - 56 * a;
  const opacidade = 1 - suave((a - 4) / 1);
  const perto = 1 - Math.min(Math.abs(s), 1);
  return {
    transform: `translate3d(calc(${x.toFixed(2)} * var(--u)), 0px, calc(${z.toFixed(2)} * var(--u))) rotateY(${yaw.toFixed(2)}deg)`,
    yaw,
    opacidade,
    perto,
    z,
  };
}

/**
 * ANEL (vídeo de referência do celular). Raio R, um passo de 360/N graus.
 * A escolhida sobe do anel no lugar ESCOLHA (à frente e à direita), vira de
 * frente para a câmera e cresce.
 */
const RAIO = 118;
const ESCOLHA = 34; // graus a partir da frente
function noAnel(s: number, n: number): Lugar {
  const passo = 360 / n;
  const phi = ESCOLHA + s * passo;
  const k = suave(1 - Math.abs(s)); // 1 na escolhida
  const yaw = (1 - k) * (phi + 90);
  const t =
    `rotateY(${phi.toFixed(2)}deg) translateZ(calc(${(RAIO + 46 * k).toFixed(2)} * var(--u))) ` +
    `translateY(calc(${(-118 * k).toFixed(2)} * var(--u))) rotateY(${((1 - k) * 90 - k * phi).toFixed(2)}deg) ` +
    `rotateX(${(24 * k).toFixed(2)}deg) scale(${(1 + 0.3 * k).toFixed(3)})`;
  const z = Math.cos(phi * graus) * RAIO + k * 80;
  return { transform: t, yaw, opacidade: 1, perto: k, z };
}

/** aceleração e freada suaves */
const curva = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const modulo = (a: number, n: number) => ((a % n) + n) % n;

export function ColecaoCDs({ discos, rotulo }: { discos: Disco[]; rotulo: string }) {
  const { t } = useLingua();
  const n = discos.length;
  const [ativo, setAtivo] = useState(0);
  const [modo, setModo] = useState<Modo>("leque");
  const modoRef = useRef<Modo>("leque");
  const pos = useRef(0);
  const animacao = useRef<number | null>(null);
  const caixas = useRef<(HTMLButtonElement | null)[]>([]);
  const arrasto = useRef<{ x: number; inicio: number; moveu: boolean; ultimo: number; tempo: number; vel: number } | null>(null);
  const estante = useRef<HTMLDivElement>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const bloqueio = useRef(false);
  const d = discos[ativo];

  /** posiciona todas as caixas a partir de pos.current */
  const pintar = useCallback(() => {
    const p = pos.current;
    const m = modoRef.current;
    caixas.current.forEach((el, i) => {
      if (!el) return;
      let s = modulo(i - p, n);
      if (s >= n / 2) s -= n;
      const l = m === "anel" ? noAnel(s, n) : noLeque(s);
      el.style.transform = l.transform;
      el.style.opacity = l.opacidade < 1 ? l.opacidade.toFixed(3) : "";
      el.style.visibility = l.opacidade <= 0.001 ? "hidden" : "visible";
      el.style.zIndex = String(Math.round(l.z + 500));
      el.style.setProperty("--perto", l.perto.toFixed(3));
      // luz por face: normal de cada face depois do giro
      const r = l.yaw * graus;
      const sn = Math.sin(r),
        cs = Math.cos(r);
      el.style.setProperty("--l-frente", sombra(sn, cs));
      el.style.setProperty("--l-verso", sombra(-sn, -cs));
      el.style.setProperty("--l-dir", sombra(cs, -sn));
      el.style.setProperty("--l-esq", sombra(-cs, sn));
    });
  }, [n]);

  const deslizar = useCallback(
    (alvo: number) => {
      if (animacao.current) cancelAnimationFrame(animacao.current);
      const de = pos.current;
      const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduzido || de === alvo) {
        pos.current = alvo;
        pintar();
        return;
      }
      const dur = Math.min(620 + Math.abs(alvo - de) * 120, 1400);
      const t0 = performance.now();
      const passo = (agora: number) => {
        const k = Math.min((agora - t0) / dur, 1);
        pos.current = de + (alvo - de) * curva(k);
        pintar();
        animacao.current = k < 1 ? requestAnimationFrame(passo) : null;
      };
      animacao.current = requestAnimationFrame(passo);
    },
    [pintar],
  );

  // modo conforme a largura (o anel é a apresentação própria do celular)
  useEffect(() => {
    const mq = matchMedia("(max-width: 639px)");
    const aplicar = () => {
      const m: Modo = mq.matches ? "anel" : "leque";
      modoRef.current = m;
      setModo(m);
      pintar();
    };
    aplicar();
    mq.addEventListener("change", aplicar);
    return () => {
      mq.removeEventListener("change", aplicar);
      if (animacao.current) cancelAnimationFrame(animacao.current);
    };
  }, [pintar]);

  /** vai até o disco j pelo caminho mais curto (a coleção é circular) */
  const escolher = (j: number, focar = false) => {
    const alvoIdx = modulo(j, n);
    let delta = modulo(alvoIdx - pos.current, n);
    if (delta > n / 2) delta -= n;
    const alvo = Math.round(pos.current + delta);
    setAtivo(alvoIdx);
    deslizar(alvo);
    if (focar) caixas.current[alvoIdx]?.focus({ preventScroll: true });
  };
  const andar = (passos: number) => {
    const alvo = Math.round(pos.current) + passos;
    setAtivo(modulo(alvo, n));
    deslizar(alvo);
  };

  const teclas = (e: React.KeyboardEvent, i: number) => {
    const alvo = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (alvo === null) return;
    e.preventDefault();
    escolher(alvo, true);
  };

  // ARRASTAR: a fileira (ou o anel) acompanha o dedo/mouse e, ao soltar,
  // segue um pouco com o impulso e assenta na caixa mais próxima.
  const pxPorCaixa = () => {
    const u = (caixas.current[0]?.offsetWidth ?? 142) / 142;
    return modoRef.current === "anel" ? 56 * u : 62 * u;
  };
  const aoDescer = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (animacao.current) cancelAnimationFrame(animacao.current);
    arrasto.current = { x: e.clientX, inicio: pos.current, moveu: false, ultimo: e.clientX, tempo: performance.now(), vel: 0 };
  };
  const aoMover = (e: React.PointerEvent) => {
    mostrarEtiqueta(e);
    const a = arrasto.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    if (!a.moveu && Math.abs(dx) < 6) return;
    if (!a.moveu) {
      a.moveu = true;
      estante.current?.setPointerCapture(e.pointerId);
      if (etiqueta.current) etiqueta.current.hidden = true;
    }
    const agora = performance.now();
    const dt = Math.max(agora - a.tempo, 1);
    a.vel = 0.8 * ((e.clientX - a.ultimo) / dt) + 0.2 * a.vel;
    a.ultimo = e.clientX;
    a.tempo = agora;
    pos.current = a.inicio - dx / pxPorCaixa();
    pintar();
  };
  const aoSoltar = () => {
    const a = arrasto.current;
    arrasto.current = null;
    if (!a?.moveu) return;
    bloqueio.current = true;
    requestAnimationFrame(() => (bloqueio.current = false));
    const impulso = Math.max(-3, Math.min(3, (-a.vel * 220) / pxPorCaixa()));
    const alvo = Math.round(pos.current + impulso);
    setAtivo(modulo(alvo, n));
    deslizar(alvo);
  };

  // Etiqueta que acompanha o ponteiro (Belinatti: "Álbum · Artista" ao passar o mouse)
  const mostrarEtiqueta = (e: React.PointerEvent) => {
    const et = etiqueta.current;
    if (!et) return;
    const caixa = (e.target as HTMLElement).closest<HTMLElement>(".cd");
    if (e.pointerType !== "mouse" || !caixa || arrasto.current?.moveu || modoRef.current !== "leque") {
      et.hidden = true;
      return;
    }
    const i = Number(caixa.dataset.i);
    const r = estante.current!.getBoundingClientRect();
    et.hidden = false;
    et.firstElementChild!.textContent = discos[i].titulo;
    et.lastElementChild!.textContent = discos[i].artista;
    et.style.transform = `translate(${(e.clientX - r.left + 16).toFixed(0)}px, ${(e.clientY - r.top + 18).toFixed(0)}px)`;
  };

  return (
    <div className="colecao">
      <div
        className={`estante estante--${modo}`}
        role="group"
        aria-label={rotulo}
        aria-roledescription={t("coleção circular", "circular collection")}
        ref={estante}
        onPointerDown={aoDescer}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
        onPointerLeave={() => etiqueta.current && (etiqueta.current.hidden = true)}
        onWheel={(e) => {
          // só o gesto horizontal do trackpad (o vertical continua rolando a página)
          if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 24) return;
          if (animacao.current) return;
          andar(e.deltaX > 0 ? 1 : -1);
        }}
        onClickCapture={(e) => {
          // um arrasto não vira clique na caixa onde terminou
          if (bloqueio.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        <div className="estante__camera">
          <div className="estante__cena">
            {modo === "anel" && (
              <>
                <span className="estante__base estante__base--borda" aria-hidden="true" />
                <span className="estante__base" aria-hidden="true" />
              </>
            )}
            {discos.map((disco, i) => {
              const f = fonteImagem(disco.capa);
              const fd = disco.disco ? fonteImagem(disco.disco) : null;
              const perto = Math.min(modulo(i - ativo, n), modulo(ativo - i, n)) < 4;
              const lombada = (
                <span>
                  {disco.artista} <i>·</i> {disco.titulo}
                </span>
              );
              return (
                <button
                  key={disco.capa}
                  ref={(el) => {
                    caixas.current[i] = el;
                  }}
                  type="button"
                  data-i={i}
                  className={`cd ${i === ativo ? "cd--ativo" : ""} cd--tinta-${disco.tinta}`}
                  style={{ "--lombada": disco.lombada } as React.CSSProperties}
                  aria-pressed={i === ativo}
                  aria-label={`${disco.titulo}, ${disco.artista}, ${disco.ano}`}
                  tabIndex={i === ativo ? 0 : -1}
                  onClick={() => escolher(i)}
                  onKeyDown={(e) => teclas(e, i)}
                >
                  <span className="cd__sombra" aria-hidden="true" />
                  {fd && (
                    <span className="cd__disco" aria-hidden="true">
                      <img src={fd.src} srcSet={fd.srcSet} sizes="320px" alt="" loading="lazy" decoding="async" draggable={false} />
                    </span>
                  )}
                  <span className="cd__face cd__frente" aria-hidden="true">
                    <span className="cd__dobradica" />
                    <img
                      className="cd__capa"
                      src={f.src}
                      srcSet={f.srcSet}
                      sizes="(max-width: 639px) 50vw, 420px"
                      alt=""
                      loading={perto ? "eager" : "lazy"}
                      decoding="async"
                      draggable={false}
                    />
                    <span className="cd__tampa" />
                    <span className="cd__luz cd__luz--frente" />
                  </span>
                  <span className="cd__face cd__verso" aria-hidden="true">
                    <span className="cd__encarte">
                      <span className="cd__encarte-lombada">{lombada}</span>
                      <span className="cd__encarte-corpo">
                        <b>{disco.titulo}</b>
                        <span>{disco.artista}</span>
                        <ol>
                          {disco.faixas.map((fx) => (
                            <li key={fx}>{fx}</li>
                          ))}
                        </ol>
                        <span className="cd__encarte-ano">{disco.ano}</span>
                      </span>
                      <span className="cd__encarte-lombada">{lombada}</span>
                    </span>
                    <span className="cd__tampa cd__tampa--verso" />
                    <span className="cd__luz cd__luz--verso" />
                  </span>
                  <span className="cd__face cd__borda cd__borda--dir" aria-hidden="true">
                    {lombada}
                    <span className="cd__luz cd__luz--dir" />
                  </span>
                  <span className="cd__face cd__borda cd__borda--esq" aria-hidden="true">
                    {lombada}
                    <span className="cd__luz cd__luz--esq" />
                  </span>
                  <span className="cd__face cd__topo" aria-hidden="true" />
                  <span className="cd__face cd__base" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
        <div className="estante__etiqueta" ref={etiqueta} hidden aria-hidden="true">
          <b />
          <span />
        </div>
      </div>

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
