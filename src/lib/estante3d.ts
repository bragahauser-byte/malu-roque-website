/**
 * ESTANTE 3D (v14, rodada 12) — a coleção de CDs como objetos físicos (Three.js).
 *
 * Módulo sem React: recebe um elemento, os discos e callbacks, cria a cena e
 * devolve comandos. O componente ColecaoCDs cuida da ficha, do áudio, dos
 * controles e da acessibilidade.
 *
 * Unidade: 1 = 1 mm. A CAIXA é um jewel case de verdade (142 × 125 × 10,4):
 * tampa de acrílico com o encarte da frente por dentro, base com o encarte de
 * trás dobrado (verso + lombadas), bandeja com o cubo central e o CD.
 * As artes são as digitalizações da MESMA edição em CD (Cover Art Archive /
 * MusicBrainz), listadas em src/content/cds.json. Sem arte inventada.
 *
 * O CD (como os discos do site da A24 de Ravi Klaassens): face impressa até
 * perto da borda, com grão de papel; aro externo de policarbonato
 * transparente com a espessura à mostra; miolo transparente com o anel de
 * empilhamento cinza e o furo de 15 mm; face de dados prateada.
 *
 * RODADA 13 — QUATRO MOVIMENTOS, QUATRO NÍVEIS (nenhum interfere no outro):
 *   trilho (Group "raiz")   → só a posição: a fileira anda da direita para a
 *                             esquerda; nunca gira;
 *   objeto (Group "orient") → a orientação FIXA, igual em todas as caixas:
 *                             a lateral esquerda mais longe, a direita mais
 *                             perto (ORIENT); muda só no voo até o destaque;
 *   tampa (Group "tampa")   → a dobradiça (eixo vertical no canto esquerdo);
 *   CD (Group "cd")         → o giro de quando toca, só no disco aberto.
 *
 * MOVIMENTO DA FILEIRA (≥ 640 px; Music Playground de Victor Belinatti). O do anel está em RAIO, abaixo.
 * - fileira: os quinze discos lado a lado, na horizontal, andando devagar da
 *   direita para a esquerda (sem fim), todos na mesma diagonal;
 *   o CD fica guardado na caixa (só aparece quando ela abre);
 * - passar o mouse: a fileira desacelera até parar e a caixa sobe um pouco;
 * - clicar: a caixa voa até a esquerda, de frente, e as outras descem;
 *   clicar fora: ela volta voando para o seu lugar e as outras sobem;
 * - clicar na caixa em destaque: ela abre como um livro (a tampa gira na
 *   dobradiça: uma pequena resistência da trava, a abertura e um assentar
 *   quase sem rebote); clicar de novo: fecha pelo mesmo caminho, com o
 *   pequeno contato no fim. O CD gira na bandeja só enquanto toca.
 * - ÂNCORA: a borda esquerda do objeto em destaque fica sempre na borda
 *   esquerda do "palco" (um elemento do layout, medido): fechada ou aberta,
 *   a caixa começa onde começa o título. A escala não muda ao abrir.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type DiscoCena = {
  frente: string; // encarte da frente (url)
  verso: string; // encarte de trás com as lombadas (url)
  disco: string; // face impressa do CD (url, recortada no círculo)
  bandeja?: string; // arte sob a bandeja (url), quando existe
  titulo: string;
  artista: string;
  lombada: string; // cor de espera enquanto a arte carrega
};
export type Opcoes = {
  reduzido: boolean;
  /** o disco mais perto do centro da fileira mudou */
  aoCentro?: (i: number) => void;
  /** clique num disco da fileira */
  aoAbrir: (i: number) => void;
  /** clique fora da caixa em destaque */
  aoFora: () => void;
  /** clique na caixa em destaque (tocar / parar) */
  aoCaixa: () => void;
  aoPassar?: (i: number | null, x: number, y: number) => void;
  /** o retângulo (na página) reservado ao disco em destaque */
  palco?: () => DOMRect | null;
};
export type Estante = {
  cores: () => void;
  abrir: (i: number) => void;
  fechar: () => void;
  tocar: (sim: boolean) => void;
  /** abre ou fecha a caixa em destaque (a tampa na dobradiça) */
  caixa: (aberta: boolean) => void;
  aberta: () => boolean;
  /** mede de novo o palco (depois de o layout da ficha mudar) */
  medir: () => void;
  andar: (passos: number) => void;
  centro: () => number;
  largo: () => boolean;
  destruir: () => void;
};

// medidas (mm)
const L = 142, A = 125, E = 10.4;
const Z_FRENTE = E / 2, Z_JUNTA = 1.4, Z_FUNDO = -E / 2;
const Z_BANDEJA = 0.8;
const INLAY_L = 137.5, INLAY_A = 117.5, LOMB = 0.042; // fração da digitalização ocupada por cada lombada
const graus = Math.PI / 180;
const modulo = (a: number, n: number) => ((a % n) + n) % n;
const limita = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const curva = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mistura = (a: number, b: number, t: number) => a + (b - a) * t;

// fileira
const ESP = 158; // distância entre as caixas (142 de caixa na diagonal ≈ 132 na tela + o respiro entre elas)
const VEL = 0.11; // caixas por segundo (a deriva lenta da referência: ~1 caixa a cada 9 s)
const ORIENT_Y = -24 * graus; // a diagonal fixa: a lateral direita vem para perto, a esquerda vai para longe
const ORIENT_X = 3 * graus; // e o topo um pouco para trás (vista de quem olha a estante de pé)
/**
 * ANEL (celular, < 640 px; rodada 16, a partir do vídeo de referência) — as
 * mesmas caixas em pé sobre um prato oval, cada uma como um raio do círculo.
 * REPOUSO: nada anda sozinho e ninguém sobe. O anel gira só com o dedo ou as
 * setas, por uma mola sem rebote, com todas as caixas nos seus lugares.
 * ESCOLHA: com o anel quieto, a caixa da vez AVANÇA em direção a quem olha.
 * O caminho não cruza nenhuma vizinha:
 *   1. desliza para fora no próprio plano (as vizinhas são outros raios: a
 *      distância até elas só aumenta);
 *   2. só com a folga de girar (a borda de dentro já fora da roda), vira de
 *      frente e vem na direção da câmera, até ficar inteira adiante do prato;
 *   3. aberta, segue até o palco. As outras não saem do lugar: um véu da cor
 *      do fundo, num plano entre ela e o anel, as apaga aos poucos.
 * A volta é o mesmo caminho ao contrário, até o lugar exato de onde saiu.
 * A câmera não se move.
 */
const RAIO = 122; // mm do centro do anel ao centro de cada caixa
const RAIO_PRATO = 212;
const ESCOLHA = 30 * graus; // onde fica a da vez: à frente, um pouco à direita
const VISTA_ANEL = 29 * graus; // a altura do olhar
const DESLIZA = 106; // quanto ela desliza para fora antes de virar
const PERTO = 0.69; // a distância da câmera à caixa avançada (fração da distância ao centro do anel)
const VEU = 0.77; // e a do véu: atrás dela, adiante do prato
const T_SAIDA = 0.7, T_ENTRADA = 0.56; // segundos, do lugar no anel até a frente e de volta
const MOLA = 10; // rad/s da mola que leva o anel ao disco (amortecimento crítico: chega sem passar do ponto)
const MOLA_DEDO = 26;
const suave = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * k * (k * (k * 6 - 15) + 10);
};
// destaque
const T_VOO = 0.95, T_VOLTA = 0.85; // segundos
const GIRO_CD = 0.45 * Math.PI * 2; // rad/s do CD tocando
const TAMPA_ABERTA = 176 * graus; // aberta como um livro, quase plana (a dobradiça real não passa de ~178°)
/**
 * A DOBRADIÇA (rodada 14) — a física da caixa do Silent Hill 2 no Playground
 * de Victor Belinatti, estudada clicando na caixa e lida no código dele
 * (Playground-*.js): o percurso é um tempo t de 0 a 1 em 1,5 s, nos dois
 * sentidos, e o ângulo sai de uma curva para cada sentido.
 * ABRIR: até t = 0,32 a tampa luta com a trava (sobe só até 4,5%, com um
 * tremor mínimo); a trava solta e a tampa salta até 32% em 0,08 de tempo
 * (aceleração quadrática); daí desacelera em cúbica até assentar. No
 * instante em que a trava solta, a caixa inteira dá um pequeno estalo (um
 * giro de ±2° em z, a 70 rad/s, que some em ~0,3 s).
 * FECHAR: ease-in-out cúbico, com o último pedaço amaciado (smoothstep até
 * 0,07): a tampa encosta sem bater.
 * Inverter no meio: o tempo é remapeado para o ângulo atual na outra curva
 * (busca binária), sem salto.
 */
const T_DOBRA = 1.5;
const TRAVA = 0.32;
const curvaAbrir = (t: number) => {
  if (t < TRAVA) {
    const x = t / TRAVA;
    return 0.045 * x * x * (3 - 2 * x) + 0.004 * x * Math.sin(x * 42);
  }
  if (t < TRAVA + 0.08) {
    const x = (t - TRAVA) / 0.08;
    return 0.045 + 0.275 * x * x;
  }
  return 0.32 + 0.68 * (1 - (1 - (t - TRAVA - 0.08) / (1 - TRAVA - 0.08)) ** 3);
};
const degrau = (x: number, a: number, b: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const curvaFechar = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) * degrau(t, 0, 0.07);
/** o tempo, na curva dada, em que o ângulo vale v (a curva é crescente) */
function tempoDe(curvaF: (t: number) => number, v: number) {
  let a = 0, b = 1;
  for (let k = 0; k < 24; k++) {
    const m = (a + b) / 2;
    if (curvaF(m) < v) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
// o modelo da caixa (estudado nos jewel cases "Audio CD + Case" e "PSONE Resident Evil 3" do Sketchfab, sem usar os arquivos):
const FAIXA_DOBRA = 15.5; // a faixa à esquerda, junto da dobradiça, onde o plástico canelado aparece pela tampa
const ENC_X = L / 2 - 3.2 - 60.25; // o encarte encostado na borda da direita (sobra a faixa da dobradiça à esquerda)

// ── Geometrias ────────────────────────────────────────────────
/** o encarte de trás dobrado: lombada | verso | lombada, num só pedaço de papel */
function geometriaInlay() {
  const x = INLAY_L / 2, y = INLAY_A / 2, zb = Z_FUNDO + 0.45, zf = Z_JUNTA - 0.4;
  const s = LOMB;
  const quads: [number[][], number[], number[][]][] = [
    [[[x, -y, zb], [-x, -y, zb], [-x, y, zb], [x, y, zb]], [0, 0, -1], [[s, 0], [1 - s, 0], [1 - s, 1], [s, 1]]],
    [[[x, -y, zf], [x, -y, zb], [x, y, zb], [x, y, zf]], [1, 0, 0], [[0, 0], [s, 0], [s, 1], [0, 1]]],
    [[[-x, -y, zb], [-x, -y, zf], [-x, y, zf], [-x, y, zb]], [-1, 0, 0], [[1 - s, 0], [1, 0], [1, 1], [1 - s, 1]]],
  ];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  quads.forEach(([v, nm, t], q) => {
    v.forEach((p, k) => {
      pos.push(...p);
      nor.push(...nm);
      uv.push(...t[k]);
    });
    const b = q * 4;
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** anel plano cujo UV cobre o disco inteiro (120 mm): a digitalização vai de borda a borda */
function anelDisco(r0: number, r1: number) {
  const g = new THREE.RingGeometry(r0, r1, 128, 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 120 + 0.5, p.getY(k) / 120 + 0.5);
  uv.needsUpdate = true;
  return g;
}

/** estúdio para os reflexos do acrílico e do disco: paredes escuras, réguas de luz nas laterais e no alto */
function estudio() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0b0b0b, side: THREE.BackSide })));
  const regua = (x: number, z: number, ry: number, forca: number, w = 0.9, h = 7) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(forca), side: THREE.DoubleSide }));
    m.position.set(x, 0.6, z);
    m.rotation.y = ry;
    s.add(m);
  };
  regua(-4.6, 0.8, Math.PI / 2, 5);
  regua(4.6, -0.6, -Math.PI / 2, 3.5);
  const topo = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(1.6), side: THREE.DoubleSide }));
  topo.position.set(0, 4.8, -1.5);
  topo.rotation.x = Math.PI / 2;
  s.add(topo);
  return s;
}

/** várias cópias de uma peça num só desenho (as peças pequenas da caixa repetidas) */
function fundir(partes: [THREE.BufferGeometry, number, number, number][]) {
  const gs = partes.map(([g, x, y, z]) => g.clone().translate(x, y, z));
  const r = mergeGeometries(gs);
  gs.forEach((g) => g.dispose());
  return r;
}

/** o prato oval do anel (um disco baixo de borda arredondada, visto de cima) */
function geometriaPrato() {
  const r = RAIO_PRATO;
  return new THREE.LatheGeometry(
    [[0, 0], [r - 4, 0], [r - 4, 0], [r - 1.2, -1.2], [r, -4], [r, -4], [r, -17], [0, -17]].map(([x, y]) => new THREE.Vector2(x, y)),
    128,
  );
}

/** grão de papel da impressão do disco (ruído suave, repetido) */
function grao() {
  const t = 256;
  const c = document.createElement("canvas");
  c.width = c.height = t;
  const g = c.getContext("2d")!;
  const img = g.createImageData(t, t);
  let semente = 7;
  const aleat = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < t * t; k++) {
    const v = 128 + (aleat() - 0.5) * 120;
    img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = v;
    img.data[k * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // um leve desfoque junta os grãos (fibra, não chiado)
  g.filter = "blur(0.6px)";
  g.drawImage(c, 0, 0);
  const tx = new THREE.CanvasTexture(c);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(5, 5);
  return tx;
}

/** a sombra macia sob cada objeto (a luz difusa de estúdio do Playground) */
function manchaSombra() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(0,0,0,1)");
  r.addColorStop(0.45, "rgba(0,0,0,0.55)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// ── A estante ──────────────────────────────────────────────────
export function criarEstante(el: HTMLElement, discos: DiscoCena[], op: Opcoes): Estante {
  const n = discos.length;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.domElement.className = "estante__tela";
  el.appendChild(renderer.domElement);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const cena = new THREE.Scene();
  cena.background = new THREE.Color("#fefaee");
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  cena.environmentIntensity = 0.45;
  const envEstudio = pm.fromScene(estudio(), 0.02).texture;
  const camera = new THREE.PerspectiveCamera(22, 1, 10, 8000);

  // luz de foto de produto: chave suave do alto à esquerda, preenchimento, recorte por trás
  const chave = new THREE.DirectionalLight(0xffffff, 1.25);
  chave.position.set(-320, 520, 640);
  const preenche = new THREE.DirectionalLight(0xfff6ea, 0.35);
  preenche.position.set(500, 120, 400);
  const recorte = new THREE.DirectionalLight(0xffffff, 1.0);
  recorte.position.set(120, 420, -700);
  // no anel, o estúdio inteiro acompanha a altura do olhar: a caixa que vem até a câmera recebe a mesma luz do desktop
  const luzes = new THREE.Group();
  luzes.add(chave, preenche, recorte, new THREE.HemisphereLight(0xffffff, 0x8a8576, 0.35));
  cena.add(luzes);

  const texGrao = grao();
  const texSombra = manchaSombra();
  let opSombra = 0.16;

  function cores() {
    const cs = getComputedStyle(el);
    const fundo = getComputedStyle(document.body).backgroundColor;
    if (fundo && fundo !== "rgba(0, 0, 0, 0)") (cena.background as THREE.Color).set(fundo);
    const s = parseFloat(cs.getPropertyValue("--sombra-estante"));
    if (!Number.isNaN(s)) opSombra = s;
    const f = cena.background as THREE.Color;
    mVeu.color.copy(f);
    // o prato: o tom do fundo, um passo mais claro no verde e um passo mais fundo no creme
    const escuro = 0.3 * f.r + 0.59 * f.g + 0.11 * f.b < 0.3;
    mPrato.color.copy(f).lerp(new THREE.Color(escuro ? "#ffffff" : "#c9b27e"), escuro ? 0.035 : 0.42);
    pedir();
  }

  // ── o prato e o véu (só no anel) ──
  const mPrato = new THREE.MeshStandardMaterial({ color: 0xf4eddb, roughness: 0.82, envMapIntensity: 0.55 });
  const prato = new THREE.Mesh(geometriaPrato(), mPrato);
  prato.position.y = -A / 2 - 0.6;
  const mPratoSombra = new THREE.MeshBasicMaterial({ color: 0x000000, map: texSombra, transparent: true, depthWrite: false, opacity: 0.2 });
  const pratoSombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mPratoSombra);
  pratoSombra.rotation.x = -Math.PI / 2;
  pratoSombra.position.set(0, prato.position.y - 18, 0);
  pratoSombra.scale.setScalar(RAIO_PRATO * 2.16);
  pratoSombra.renderOrder = -2;
  const mVeu = new THREE.MeshBasicMaterial({ color: 0xfefaee, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const veu = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mVeu);
  veu.renderOrder = 10;
  veu.visible = prato.visible = pratoSombra.visible = false;
  cena.add(prato, pratoSombra, veu);

  // ── peças compartilhadas ──
  const geo = {
    tampa: new RoundedBoxGeometry(L, A, Z_FRENTE - Z_JUNTA, 3, 0.9),
    base: new RoundedBoxGeometry(L, A, Z_BANDEJA - 0.6 - Z_FUNDO, 3, 0.9),
    encarte: new THREE.PlaneGeometry(120.5, 120.5),
    inlay: geometriaInlay(),
    arteBandeja: new THREE.PlaneGeometry(INLAY_L, INLAY_A),
    bandeja: new THREE.BoxGeometry(INLAY_L - 1, INLAY_A - 0.6, Z_BANDEJA - (Z_FUNDO + 0.9)),
    poco: new THREE.RingGeometry(16, 60.6, 96),
    cubo: new THREE.CylinderGeometry(10.8, 11.6, 2.2, 12, 1),
    pino: new THREE.CylinderGeometry(1.5, 1.5, 9, 16),
    canelura: new THREE.BoxGeometry(0.55, INLAY_A - 6, 0.5),
    degrau: new THREE.BoxGeometry(0.7, A - 5, Z_FRENTE - Z_JUNTA - 0.6),
    aroH: new THREE.BoxGeometry(L - 2, 1.4, Z_FRENTE - Z_JUNTA + 0.2),
    aroV: new THREE.BoxGeometry(1.4, A - 2, Z_FRENTE - Z_JUNTA + 0.2),
    trava: new THREE.BoxGeometry(9, 2.2, 1.6),
    // o CD
    cdImpresso: anelDisco(17.5, 58.6),
    cdDados: new THREE.RingGeometry(17.5, 58.6, 128, 1),
    cdAro: new THREE.RingGeometry(58.6, 60, 128, 1),
    cdMiolo: new THREE.RingGeometry(9.2, 17.5, 96, 1),
    cdBeiraFuro: new THREE.RingGeometry(7.5, 9.2, 64, 1),
    cdEmpilha: new THREE.TorusGeometry(15.6, 0.55, 8, 96),
    cdBorda: new THREE.CylinderGeometry(60, 60, 1.2, 128, 1, true),
    cdFuro: new THREE.CylinderGeometry(7.5, 7.5, 1.2, 48, 1, true),
    sombra: new THREE.PlaneGeometry(1, 1),
    alvo: new THREE.BoxGeometry(L, A, E),
  };
  // o que se repete em cada caixa vira um desenho só: 15 caixas custam um terço das chamadas à placa de vídeo
  const zc = (Z_FRENTE - Z_JUNTA) / 2, cx0 = L / 2 - 1.6;
  const pecas = {
    caneluras: fundir(Array.from({ length: 11 }, (_, k) => [geo.canelura, -INLAY_L / 2 + 2.4 + k * 1.15, 0, Z_BANDEJA + 0.25])),
    aro: fundir([
      [geo.aroH, cx0, A / 2 - 0.7, zc],
      [geo.aroH, cx0, -A / 2 + 0.7, zc],
      [geo.aroV, cx0 + L / 2 - 0.7, 0, zc],
      [geo.aroV, cx0 - L / 2 + 0.7, 0, zc],
      ...[-44, 44].flatMap((x) => [A / 2 - 2.6, -A / 2 + 2.6].map((y): [THREE.BufferGeometry, number, number, number] => [geo.trava, cx0 + ENC_X + x, y, Z_FRENTE - Z_JUNTA - 1.6])),
    ]),
    pinos: fundir([-A / 2 + 6, A / 2 - 6].map((y) => [geo.pino, 0.2, y, -0.1])),
  };
  const mat = {
    // acrílico em duas camadas: corpo levíssimo + reflexo somado (só o brilho)
    acrilico: new THREE.MeshPhysicalMaterial({ color: 0xf4f6f4, roughness: 0.2, transparent: true, opacity: 0.07, depthWrite: false }),
    // rodada 13: o brilho do acrílico ficou mais "fotografado": verniz (clearcoat) liso que pega as réguas de luz
    // do estúdio nas bordas e em ângulo rasante (Fresnel), sem lavar a capa vista de frente
    reflexo: new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, specularIntensity: 0.5, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.15, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    bandejaPreta: new THREE.MeshPhysicalMaterial({ color: 0x060706, roughness: 0.3, clearcoat: 0.2, clearcoatRoughness: 0.3, envMapIntensity: 0.22 }),
    bandejaClara: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false }),
    poco: new THREE.MeshStandardMaterial({ color: 0x050605, roughness: 0.75, envMapIntensity: 0.4 }),
    papel: new THREE.MeshStandardMaterial({ color: 0xc4c0b6, roughness: 0.9, envMapIntensity: 0.4 }),
    pino: new THREE.MeshPhysicalMaterial({ color: 0xe9ece9, roughness: 0.15, transparent: true, opacity: 0.5 }),
    // CD: face de dados prateada; policarbonato transparente no aro e no miolo
    dados: new THREE.MeshPhysicalMaterial({ color: 0xd4d6d8, metalness: 1, roughness: 0.14, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 820 }),
    policarbonato: new THREE.MeshPhysicalMaterial({ color: 0xe9eef1, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 }),
    beiraFuro: new THREE.MeshPhysicalMaterial({ color: 0xc9d0d6, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
    empilha: new THREE.MeshPhysicalMaterial({ color: 0xa9b1b8, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.8 }),
    borda: new THREE.MeshPhysicalMaterial({ color: 0xc4c9cd, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    alvo: new THREE.MeshBasicMaterial({ visible: false }),
    // a borda do acrílico grosso pega luz (o friso claro em volta das caixas de referência)
    aro: new THREE.MeshPhysicalMaterial({ color: 0xfbfaf6, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.52, depthWrite: false, envMapIntensity: 1.8 }),
    degrau: new THREE.MeshPhysicalMaterial({ color: 0xcfd2d0, roughness: 0.2, transparent: true, opacity: 0.6, depthWrite: false }),
  };
  const comEstudio = [mat.reflexo, mat.dados, mat.policarbonato, mat.borda, mat.aro];
  mat.reflexo.envMap = envEstudio;
  mat.dados.envMap = envEstudio;
  mat.policarbonato.envMap = envEstudio;
  mat.borda.envMap = envEstudio;
  mat.aro.envMap = envEstudio; // as bordas polidas refletem as réguas de luz (o friso claro das fotos de produto)

  type Item = {
    raiz: THREE.Group; // trilho: só posição (e escala no destaque)
    orient: THREE.Group; // a orientação fixa do objeto
    caixa: THREE.Group; // o conteúdo da caixa (sem transformação própria)
    tampa: THREE.Group;
    cd: THREE.Group;
    sombra: THREE.Mesh;
    mSombra: THREE.MeshBasicMaterial;
    alvos: THREE.Object3D[];
    dentro: THREE.Object3D[]; // o que só se vê com a caixa aberta
    ordem: [THREE.Object3D, number][]; // a ordem de desenho de fábrica de cada peça
    mEncarte: THREE.MeshStandardMaterial;
    mInlay: THREE.MeshStandardMaterial;
    mCd: THREE.MeshPhysicalMaterial;
    mArte?: THREE.MeshStandardMaterial;
    tex: THREE.Texture[];
  };
  const itens: Item[] = discos.map((d, i) => {
    const caixa = new THREE.Group();
    const baseAcr = new THREE.Mesh(geo.base, mat.acrilico);
    baseAcr.position.z = (Z_BANDEJA - 0.6 + Z_FUNDO) / 2;
    const baseBrilho = new THREE.Mesh(geo.base, mat.reflexo);
    baseBrilho.position.copy(baseAcr.position);
    baseBrilho.renderOrder = 2;
    baseAcr.renderOrder = 1;
    const mInlay = new THREE.MeshStandardMaterial({ color: d.lombada, roughness: 0.66, envMapIntensity: 0.5, side: THREE.DoubleSide });
    const inlay = new THREE.Mesh(geo.inlay, mInlay);
    const bandeja = new THREE.Mesh(geo.bandeja, d.bandeja ? mat.bandejaClara : mat.bandejaPreta);
    bandeja.position.set(0, 0, (Z_BANDEJA + Z_FUNDO + 0.9) / 2);
    const poco = new THREE.Mesh(geo.poco, mat.poco);
    poco.position.set(1.5, 0, Z_BANDEJA + 0.03);
    poco.visible = !d.bandeja;
    const cubo = new THREE.Mesh(geo.cubo, d.bandeja ? mat.bandejaClara : mat.bandejaPreta);
    cubo.rotation.x = Math.PI / 2;
    cubo.position.set(1.5, 0, Z_BANDEJA + 0.6);
    caixa.add(baseAcr, baseBrilho, inlay, bandeja, poco, cubo);
    // as caneluras da bandeja na faixa da dobradiça (vistas pela tampa, à esquerda do encarte)
    caixa.add(new THREE.Mesh(pecas.caneluras, d.bandeja ? mat.bandejaClara : mat.bandejaPreta));
    let mArte: THREE.MeshStandardMaterial | undefined;
    if (d.bandeja) {
      mArte = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      const arte = new THREE.Mesh(geo.arteBandeja, mArte);
      arte.position.z = Z_FUNDO + 0.65;
      caixa.add(arte);
    }
    // tampa: gira na dobradiça (eixo vertical no canto −x, na junta)
    const tampa = new THREE.Group();
    tampa.position.set(-L / 2 + 1.6, 0, Z_JUNTA);
    const tampaAcr = new THREE.Mesh(geo.tampa, mat.acrilico);
    tampaAcr.position.set(L / 2 - 1.6, 0, (Z_FRENTE - Z_JUNTA) / 2);
    tampaAcr.renderOrder = 1;
    const tampaBrilho = new THREE.Mesh(geo.tampa, mat.reflexo);
    tampaBrilho.position.copy(tampaAcr.position);
    tampaBrilho.renderOrder = 2;
    const mEncarte = new THREE.MeshStandardMaterial({ color: d.lombada, roughness: 0.62, envMapIntensity: 0.5 });
    const encarte = new THREE.Mesh(geo.encarte, mEncarte);
    encarte.position.set(L / 2 - 1.6 + ENC_X, 0, Z_FRENTE - Z_JUNTA - 1.05);
    const costas = new THREE.Mesh(geo.encarte, mat.papel); // o verso do livreto (sem impressão inventada)
    costas.rotation.y = Math.PI;
    costas.position.copy(encarte.position).setZ(encarte.position.z - 0.3);
    const alvoTampa = new THREE.Mesh(geo.alvo, mat.alvo);
    alvoTampa.scale.z = 0.4;
    alvoTampa.position.copy(tampaAcr.position);
    alvoTampa.userData.i = i;
    tampa.add(tampaAcr, tampaBrilho, encarte, costas, alvoTampa);
    // o friso do acrílico grosso, o degrau que separa a faixa da dobradiça e as travas do encarte
    const aro = new THREE.Mesh(pecas.aro, mat.aro);
    aro.renderOrder = 3;
    tampa.add(aro);
    const degrau = new THREE.Mesh(geo.degrau, mat.degrau);
    degrau.position.set(cx0 + ENC_X - 61.2, 0, zc - 0.1);
    degrau.renderOrder = 3;
    tampa.add(degrau);
    const pinos = new THREE.Mesh(pecas.pinos, mat.pino);
    tampa.add(pinos);
    caixa.add(tampa);
    const alvo = new THREE.Mesh(geo.alvo, mat.alvo);
    alvo.userData.i = i;
    caixa.add(alvo);

    // o CD (como os da A24): impressão com grão, aro e miolo transparentes, anel de empilhamento
    const cd = new THREE.Group();
    const mCd = new THREE.MeshPhysicalMaterial({
      color: 0xc9cccd,
      roughness: 0.62,
      metalness: 0,
      bumpMap: texGrao,
      bumpScale: 0.35,
      clearcoat: 0.3,
      clearcoatRoughness: 0.32,
      envMapIntensity: 0.45,
    });
    const face = new THREE.Mesh(geo.cdImpresso, mCd);
    face.position.z = 0.6;
    face.userData.i = i;
    const dados = new THREE.Mesh(geo.cdDados, mat.dados);
    dados.rotation.y = Math.PI;
    dados.position.z = -0.6;
    const aroF = new THREE.Mesh(geo.cdAro, mat.policarbonato);
    aroF.position.z = 0.6;
    const aroT = aroF.clone();
    aroT.position.z = -0.6;
    const mioloF = new THREE.Mesh(geo.cdMiolo, mat.policarbonato);
    mioloF.position.z = 0.6;
    const mioloT = mioloF.clone();
    mioloT.position.z = -0.6;
    const beira = new THREE.Mesh(geo.cdBeiraFuro, mat.beiraFuro);
    beira.position.z = 0.62;
    const empilha = new THREE.Mesh(geo.cdEmpilha, mat.empilha);
    empilha.position.z = 0.75;
    empilha.scale.z = 0.6;
    const borda = new THREE.Mesh(geo.cdBorda, mat.borda);
    borda.rotation.x = Math.PI / 2;
    const furo = new THREE.Mesh(geo.cdFuro, mat.beiraFuro);
    furo.rotation.x = Math.PI / 2;
    for (const m of [aroF, aroT, mioloF, mioloT]) m.renderOrder = 3;
    cd.add(face, dados, aroF, aroT, mioloF, mioloT, beira, empilha, borda, furo);

    // a sombra macia embaixo
    const mSombra = new THREE.MeshBasicMaterial({ color: 0x000000, map: texSombra, transparent: true, depthWrite: false, opacity: 0.16 });
    const sombra = new THREE.Mesh(geo.sombra, mSombra);
    sombra.rotation.x = -Math.PI / 2;
    sombra.renderOrder = -1;

    // o CD mora na bandeja (coordenadas da caixa); o único movimento dele é o giro de quando toca
    cd.position.set(1.5, 0, Z_BANDEJA + 0.75);
    cd.rotation.z = i * 0.9;
    caixa.add(cd);
    const orient = new THREE.Group();
    orient.add(caixa);
    const raiz = new THREE.Group();
    raiz.add(orient);
    cena.add(raiz, sombra);
    const ordem: [THREE.Object3D, number][] = [];
    raiz.traverse((o) => void ordem.push([o, o.renderOrder]));
    return { raiz, orient, caixa, tampa, cd, sombra, mSombra, alvos: [alvo, alvoTampa, face], dentro: d.bandeja ? [costas, pinos] : [costas, pinos, poco, cubo], ordem, mEncarte, mInlay, mCd, mArte, tex: [] };
  });

  // carregamento progressivo: os do centro primeiro; frente, depois CD, verso e bandeja
  // a imagem é decodificada fora da linha principal; a ida para a placa de vídeo (uma por quadro)
  // espera qualquer movimento terminar: é ela que fazia a animação engasgar
  const carregador = new THREE.ImageBitmapLoader();
  carregador.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const prontas: [number, THREE.Texture, THREE.MeshStandardMaterial][] = [];
  let destruido = false;
  let pos = 0; // posição contínua da fileira (em caixas)
  const perto = [...itens.keys()].sort((a, b) => Math.min(modulo(a, n), modulo(-a, n)) - Math.min(modulo(b, n), modulo(-b, n)));
  const fila: [number, "frente" | "disco" | "verso" | "bandeja"][] = [];
  for (const tipo of ["frente", "disco", "verso", "bandeja"] as const) for (const i of perto) if (discos[i][tipo]) fila.push([i, tipo]);
  (async () => {
    let k = 0;
    const um = async (): Promise<void> => {
      while (k < fila.length && !destruido) {
        const [i, tipo] = fila[k++];
        try {
          const bmp = await carregador.loadAsync(discos[i][tipo]!);
          if (destruido) return bmp.close();
          const t = new THREE.Texture(bmp);
          t.flipY = false; // já veio virada
          t.needsUpdate = true;
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = aniso;
          const it = itens[i];
          const alvoM = tipo === "frente" ? it.mEncarte : tipo === "verso" ? it.mInlay : tipo === "disco" ? it.mCd : it.mArte!;
          prontas.push([i, t, alvoM]);
          pedir();
        } catch {
          /* sem a arte, fica a cor de espera */
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, um));
  })();
  /** veste uma arte que já chegou */
  function vestir() {
    const x = prontas.shift();
    if (!x) return;
    const [i, t, m] = x;
    itens[i].tex.push(t);
    renderer.initTexture(t);
    m.map = t;
    m.color.set(0xffffff);
    m.needsUpdate = true;
    // os materiais do CD e do interior só aparecem com a caixa aberta: compilados aqui, não no meio da abertura
    if (m === itens[i].mCd && !aquecido) {
      aquecido = true;
      void renderer.compileAsync(cena, camera).catch(() => {});
    }
  }
  let aquecido = false;

  // ── estado ──
  let vel = op.reduzido ? 0 : VEL; // velocidade atual da fileira (caixas/s)
  let tween: { de: number; para: number; ini: number; dur: number } | null = null;
  let focoI = -1; // a caixa em destaque (ou a que está voltando)
  let foco = 0, focoAlvo = 0;
  // a tampa: um percurso de "de" até "para" (0 fechada, 1 aberta), com a curva da direção
  let tampa = 0; // ângulo atual, em fração de TAMPA_ABERTA
  let tampaT = 0; // o tempo da dobradiça (0 fechada … 1 aberta), na curva do sentido atual
  let tampaAlvo = 0;
  let estalo = 0, relogio = 0; // o tremor de quando a trava solta
  let tocando = false;
  let giroCd = 0, velCd = 0;
  let passando: number | null = null;
  const passandoV = new Float32Array(n);
  let largo = true;
  let anel = false; // o arranjo radial do celular
  let distAnel = 1;
  const mola = { v: 0, alvo: 0 }; // a mola que gira o anel (caixas/s, posição de destino)
  const saida = new Float32Array(n); // de cada caixa: 0 no lugar … 1 à frente, virada para quem olha
  let daVez = 0; // a caixa que deve avançar quando o anel parar (-1: nenhuma)
  let proximo = -1; // o disco escolhido enquanto outro ainda está em destaque
  let visivel = true;
  let centroAvisado = -1;
  let meiaLargura = 3; // quantas caixas cabem de cada lado do centro (para não desenhar as de fora)
  let palcoR: { x: number; y: number; w: number; h: number } | null = null;

  function medir() {
    const cr = el.getBoundingClientRect();
    const r = op.palco?.();
    palcoR = r && r.width > 0 && r.height > 0 ? { x: r.left - cr.left, y: r.top - cr.top, w: r.width, h: r.height } : null;
    pedir();
  }

  function enquadrar() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    largo = w >= 1000;
    const t = Math.tan((camera.fov * graus) / 2);
    // o TAMANHO da caixa vem da altura do palco (não da largura): numa tela
    // larga cabem mais caixas, nunca caixas espremidas ou encolhidas
    const fracao = largo ? 0.5 : w >= 640 ? 0.5 : 0.46;
    const d = A / (fracao * 2 * t);
    const el4 = 4 * graus;
    camera.position.set(0, d * Math.sin(el4), d * Math.cos(el4));
    camera.lookAt(0, -2, 0);
    const era = anel;
    anel = w < 640;
    prato.visible = pratoSombra.visible = anel;
    const giroLuz = anel ? -(VISTA_ANEL - 4 * graus) : 0;
    luzes.rotation.x = giroLuz;
    cena.environmentRotation.x = giroLuz;
    for (const m of comEstudio) m.envMapRotation.x = giroLuz;
    mat.reflexo.envMapIntensity = anel ? 0.4 : 1.15; // ao virar na mão de quem olha, a luz passa pela capa sem apagá-la
    if (anel) {
      // o prato inteiro cabe na largura e na altura; a câmera não se move mais
      distAnel = Math.max(176 / t, (RAIO_PRATO + 14) / (t * camera.aspect));
      camera.position.set(0, distAnel * Math.sin(VISTA_ANEL), distAnel * Math.cos(VISTA_ANEL));
      camera.lookAt(0, -26, 0); // o anel um pouco acima do meio: sobra embaixo para a caixa que desliza para fora
      camera.updateMatrixWorld();
      if (!era) {
        tween = null;
        vel = 0;
        mola.v = 0;
        mola.alvo = pos = Math.round(pos);
        daVez = modulo(pos, n);
      }
    } else saida.fill(0);
    camera.updateProjectionMatrix();
    meiaLargura = (d * t * camera.aspect) / ESP + 1.2;
    medir();
  }

  // ── poses ──
  const tmpE = new THREE.Euler(0, 0, 0, "YXZ");
  const qOrient = new THREE.Quaternion().setFromEuler(new THREE.Euler(ORIENT_X, ORIENT_Y, 0, "YXZ"));

  const qCam = new THREE.Quaternion();
  const vFrente = new THREE.Vector3(), vDir = new THREE.Vector3(), vCima = new THREE.Vector3(), vTmp = new THREE.Vector3();
  /**
   * O destaque, no espaço da câmera, ancorado no palco medido: a borda
   * esquerda da caixa FECHADA fica na borda esquerda do palco, e a base
   * fica no chão do palco. Aberta, a tampa gira para a esquerda na
   * dobradiça e a base desliza para a direita na mesma medida, de modo que
   * nenhuma parte passa da borda esquerda (o título, logo abaixo, começa ali).
   * fi = ângulo da tampa (fração de TAMPA_ABERTA).
   */
  function poseFoco(fi: number): { p: THREE.Vector3; q: THREE.Quaternion; s: number } {
    camera.getWorldQuaternion(qCam);
    vFrente.set(0, 0, -1).applyQuaternion(qCam);
    vDir.set(1, 0, 0).applyQuaternion(qCam);
    vCima.set(0, 1, 0).applyQuaternion(qCam);
    const W = el.clientWidth || 1, H = el.clientHeight || 1;
    const t = Math.tan((camera.fov * graus) / 2);
    const r = palcoR ?? { x: W * 0.06, y: H * 0.08, w: W * 0.88, h: H * 0.84 };
    // a caixa aberta (2 × 142 mm) tem de caber na largura do palco; a fechada, na altura
    const hpx = Math.min(r.h, (r.w * A) / (2 * L + 6));
    const d = (A * H) / (hpx * 2 * t);
    const Hd = 2 * d * t, Wd = Hd * camera.aspect;
    const esq = (r.x / W - 0.5) * Wd;
    const cy = (0.5 - (r.y + r.h - hpx / 2) / H) * Hd;
    // quase de frente, com um resto da diagonal (lê como objeto, não como imagem)
    tmpE.set(-2 * graus, -6 * graus, 0);
    const q = qCam.clone().multiply(new THREE.Quaternion().setFromEuler(tmpE));
    const base = camera.position.clone().addScaledVector(vFrente, d).addScaledVector(vCima, cy);
    /** onde a caixa fica com a tampa nesse ângulo: a inclinação e a perspectiva tiram a borda do lugar, então
        projeta a borda esquerda DE VERDADE (canto da dobradiça e ponta da tampa) e a põe na borda do palco */
    const pousada = (ang: number) => {
      const x = esq + L / 2 + (L * (1 - Math.cos(ang))) / 2, xh = -L / 2 + 1.6;
      let minX = Infinity;
      for (const y of [-A / 2, A / 2])
        for (const [lx, lz] of [
          [-L / 2, Z_FRENTE],
          [-L / 2, Z_FUNDO],
          [xh + L * Math.cos(ang), Z_JUNTA + L * Math.sin(ang)],
        ]) {
          vTmp.set(lx, y, lz).applyQuaternion(q).add(base).addScaledVector(vDir, x).project(camera);
          minX = Math.min(minX, ((vTmp.x + 1) / 2) * W);
        }
      return Number.isFinite(minX) ? x + ((r.x - minX) * Wd) / W : x;
    };
    // entre fechada e aberta, desliza junto com a tampa, sem degrau (rodada 16: corrigir a borda
    // a cada quadro prendia a caixa no instante em que a tampa cruzava a dobradiça)
    const vai = (1 - Math.cos(fi * TAMPA_ABERTA)) / (1 - Math.cos(TAMPA_ABERTA));
    const p = base.addScaledVector(vDir, mistura(pousada(0), pousada(TAMPA_ABERTA), vai));
    return { p, q, s: 1 };
  }

  const pFila = new THREE.Vector3();
  const qLugar = new THREE.Quaternion(), qFrente = new THREE.Quaternion();
  const pFrente = new THREE.Vector3();
  /** a pose da caixa avançada, no espaço da câmera: adiante do prato, de frente, acima do seu lugar */
  function poseAvancada() {
    const t = Math.tan((camera.fov * graus) / 2);
    const d = distAnel * PERTO;
    camera.getWorldQuaternion(qCam);
    vFrente.set(0, 0, -1).applyQuaternion(qCam);
    vDir.set(1, 0, 0).applyQuaternion(qCam);
    vCima.set(0, 1, 0).applyQuaternion(qCam);
    const meia = d * t * camera.aspect; // meia largura visível nessa distância
    pFrente.copy(camera.position).addScaledVector(vFrente, d).addScaledVector(vDir, Math.min(meia * 0.44, meia * 0.95 - L / 2)).addScaledVector(vCima, d * t * 0.06);
    tmpE.set(-2 * graus, -8 * graus, 0);
    qFrente.copy(qCam).multiply(qTmp.setFromEuler(tmpE));
  }
  const qTmp = new THREE.Quaternion();
  /** a caixa no anel: escreve pFila e qLugar. k = quanto ela saiu (0 no lugar, 1 à frente); devolve o giro no chão */
  function lugarNoAnel(s: number, k: number, passa: number): number {
    const phi = ESCOLHA + (s / n) * Math.PI * 2;
    const raio = RAIO + passa * 5 + DESLIZA * suave(0, 0.5, k); // 1. desliza no próprio plano
    pFila.set(Math.sin(phi) * raio, 0, Math.cos(phi) * raio);
    const giro = phi - Math.PI / 2; // a capa para o lado de quem olha
    tmpE.set(0, giro, 0);
    qLugar.setFromEuler(tmpE);
    if (k > 0) {
      pFila.lerp(pFrente, suave(0.2, 1, k)); // 2. vem na direção da câmera
      qLugar.slerp(qFrente, suave(0.55, 1, k)); // e vira de frente (o percurso foi medido: 10,8 mm de folga, a mesma de parada)
    }
    return giro;
  }
  const qEstalo = new THREE.Quaternion(), eixoVisao = new THREE.Vector3(0, 0, 1);
  const caiu = new Float32Array(n);
  const ordemAtual = new Uint8Array(n);

  function aplicar() {
    const fo = curva(foco);
    if (anel) poseAvancada();
    const pf = focoI >= 0 && foco > 0 ? poseFoco(tampa) : null;
    const desce = curva(limita(foco * 1.25, 0, 1)); // as outras descem um pouco antes
    const chao = -A / 2 - 16;
    itens.forEach((it, i) => {
      let s = modulo(i - pos, n);
      if (s >= n / 2) s -= n;
      // TRILHO: só a posição na fileira (e o leve subir do hover)
      let giro = 0;
      if (anel) giro = lugarNoAnel(s, saida[i], passandoV[i]);
      else {
        pFila.set(s * ESP, passandoV[i] * 7, passandoV[i] * 10);
        qLugar.copy(qOrient);
      }
      const ehFoco = i === focoI && !!pf;
      it.raiz.scale.setScalar(1);
      if (ehFoco) {
        // o voo: sai da fileira em arco até o palco; a orientação vai da diagonal ao quase-frontal
        const arco = Math.sin(Math.PI * fo);
        it.raiz.position.copy(pFila).lerp(pf!.p, fo);
        if (!anel) it.raiz.position.y += arco * 0.22 * A; // no anel ela vem reto, em profundidade
        it.orient.quaternion.copy(qLugar).slerp(pf!.q, fo);
        // o estalo da trava: um tremor mínimo da caixa inteira em torno do eixo de visão
        if (estalo) it.orient.quaternion.multiply(qEstalo.setFromAxisAngle(eixoVisao, estalo * 0.035 * Math.sin(relogio * 70)));
      } else {
        it.raiz.position.copy(pFila);
        it.orient.quaternion.copy(qLugar); // OBJETO: na fileira, a diagonal fixa; no anel, o raio do círculo
        if (focoI >= 0 && !anel) {
          // as outras descem e somem de cena (um pouco de atraso para as mais distantes)
          const k = limita(desce * 1.17 - Math.min(Math.abs(s), 4) * 0.04, 0, 1);
          it.raiz.position.y -= 260 * k;
          it.raiz.position.z -= 60 * k;
          caiu[i] = k;
        } else caiu[i] = 0;
      }
      const p = it.raiz.position;
      const longe = !anel && Math.abs(s) > meiaLargura && !ehFoco;
      it.raiz.visible = !longe && caiu[i] < 0.999;
      // o que está à frente do véu é desenhado depois dele
      const frente = anel && (ehFoco || saida[i] > 0) ? 20 : 0;
      if (frente !== ordemAtual[i]) {
        ordemAtual[i] = frente;
        for (const [o, r] of it.ordem) o.renderOrder = r + frente;
      }
      for (const o of it.dentro) o.visible = ehFoco && tampa > 0;
      // TAMPA: só a dobradiça
      it.tampa.rotation.y = ehFoco ? -TAMPA_ABERTA * tampa : 0;
      // CD: só o giro de quando toca; só aparece com a caixa aberta
      it.cd.rotation.z = ehFoco ? i * 0.9 - giroCd : i * 0.9;
      it.cd.visible = ehFoco && fo > 0.5 && tampa > 0.02;

      // a sombra: uma mancha macia no chão, sob a caixa (e sob o livro aberto)
      const sm = it.sombra;
      sm.visible = it.raiz.visible;
      sm.rotation.z = 0;
      if (ehFoco) {
        const aberta = limita(tampa, 0, 1);
        sm.position.set(p.x - L * 0.5 * aberta, p.y - (A / 2 + 20), p.z - 10);
        sm.scale.set(L * (1.2 + aberta), 64, 1);
        it.mSombra.opacity = opSombra * 0.9 * (anel ? fo : 1);
        sm.renderOrder = anel ? 11 : -1;
      } else if (anel) {
        // a sombra fica no prato e se dissolve enquanto a caixa se afasta dele
        sm.position.set(p.x, -A / 2 - 0.2, p.z);
        sm.rotation.z = giro;
        sm.scale.set(L * 1.12, 40, 1);
        sm.renderOrder = -1;
        it.mSombra.opacity = opSombra * (1 - suave(0, 0.35, saida[i]));
      } else {
        // na diagonal a caixa ocupa ~132 mm de largura e um pouco de fundo
        sm.position.set(p.x + 4, chao + Math.min(0, p.y), p.z + 2);
        sm.scale.set(L * 1.1, 58, 1);
        it.mSombra.opacity = opSombra * (1 - caiu[i]) * (1 - 0.4 * passandoV[i]);
      }
    });
    // 3. o véu: um plano de verdade, atrás da caixa e adiante do anel
    veu.visible = anel && fo > 0;
    if (veu.visible) {
      const d = distAnel * VEU, h = 2.2 * d * Math.tan((camera.fov * graus) / 2);
      veu.position.copy(camera.position).addScaledVector(vFrente, d);
      veu.quaternion.copy(qCam);
      veu.scale.set(h * camera.aspect, h, 1);
      mVeu.opacity = suave(0, 0.8, foco);
    }
  }

  // ── laço ──
  let quadro = 0;
  let antes = 0;
  function pedir() {
    if (!quadro && !destruido) quadro = requestAnimationFrame(passo);
  }
  const aproximar = (v: number, alvo: number, d: number) => (Math.abs(alvo - v) <= d ? alvo : v + d * Math.sign(alvo - v));
  function passo(agora: number) {
    quadro = 0;
    const dt = antes ? Math.min((agora - antes) / 1000, 0.05) : 1 / 60;
    antes = agora;
    let continuar = false;

    // a deriva: anda devagar; para quando o mouse está sobre um disco, num destaque, ou arrastando
    const parado = op.reduzido || passando !== null || focoI >= 0 || arrasto !== null || tween !== null;
    const alvoVel = parado ? 0 : VEL;
    if (anel) continuar = passoAnel(dt);
    else if (!arrasto && !tween) {
      vel += (alvoVel - vel) * (1 - Math.exp(-dt / 0.45));
      if (Math.abs(vel - alvoVel) < 1e-4) vel = alvoVel;
      if (vel !== 0) {
        pos += vel * dt;
        continuar = true;
      }
    }
    if (tween) {
      const k = Math.min((agora - tween.ini) / tween.dur, 1);
      pos = mistura(tween.de, tween.para, curva(k));
      if (k >= 1) tween = null;
      continuar = true;
    }

    // destaque, tampa e giro do CD (por tempo, não por quadro)
    // no anel: só parte para o palco depois de sair do meio das vizinhas, e só volta com a tampa quase fechada
    const espera = anel && (focoAlvo ? saida[focoI] < 0.8 : tampa > 0.2);
    if (foco !== focoAlvo && espera) continuar = true;
    else if (foco !== focoAlvo) {
      foco = op.reduzido ? focoAlvo : aproximar(foco, focoAlvo, dt / ((focoAlvo ? T_VOO : T_VOLTA) * (anel ? 0.86 : 1)));
      if (foco === 0 && focoAlvo === 0) {
        focoI = -1;
        if (proximo >= 0) {
          const i = proximo, cx = caixaPedida;
          proximo = -1;
          abrir(i);
          if (cx) moverTampa(1);
        }
      }
      continuar = true;
    }
    relogio += dt;
    if (tampaT !== tampaAlvo) {
      const antesT = tampaT;
      tampaT = op.reduzido ? tampaAlvo : limita(tampaT + (tampaAlvo ? 1 : -1) * (dt / (focoAlvo ? T_DOBRA : T_DOBRA * 0.6)), 0, 1); // de saída, a tampa fecha antes de a caixa pousar
      if (tampaAlvo && antesT < TRAVA && tampaT >= TRAVA) estalo = 1; // a trava soltou
      tampa = tampaAlvo ? curvaAbrir(tampaT) : curvaFechar(tampaT);
      continuar = true;
    }
    if (estalo > 0.001) {
      estalo *= Math.exp(-9 * dt);
      continuar = true;
    } else estalo = 0;
    const alvoCd = tocando && tampa > 0.85 && !op.reduzido ? GIRO_CD : 0;
    if (velCd !== alvoCd || velCd > 0) {
      velCd += (alvoCd - velCd) * (1 - Math.exp(-dt / (alvoCd ? 0.5 : 0.7)));
      if (Math.abs(velCd - alvoCd) < 0.01) velCd = alvoCd;
      giroCd += velCd * dt;
      if (velCd > 0) continuar = true;
    }
    for (let i = 0; i < n; i++) {
      const alvo = passando === i ? 1 : 0;
      if (Math.abs(passandoV[i] - alvo) > 0.002) {
        passandoV[i] += (alvo - passandoV[i]) * (op.reduzido ? 1 : 1 - Math.exp(-dt / 0.09));
        continuar = true;
      } else passandoV[i] = alvo;
    }

    const c = modulo(Math.round(pos), n);
    if (c !== centroAvisado) {
      centroAvisado = c;
      op.aoCentro?.(c);
    }
    const emMovimento = arrasto?.moveu || tween !== null || foco !== focoAlvo || tampaT !== tampaAlvo || (anel && continuar);
    if (prontas.length && !emMovimento) vestir();
    aplicar();
    renderer.render(cena, camera);
    if (prontas.length) continuar = true;
    if (continuar && visivel) pedir();
    else antes = 0;
  }

  /** o anel: a mola leva ao disco; parado, a da vez avança; uma caixa fora do lugar por vez */
  function passoAnel(dt: number): boolean {
    let mexe = false;
    // o anel só gira com todas as caixas no próprio plano (até 0,2 do caminho a caixa só deslizou para fora):
    // girar com uma delas à frente a faria atravessar as vizinhas
    const x = pos - mola.alvo;
    const livre = saida.every((k) => k <= 0.2) || (!arrasto?.moveu && Math.abs(x) < 0.06); // (o fim da mola, um grau e meio, pode)
    if (x !== 0 || mola.v !== 0) {
      mexe = true;
      const dedo = !!arrasto?.moveu;
      if (op.reduzido || (!dedo && Math.abs(x) < 4e-4 && Math.abs(mola.v) < 4e-3)) {
        pos = mola.alvo;
        mola.v = 0;
      } else if (livre) {
        // mola com amortecimento crítico, resolvida exata (não depende da taxa de quadros);
        // com o dedo, a mesma mola, mais firme: acompanha sem repassar o tremor do toque
        const w = dedo ? MOLA_DEDO : MOLA;
        const b = mola.v + w * x, e = Math.exp(-w * dt);
        pos = mola.alvo + (x + b * dt) * e;
        mola.v = (mola.v - w * b * dt) * e;
      }
    }
    const quieto = !arrasto?.moveu && Math.abs(pos - mola.alvo) < 0.06;
    const quem = focoI >= 0 && (focoAlvo || foco > 0.1) ? focoI : quieto ? daVez : -1;
    for (let i = 0; i < n; i++) {
      // a nova só sai com todas as outras de volta ao lugar
      const vai = i === quem && quieto && saida.every((k, j) => j === i || k === 0);
      const alvo = vai ? 1 : 0;
      if (saida[i] === alvo) continue;
      saida[i] = op.reduzido ? alvo : aproximar(saida[i], alvo, dt / (alvo ? T_SAIDA : focoI >= 0 || quieto ? T_ENTRADA : T_ENTRADA * 0.7)); // com o anel esperando, a volta é mais curta
      mexe = true;
    }
    // esperando a vez (o anel quase parado ou outra caixa ainda voltando)
    return mexe || (quem >= 0 && saida[quem] < 1);
  }

  // ── comandos ──
  function moverTampa(para: number) {
    if (tampaAlvo === para) return;
    // inverter no meio do caminho: o tempo vai para o ponto da outra curva com o mesmo ângulo
    if (tampaT > 0 && tampaT < 1) tampaT = tempoDe(para ? curvaAbrir : curvaFechar, tampa);
    tampaAlvo = para;
    pedir();
  }
  let caixaPedida = false; // a tampa pedida para o disco que ainda vai chegar
  function abrir(i: number) {
    if (anel) {
      if (focoI >= 0 && focoI !== i) {
        // outro disco em destaque: ele volta primeiro, pelo mesmo caminho
        proximo = i;
        caixaPedida = false;
        focoAlvo = 0;
        tocando = false;
        moverTampa(0);
        return;
      }
      proximo = -1;
      // o anel gira pelo lado mais curto até o disco escolhido
      let volta = modulo(i - Math.round(pos), n);
      if (volta > n / 2) volta -= n;
      mola.alvo = Math.round(pos) + volta;
      daVez = i;
    }
    if (focoI >= 0 && focoI !== i) {
      // trocou de disco direto (lista acessível): o anterior volta sem voo
      foco = 0;
      tampa = tampaAlvo = 0;
      tampaT = 0;
      estalo = 0;
    }
    focoI = i;
    focoAlvo = 1;
    passando = null;
    op.aoPassar?.(null, 0, 0);
    pedir();
  }
  function fechar() {
    proximo = -1;
    daVez = -1; // de volta ao lugar, fica no lugar: a próxima a avançar é a próxima escolhida
    focoAlvo = 0;
    moverTampa(0);
    tocando = false;
    pedir();
  }
  function tocar(sim: boolean) {
    if (focoI < 0) return;
    tocando = sim;
    pedir();
  }
  function caixa(aberta: boolean) {
    if (focoI < 0) return;
    if (proximo >= 0) caixaPedida = aberta;
    else moverTampa(aberta ? 1 : 0);
  }
  function andar(p: number) {
    if (focoI >= 0) return;
    if (anel) {
      mola.alvo = Math.round(mola.alvo) + p;
      daVez = modulo(mola.alvo, n);
      return pedir();
    }
    const de = pos;
    const para = Math.round(tween ? tween.para : pos) + p;
    tween = { de, para, ini: performance.now(), dur: op.reduzido ? 1 : 650 };
    vel = 0;
    pedir();
  }

  // ── ponteiro ──
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function acertar(ev: PointerEvent): number | null {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const alvos = itens.filter((it, i) => it.raiz.visible && (focoI < 0 || i === focoI)).flatMap((it) => it.alvos);
    const h = ray.intersectObjects(alvos, false)[0];
    return h ? (h.object.userData.i as number) : null;
  }
  let arrasto: { x: number; ini: number; moveu: boolean; ultimo: number; t: number; v: number; id: number } | null = null;
  const pxPorCaixa = () => {
    if (anel) return el.clientWidth / 5.5; // a borda da frente do prato acompanha o dedo
    const t = Math.tan((camera.fov * graus) / 2);
    const Wd = 2 * camera.position.length() * t * camera.aspect;
    return (el.clientWidth * ESP) / Wd;
  };
  const tela3d = renderer.domElement;
  const aoDescer = (ev: PointerEvent) => {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    arrasto = { x: ev.clientX, ini: pos, moveu: false, ultimo: ev.clientX, t: performance.now(), v: 0, id: ev.pointerId };
  };
  const aoMover = (ev: PointerEvent) => {
    const a = arrasto;
    if (!a) {
      if (ev.pointerType === "mouse") {
        const i = acertar(ev);
        const novo = focoI >= 0 ? null : i;
        if (novo !== passando) {
          passando = novo;
          pedir();
        }
        // a mãozinha amarela do site (--cursor-mao, base.css) só sobre a superfície da caixa
        tela3d.style.cursor = i === null ? "" : "var(--cursor-mao)";
        const r = el.getBoundingClientRect();
        op.aoPassar?.(novo, ev.clientX - r.left, ev.clientY - r.top);
      }
      return;
    }
    if (focoI >= 0) return;
    const dx = ev.clientX - a.x;
    if (!a.moveu && Math.abs(dx) < 6) return;
    if (!a.moveu) {
      a.moveu = true;
      // a contagem começa aqui: sem o salto dos primeiros 6 px, e de onde o anel está agora
      a.x = a.ultimo = ev.clientX;
      a.ini = pos;
      a.t = performance.now();
      daVez = -1;
      tela3d.setPointerCapture(a.id);
      tween = null;
      passando = null;
      op.aoPassar?.(null, 0, 0);
    }
    const t = performance.now();
    a.v = 0.8 * ((ev.clientX - a.ultimo) / Math.max(t - a.t, 1)) + 0.2 * a.v; // px/ms
    a.ultimo = ev.clientX;
    a.t = t;
    if (anel) mola.alvo = a.ini - dx / pxPorCaixa();
    else pos = a.ini - dx / pxPorCaixa();
    pedir();
  };
  const aoSoltar = (ev: PointerEvent) => {
    const a = arrasto;
    arrasto = null;
    if (!a) return;
    if (a.moveu) {
      // solta com o impulso do dedo, que se dissolve de volta na deriva
      const parou = performance.now() - a.t > 90; // o dedo parou antes de soltar: sem impulso
      vel = parou ? 0 : limita((-a.v * 1000) / pxPorCaixa(), -4, 4);
      pousar(vel);
      return;
    }
    const i = acertar(ev);
    if (focoI >= 0 && focoAlvo === 1) {
      if (i === focoI) op.aoCaixa();
      else if (!anel || foco === 1) op.aoFora(); // no anel, um toque enquanto ela ainda vem não a manda embora
      return;
    }
    if (i !== null && focoI < 0) op.aoAbrir(i);
  };
  /** solto (ou interrompido pela rolagem da página), o anel segue o impulso até o disco mais perto */
  function pousar(v: number) {
    if (anel) {
      mola.alvo = Math.round(mola.alvo + v * 0.24);
      daVez = modulo(mola.alvo, n);
      vel = 0;
    }
    pedir();
  }
  const aoCancelar = () => {
    const a = arrasto;
    arrasto = null;
    if (a?.moveu) pousar(0);
  };
  const aoSair = () => {
    if (passando !== null) {
      passando = null;
      pedir();
    }
    tela3d.style.cursor = "";
    op.aoPassar?.(null, 0, 0);
  };
  tela3d.addEventListener("pointerdown", aoDescer);
  tela3d.addEventListener("pointermove", aoMover);
  tela3d.addEventListener("pointerup", aoSoltar);
  tela3d.addEventListener("pointercancel", aoCancelar);
  tela3d.addEventListener("pointerleave", aoSair);

  // fora da tela (ou em outra aba) a fileira não anda: poupa bateria
  const io = new IntersectionObserver((e) => {
    visivel = e[0]?.isIntersecting ?? true;
    if (visivel) pedir();
  });
  io.observe(el);
  const aba = () => {
    visivel = document.visibilityState === "visible";
    if (visivel) pedir();
  };
  document.addEventListener("visibilitychange", aba);

  const ro = new ResizeObserver(enquadrar);
  ro.observe(el);
  cores();
  enquadrar();
  // só nas provas (NEXT_PUBLIC_PROVA): o roteiro que mede colisões lê as poses de verdade; some do site publicado
  if (process.env.NEXT_PUBLIC_PROVA) Object.assign(window, { __estante: { itens, camera, medidas: [L, A, E], estado: () => ({ pos, foco, focoI, tampa, saida: [...saida], alvo: mola.alvo, prontas: prontas.length }) } });

  return {
    cores,
    abrir,
    fechar,
    tocar,
    caixa,
    aberta: () => tampaAlvo === 1,
    medir,
    andar,
    centro: () => modulo(Math.round(pos), n),
    largo: () => largo,
    destruir: () => {
      destruido = true;
      cancelAnimationFrame(quadro);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", aba);
      itens.forEach((it) => {
        it.tex.forEach((t) => t.dispose());
        it.mEncarte.dispose();
        it.mInlay.dispose();
        it.mCd.dispose();
        it.mSombra.dispose();
        it.mArte?.dispose();
      });
      prontas.forEach(([, t]) => t.dispose());
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(pecas).forEach((g) => g.dispose());
      for (const m of [prato, pratoSombra, veu]) m.geometry.dispose();
      for (const m of [mPrato, mPratoSombra, mVeu]) m.dispose();
      Object.values(mat).forEach((m) => m.dispose());
      texGrao.dispose();
      texSombra.dispose();
      cena.environment?.dispose();
      envEstudio.dispose();
      pm.dispose();
      renderer.dispose();
      tela3d.remove();
    },
  };
}
