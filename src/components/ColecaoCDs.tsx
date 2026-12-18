"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Disco } from "@/content/discos";
import { fonteImagem } from "@/lib/imagens";
import { useLingua } from "@/lib/useLingua";
import { Icone } from "@/components/Icone";

/**
 * A ESTANTE (v10) — uma fileira folheada de caixas de CD.
 *
 * Estudo das referências (rodada 7, ver DIRECAO-DE-ARTE.md):
 * - Plasma / Sergei Semenov (vídeo savee-g2j7Ke-.mp4): uma fileira contínua
 *   de moedas com espessura que desliza de lado; cada uma GIRA EM TORNO DO
 *   EIXO VERTICAL em proporção à sua posição, passa de perfil e se sobrepõe à
 *   vizinha como as fichas de um fichário. Não há "troca de slide": o giro é
 *   uma função da posição, e a posição desliza com aceleração e freada suaves.
 * - Belinatti (Music Playground): a mesma lógica com capas de disco em
 *   perspectiva; as do lado esquerdo olham para a direita, as da direita para
 *   a esquerda, e o objeto escolhido fica à frente, com luz e sombra próprias.
 *
 * Aqui: `pos` é um número contínuo (0 … 14,9…). Cada caixa calcula seu lugar a
 * partir de s = i − pos: a escolhida (s = 0) fica de frente e à frente; as
 * outras formam dois leques, giradas até ~72°, e à direita mostram a lombada.
 * Escolher outro disco é deslizar `pos` até ele: as caixas atravessam o
 * centro girando continuamente, como as moedas da referência.
 *
 * O DISCO: as fotos da face impressa dos CDs originais encontradas na web são
 * de colecionadores, sem licença de uso. Pela regra do briefing ("melhor não
 * mostrar o disco do que mostrar um genérico"), nenhum disco aparece. Se a
 * Malu fotografar os próprios CDs, basta pôr a chave da foto em `disco` (em
 * content/discos.ts): o disco sai pela borda direita da caixa escolhida.
 *
 * Interação: clique ou toque numa caixa; arrastar a fileira; setas na tela;
 * teclado (← → Home End). Com "reduzir movimento", a troca é imediata.
 */

// Geometria, em milímetros da caixa real (jewel case 142 × 125 × 10). O CSS converte com --u.
const VAO = 118; // do centro da escolhida ao centro da primeira vizinha
const PASSO = 30; // entre as vizinhas, no leque
const GIRO = 72; // giro das vizinhas (graus)
const RECUO = 70; // quanto as vizinhas recuam
const AVANCO = 34; // quanto a escolhida avança
const SUBIDA = 6; // quanto a escolhida sobe

/** O lugar de uma caixa a s posições da escolhida (s contínuo). */
function lugar(s: number) {
  const a = Math.min(Math.abs(s), 1); // 0 na escolhida, 1 a partir da vizinha
  const sinal = Math.sign(s);
  const x = sinal * (a * VAO + Math.max(Math.abs(s) - 1, 0) * PASSO);
  const giro = -sinal * (a * GIRO + Math.max(Math.abs(s) - 1, 0) * 1.2);
  const z = -a * RECUO - Math.max(Math.abs(s) - 1, 0) * 3 + (1 - a) * AVANCO;
  const y = -(1 - a) * SUBIDA;
  return { x, giro, z, y, a };
}

/** aceleração e freada suaves, como a fileira da referência */
const curva = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function ColecaoCDs({ discos, rotulo }: { discos: Disco[]; rotulo: string }) {
  const { t } = useLingua();
  const [ativo, setAtivo] = useState(0);
  const pos = useRef(0);
  const animacao = useRef<number | null>(null);
  const caixas = useRef<(HTMLButtonElement | null)[]>([]);
  const arrasto = useRef<{ x: number; inicio: number; moveu: boolean } | null>(null);
  const estante = useRef<HTMLDivElement>(null);
  const d = discos[ativo];

  /** posiciona todas as caixas a partir de pos.current */
  const pintar = useCallback(() => {
    const p = pos.current;
    caixas.current.forEach((el, i) => {
      if (!el) return;
      const s = i - p;
      const { x, giro, z, y, a } = lugar(s);
      el.style.transform = `translate3d(calc(${x.toFixed(2)} * var(--u)), calc(${y.toFixed(2)} * var(--u)), calc(${z.toFixed(2)} * var(--u))) rotateY(${giro.toFixed(2)}deg)`;
      el.style.setProperty("--perto", (1 - a).toFixed(3));
      el.style.visibility = Math.abs(s) > 9 ? "hidden" : "visible";
    });
  }, []);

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
      const dur = Math.min(520 + Math.abs(alvo - de) * 110, 1250);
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

  useEffect(() => {
    pintar();
    return () => {
      if (animacao.current) cancelAnimationFrame(animacao.current);
    };
  }, [pintar]);

  const escolher = (j: number, focar = false) => {
    const alvo = Math.max(0, Math.min(discos.length - 1, j));
    setAtivo(alvo);
    deslizar(alvo);
    if (focar) caixas.current[alvo]?.focus({ preventScroll: true });
  };

  const teclas = (e: React.KeyboardEvent, i: number) => {
    const alvo = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? discos.length - 1 : null;
    if (alvo === null) return;
    e.preventDefault();
    escolher((alvo + discos.length) % discos.length, true);
  };

  // ARRASTAR: a fileira acompanha o dedo/mouse (1 caixa a cada ~70 mm) e assenta na mais próxima
  const largura = () => 70 * ((caixas.current[0]?.offsetWidth ?? 142) / 142);
  const bloqueio = useRef(false);
  const aoDescer = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (animacao.current) cancelAnimationFrame(animacao.current);
    arrasto.current = { x: e.clientX, inicio: pos.current, moveu: false };
  };
  const aoMover = (e: React.PointerEvent) => {
    const a = arrasto.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    if (!a.moveu && Math.abs(dx) < 6) return;
    if (!a.moveu) {
      a.moveu = true;
      estante.current?.setPointerCapture(e.pointerId);
    }
    pos.current = Math.max(-0.4, Math.min(discos.length - 0.6, a.inicio - dx / largura()));
    pintar();
  };
  const aoSoltar = () => {
    const a = arrasto.current;
    arrasto.current = null;
    if (!a?.moveu) return;
    bloqueio.current = true;
    requestAnimationFrame(() => (bloqueio.current = false));
    const alvo = Math.max(0, Math.min(discos.length - 1, Math.round(pos.current)));
    setAtivo(alvo);
    deslizar(alvo);
  };

  return (
    <div className="colecao">
      <div
        className="estante"
        role="group"
        aria-label={rotulo}
        ref={estante}
        onPointerDown={aoDescer}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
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
            {discos.map((disco, i) => {
              const f = fonteImagem(disco.capa);
              const fd = disco.disco ? fonteImagem(disco.disco) : null;
              return (
                <button
                  key={disco.capa}
                  ref={(el) => {
                    caixas.current[i] = el;
                  }}
                  type="button"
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
                    <img className="cd__capa" src={f.src} srcSet={f.srcSet} sizes="(max-width: 639px) 70vw, 320px" alt="" loading={Math.abs(i - ativo) < 5 ? "eager" : "lazy"} decoding="async" draggable={false} />
                    <span className="cd__tampa" />
                  </span>
                  <span className="cd__face cd__lombada" aria-hidden="true">
                    <span>
                      {disco.artista} <i>·</i> {disco.titulo}
                    </span>
                  </span>
                  <span className="cd__face cd__costas" aria-hidden="true" />
                  <span className="cd__face cd__topo" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="colecao__controles">
        <button type="button" className="colecao__seta" onClick={() => escolher(ativo - 1)} disabled={ativo === 0} aria-label={t("Disco anterior", "Previous record")}>
          <Icone nome="seta-esquerda" />
        </button>
        <p className="rotulo colecao__contador" aria-hidden="true">
          {String(ativo + 1).padStart(2, "0")} <span className="suave">/ {String(discos.length).padStart(2, "0")}</span>
        </p>
        <button type="button" className="colecao__seta" onClick={() => escolher(ativo + 1)} disabled={ativo === discos.length - 1} aria-label={t("Próximo disco", "Next record")}>
          <Icone nome="seta-direita" />
        </button>
      </div>

      <div className="ficha-disco" aria-live="polite" key={d.capa}>
        <p className="rotulo suave">
          {String(ativo + 1).padStart(2, "0")} / {String(discos.length).padStart(2, "0")}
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
