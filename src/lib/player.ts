/**
 * O PLAYER DA ESTANTE (rodada 13) — dois motores, uma interface.
 *
 * 1. APPLE MUSIC (MusicKit JS v3): faixas COMPLETAS, para quem assina o Apple
 *    Music e autoriza o site ("Conectar Apple Music", a janela da própria
 *    Apple). Exige um token de desenvolvedor (JWT ES256 assinado com a chave
 *    MusicKit da conta Apple Developer), passado no build por
 *    NEXT_PUBLIC_APPLE_MUSIC_TOKEN. O token de desenvolvedor é público por
 *    natureza (vai no navegador); o token da pessoa fica com o MusicKit, no
 *    armazenamento dele, e o site nunca o lê nem guarda.
 * 2. PRÉVIAS (o <audio> com as prévias de 30 s do iTunes): o que toca sem
 *    token ou sem conexão. A interface diz "Prévia · 30 s": nunca passa um
 *    trecho por música inteira.
 *
 * Os dois motores dão o mesmo Estado; os botões refletem o áudio de verdade
 * (os eventos do <audio> e do MusicKit), nunca um estado otimista.
 */

export type Modo = "previa" | "apple";
export type Estado = {
  modo: Modo;
  tocando: boolean;
  carregando: boolean;
  faixa: number; // índice na lista de faixas do disco
  tempo: number; // s
  duracao: number; // s
  erro: null | "assinatura" | "rede" | "autorizacao" | "indisponivel";
};
export type FaixaPlayer = { titulo: string; previa: string | null };

export interface Motor {
  modo: Modo;
  tocar(k: number): Promise<void>;
  alternar(): Promise<void>;
  proxima(): Promise<void>;
  anterior(): Promise<void>;
  buscar(s: number): void;
  volume(v: number): void;
  parar(): void;
  /** para na hora e volta ao estado inicial (nada tocando, nenhuma faixa ativa) */
  encerrar(): void;
  destruir(): void;
}

const estadoInicial = (modo: Modo): Estado => ({ modo, tocando: false, carregando: false, faixa: 0, tempo: 0, duracao: 0, erro: null });

// ── 1. prévias ─────────────────────────────────────────────────
export function motorPrevias(faixas: FaixaPlayer[], aviso: (e: Estado) => void): Motor {
  const a = new Audio();
  a.preload = "none";
  let e = estadoInicial("previa");
  const emitir = (p: Partial<Estado>) => aviso((e = { ...e, ...p }));
  const tocaveis = () => faixas.map((f, k) => (f.previa ? k : -1)).filter((k) => k >= 0);

  const ev: [string, () => void][] = [
    ["playing", () => emitir({ tocando: true, carregando: false, erro: null })],
    ["pause", () => emitir({ tocando: false })],
    ["waiting", () => emitir({ carregando: true })],
    ["timeupdate", () => emitir({ tempo: a.currentTime })],
    ["durationchange", () => emitir({ duracao: Number.isFinite(a.duration) ? a.duration : 30 })],
    ["error", () => emitir({ tocando: false, carregando: false, erro: navigator.onLine ? "indisponivel" : "rede" })],
    ["ended", () => void motor.proxima()],
  ];
  ev.forEach(([n, f]) => a.addEventListener(n, f));

  const motor: Motor = {
    modo: "previa",
    async tocar(k) {
      const f = faixas[k];
      if (!f?.previa) return;
      if (a.src !== f.previa) {
        a.src = f.previa;
        emitir({ faixa: k, tempo: 0, duracao: 30, carregando: true, erro: null });
      }
      try {
        await a.play();
      } catch {
        emitir({ tocando: false, carregando: false });
      }
    },
    async alternar() {
      if (!a.src) return motor.tocar(e.faixa);
      if (a.paused) {
        if (a.ended) a.currentTime = 0;
        try {
          await a.play();
        } catch {
          emitir({ tocando: false });
        }
      } else a.pause();
    },
    async proxima() {
      const t = tocaveis();
      if (!t.length) return;
      const k = t.find((x) => x > e.faixa);
      if (k === undefined) {
        // fim do disco: para e volta para a primeira
        a.pause();
        a.removeAttribute("src");
        emitir({ tocando: false, faixa: t[0], tempo: 0 });
        return;
      }
      return motor.tocar(k);
    },
    async anterior() {
      // como num CD: com mais de 3 s tocados, volta ao começo da faixa
      if (a.currentTime > 3) {
        a.currentTime = 0;
        return;
      }
      const t = tocaveis();
      const k = [...t].reverse().find((x) => x < e.faixa);
      if (k === undefined) {
        a.currentTime = 0; // já é a primeira: volta ao começo dela
        return;
      }
      return motor.tocar(k);
    },
    buscar(s) {
      if (a.src && Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(s, a.duration - 0.05));
    },
    volume(v) {
      a.volume = v;
    },
    parar() {
      a.pause();
    },
    encerrar() {
      a.pause();
      a.removeAttribute("src");
      a.load();
      emitir({ tocando: false, carregando: false, faixa: 0, tempo: 0, erro: null });
    },
    destruir() {
      a.pause();
      ev.forEach(([n, f]) => a.removeEventListener(n, f));
      a.removeAttribute("src");
      a.load();
    },
  };
  return motor;
}

// ── 2. Apple Music ─────────────────────────────────────────────
/* tipos mínimos do MusicKit JS v3 (só o que usamos) */
type MKInstancia = {
  isAuthorized: boolean;
  authorize(): Promise<string>;
  unauthorize(): Promise<void>;
  setQueue(o: { album: string; startWith?: number; startPlaying?: boolean }): Promise<unknown>;
  play(): Promise<void>;
  pause(): void;
  stop(): void;
  skipToNextItem(): Promise<void>;
  skipToPreviousItem(): Promise<void>;
  seekToTime(s: number): Promise<void>;
  volume: number;
  playbackState: number;
  currentPlaybackTime: number;
  currentPlaybackDuration: number;
  nowPlayingItemIndex: number;
  previewOnly?: boolean;
  addEventListener(n: string, f: (x: unknown) => void): void;
  removeEventListener(n: string, f: (x: unknown) => void): void;
};
type MKGlobal = {
  configure(o: { developerToken: string; app: { name: string; build: string } }): Promise<MKInstancia>;
  getInstance(): MKInstancia;
  PlaybackStates: Record<string, number>;
};
declare global {
  interface Window {
    MusicKit?: MKGlobal;
  }
}

const TOKEN = process.env.NEXT_PUBLIC_APPLE_MUSIC_TOKEN ?? "";
/** Há token de desenvolvedor no build? Sem ele, só as prévias. */
export const appleMusicConfigurado = TOKEN.length > 20;

let carregando: Promise<MKInstancia> | null = null;
/** Carrega o MusicKit (só quando a pessoa pede para conectar) e configura com o token do site. */
export function carregarMusicKit(): Promise<MKInstancia> {
  if (!appleMusicConfigurado) return Promise.reject(new Error("sem token"));
  if (carregando) return carregando;
  carregando = new Promise<MKInstancia>((ok, falha) => {
    const configurar = async () => {
      try {
        ok(await window.MusicKit!.configure({ developerToken: TOKEN, app: { name: "Maria Luiza Roque", build: "2026.12" } }));
      } catch (er) {
        carregando = null;
        falha(er);
      }
    };
    if (window.MusicKit) return void configurar();
    document.addEventListener("musickitloaded", configurar, { once: true });
    const s = document.createElement("script");
    s.src = "https://js-cdn.music.apple.com/musickit/v3/musickit.js";
    s.async = true;
    s.onerror = () => {
      carregando = null;
      falha(new Error("rede"));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

/** A pessoa já autorizou o site numa visita anterior (o MusicKit lembra)? Não carrega nada se não houver token. */
export async function appleMusicConectado() {
  if (!appleMusicConfigurado) return false;
  try {
    return (await carregarMusicKit()).isAuthorized;
  } catch {
    return false;
  }
}

/** Abre a janela de autorização da Apple. Devolve true se a pessoa autorizou. */
export async function conectarAppleMusic() {
  const mk = await carregarMusicKit();
  try {
    await mk.authorize();
  } catch {
    return false;
  }
  return mk.isAuthorized;
}

export async function desconectarAppleMusic() {
  try {
    await (await carregarMusicKit()).unauthorize();
  } catch {}
}

/** Motor Apple Music para um disco (album = id do catálogo, da URL em cds.json). */
export function motorAppleMusic(mk: MKInstancia, album: string, aviso: (e: Estado) => void): Motor {
  let e = estadoInicial("apple");
  const emitir = (p: Partial<Estado>) => aviso((e = { ...e, ...p }));
  const S = window.MusicKit!.PlaybackStates;
  let fila = false; // a fila já é deste disco?

  const aoEstado = () => {
    const st = mk.playbackState;
    emitir({
      tocando: st === S.playing,
      carregando: st === S.loading || st === S.waiting || st === S.seeking,
      duracao: mk.currentPlaybackDuration || e.duracao,
    });
  };
  const aoTempo = () => emitir({ tempo: mk.currentPlaybackTime, duracao: mk.currentPlaybackDuration || e.duracao });
  const aoItem = () => emitir({ faixa: Math.max(0, mk.nowPlayingItemIndex), tempo: 0 });
  const aoErro = (x: unknown) => {
    const cod = String((x as { errorCode?: string })?.errorCode ?? (x as Error)?.message ?? "");
    const erro = /SUBSCRIPTION|CONTENT_RESTRICTED|CONTENT_UNAVAILABLE/i.test(cod) ? "assinatura" : /AUTHORIZATION|UNAUTHORIZED|ACCESS_DENIED/i.test(cod) ? "autorizacao" : navigator.onLine ? "indisponivel" : "rede";
    emitir({ tocando: false, carregando: false, erro });
  };
  const ouvir: [string, (x: unknown) => void][] = [
    ["playbackStateDidChange", aoEstado],
    ["playbackTimeDidChange", aoTempo],
    ["nowPlayingItemDidChange", aoItem],
    ["mediaPlaybackError", aoErro],
  ];
  ouvir.forEach(([n, f]) => mk.addEventListener(n, f));

  const tentar = async (f: () => Promise<unknown>) => {
    try {
      emitir({ erro: null });
      await f();
    } catch (er) {
      aoErro(er);
    }
  };

  const motor: Motor = {
    modo: "apple",
    tocar: (k) =>
      tentar(async () => {
        emitir({ faixa: k, tempo: 0, carregando: true });
        await mk.setQueue({ album, startWith: k, startPlaying: true });
        fila = true;
      }),
    alternar: () =>
      tentar(async () => {
        if (!fila) return motor.tocar(e.faixa);
        if (mk.playbackState === S.playing) mk.pause();
        else await mk.play();
      }),
    proxima: () => tentar(() => (fila ? mk.skipToNextItem() : motor.tocar(e.faixa + 1))),
    anterior: () => tentar(() => (fila ? mk.skipToPreviousItem() : motor.tocar(Math.max(0, e.faixa - 1)))),
    buscar(s) {
      if (fila) void mk.seekToTime(s);
    },
    volume(v) {
      mk.volume = v;
    },
    parar() {
      if (fila) mk.pause();
    },
    encerrar() {
      if (fila) mk.stop();
      fila = false;
      emitir({ tocando: false, carregando: false, faixa: 0, tempo: 0, erro: null });
    },
    destruir() {
      ouvir.forEach(([n, f]) => mk.removeEventListener(n, f));
      if (fila) mk.stop();
    },
  };
  return motor;
}

/** O id do álbum no catálogo da Apple, a partir da URL guardada em cds.json. */
export const idAlbumApple = (url: string) => url.match(/\/(\d+)(?:\?|$)/)?.[1] ?? null;
