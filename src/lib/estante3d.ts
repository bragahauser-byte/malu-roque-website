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
 * MOVIMENTO (Music Playground de Victor Belinatti)
 * - fileira: os quinze discos lado a lado, na horizontal, andando devagar da
 *   direita para a esquerda (sem fim); cada caixa abre um pouco para fora;
 *   o CD fica guardado na caixa (só aparece quando ela abre);
 * - passar o mouse: a fileira desacelera até parar e a caixa sobe um pouco;
 * - clicar: a caixa voa até a esquerda, de frente, e as outras descem;
 *   clicar fora: ela volta voando para o seu lugar e as outras sobem;
 * - clicar na caixa em destaque: ela abre como um livro (a tampa gira na
 *   dobradiça, como a caixa do Silent Hill 2 no Playground) e o CD gira na
 *   bandeja enquanto toca; clicar de novo: o disco para e a caixa fecha.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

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
};
export type Estante = {
  cores: () => void;
  abrir: (i: number) => void;
  fechar: () => void;
  tocar: (sim: boolean) => void;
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
const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const curva = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mistura = (a: number, b: number, t: number) => a + (b - a) * t;

// fileira
const ESP = 124; // distância entre as caixas (sem os CDs à mostra, elas ficam mais juntas)
const VEL = 0.11; // caixas por segundo (a deriva lenta da referência: ~1 caixa a cada 9 s)
const ABRE = 38 * graus; // quanto as caixas giram para fora (a lombada de dentro aparece, o CD sai pelo lado de fora)
const RECUA = 16; // mm para trás por casa de distância do centro: as de dentro passam na frente das de fora
// destaque
const T_VOO = 0.95, T_VOLTA = 0.85, T_TAMPA = 0.5, T_FECHA = 0.45; // segundos (a tampa: como a caixa do Silent Hill 2 no Playground)
const GIRO_CD = 0.45 * Math.PI * 2; // rad/s do CD tocando
const TAMPA_ABERTA = 178 * graus; // aberta como um livro, plana
const saida = (x: number) => 1 - Math.pow(1 - x, 3); // abre rápido e assenta devagar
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
  cena.add(chave, preenche, recorte, new THREE.HemisphereLight(0xffffff, 0x8a8576, 0.35));

  const texGrao = grao();
  const texSombra = manchaSombra();
  let opSombra = 0.16;

  function cores() {
    const cs = getComputedStyle(el);
    const fundo = getComputedStyle(document.body).backgroundColor;
    if (fundo && fundo !== "rgba(0, 0, 0, 0)") (cena.background as THREE.Color).set(fundo);
    const s = parseFloat(cs.getPropertyValue("--sombra-estante"));
    if (!Number.isNaN(s)) opSombra = s;
    pedir();
  }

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
  const mat = {
    // acrílico em duas camadas: corpo levíssimo + reflexo somado (só o brilho)
    acrilico: new THREE.MeshPhysicalMaterial({ color: 0xf4f6f4, roughness: 0.2, transparent: true, opacity: 0.07, depthWrite: false }),
    reflexo: new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, specularIntensity: 0.25, envMapIntensity: 1, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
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
    aro: new THREE.MeshPhysicalMaterial({ color: 0xf1efe8, roughness: 0.12, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.3 }),
    degrau: new THREE.MeshPhysicalMaterial({ color: 0xcfd2d0, roughness: 0.2, transparent: true, opacity: 0.6, depthWrite: false }),
  };
  mat.reflexo.envMap = envEstudio;
  mat.dados.envMap = envEstudio;
  mat.policarbonato.envMap = envEstudio;
  mat.borda.envMap = envEstudio;

  type Item = {
    caixa: THREE.Group;
    tampa: THREE.Group;
    cd: THREE.Group;
    sombra: THREE.Mesh;
    mSombra: THREE.MeshBasicMaterial;
    alvos: THREE.Object3D[];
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
    for (let k = 0; k < 11; k++) {
      const c = new THREE.Mesh(geo.canelura, d.bandeja ? mat.bandejaClara : mat.bandejaPreta);
      c.position.set(-INLAY_L / 2 + 2.4 + k * 1.15, 0, Z_BANDEJA + 0.25);
      caixa.add(c);
    }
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
    const zc = (Z_FRENTE - Z_JUNTA) / 2, cx0 = L / 2 - 1.6;
    for (const [g, x, y] of [[geo.aroH, cx0, A / 2 - 0.7], [geo.aroH, cx0, -A / 2 + 0.7], [geo.aroV, cx0 + L / 2 - 0.7, 0], [geo.aroV, cx0 - L / 2 + 0.7, 0]] as const) {
      const m = new THREE.Mesh(g, mat.aro);
      m.position.set(x, y, zc);
      m.renderOrder = 3;
      tampa.add(m);
    }
    const degrau = new THREE.Mesh(geo.degrau, mat.degrau);
    degrau.position.set(cx0 + ENC_X - 61.2, 0, zc - 0.1);
    degrau.renderOrder = 3;
    tampa.add(degrau);
    for (const [x, y] of [[cx0 + ENC_X - 44, A / 2 - 2.6], [cx0 + ENC_X + 44, A / 2 - 2.6], [cx0 + ENC_X - 44, -A / 2 + 2.6], [cx0 + ENC_X + 44, -A / 2 + 2.6]]) {
      const tv = new THREE.Mesh(geo.trava, mat.aro);
      tv.position.set(x, y, Z_FRENTE - Z_JUNTA - 1.6);
      tv.renderOrder = 3;
      tampa.add(tv);
    }
    for (const y of [-A / 2 + 6, A / 2 - 6]) {
      const pino = new THREE.Mesh(geo.pino, mat.pino);
      pino.position.set(0.2, y, -0.1);
      tampa.add(pino);
    }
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

    cena.add(caixa, cd, sombra);
    return { caixa, tampa, cd, sombra, mSombra, alvos: [alvo, alvoTampa, face], mEncarte, mInlay, mCd, mArte, tex: [] };
  });

  // carregamento progressivo: os do centro primeiro; frente, depois CD, verso e bandeja
  const carregador = new THREE.TextureLoader();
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
          const t = await carregador.loadAsync(discos[i][tipo]!);
          if (destruido) return t.dispose();
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = aniso;
          const it = itens[i];
          it.tex.push(t);
          const alvoM = tipo === "frente" ? it.mEncarte : tipo === "verso" ? it.mInlay : tipo === "disco" ? it.mCd : it.mArte!;
          alvoM.map = t;
          alvoM.color.set(0xffffff);
          alvoM.needsUpdate = true;
          pedir();
        } catch {
          /* sem a arte, fica a cor de espera */
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, um));
  })();

  // ── estado ──
  let vel = op.reduzido ? 0 : VEL; // velocidade atual da fileira (caixas/s)
  let tween: { de: number; para: number; ini: number; dur: number } | null = null;
  let focoI = -1; // a caixa em destaque (ou a que está voltando)
  let foco = 0, focoAlvo = 0;
  let tampaV = 0, tampaAlvo = 0;
  let tocando = false;
  let giroCd = 0, velCd = 0;
  let passando: number | null = null;
  const passandoV = new Float32Array(n);
  let largo = true;
  let visivel = true;
  let centroAvisado = -1;

  function enquadrar() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    largo = w >= 1000;
    const t = Math.tan((camera.fov * graus) / 2);
    // quantas caixas cabem na largura: poucas, grandes (as capas legíveis)
    const visiveis = largo ? 4.3 : w >= 640 ? 3.1 : 2.0;
    const d = (visiveis * ESP) / (2 * t * camera.aspect);
    const el4 = 4 * graus;
    camera.position.set(0, d * Math.sin(el4), d * Math.cos(el4));
    camera.lookAt(0, -2, 0);
    camera.updateProjectionMatrix();
    pedir();
  }

  // ── poses ──
  const tmpE = new THREE.Euler(0, 0, 0, "YXZ");
  type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: number; lado: number };
  /** a fileira: s = distância (em caixas) até o centro */
  function poseFila(s: number, i: number, pv: number): Pose {
    // quem cruza o centro passa de frente; dos lados, abrem para fora (o baralho aberto da referência)
    const yaw = Math.sin(limita(s, -1, 1) * Math.PI * 0.5) * ABRE;
    const varia = Math.sin(i * 12.9898 + 4.1) * 0.5;
    tmpE.set(0, yaw + varia * 2 * graus, varia * 0.8 * graus);
    return {
      p: new THREE.Vector3(s * ESP, pv * 7, -Math.abs(s) * RECUA + pv * 10),
      q: new THREE.Quaternion().setFromEuler(tmpE),
      s: 1,
      lado: limita(s / 0.7, -1, 1),
    };
  }

  const qCam = new THREE.Quaternion();
  const vFrente = new THREE.Vector3(), vDir = new THREE.Vector3(), vCima = new THREE.Vector3();
  /** o destaque, no espaço da câmera: à esquerda (largo) ou no centro (estreito); aberto, vira um livro */
  function poseFoco(tv: number): { p: THREE.Vector3; q: THREE.Quaternion; s: number } {
    camera.getWorldQuaternion(qCam);
    vFrente.set(0, 0, -1).applyQuaternion(qCam);
    vDir.set(1, 0, 0).applyQuaternion(qCam);
    vCima.set(0, 1, 0).applyQuaternion(qCam);
    const t = Math.tan((camera.fov * graus) / 2);
    const fx = largo ? 0.2 : 0.5, fy = largo ? 0.36 : 0.5, h = largo ? 0.56 : el.clientWidth < 640 ? 0.62 : 0.66;
    const d = A / (h * 2 * t);
    const Hd = 2 * d * t, Wd = Hd * camera.aspect;
    const cx = (fx - 0.5) * Wd, cy = (0.5 - fy) * Hd;
    // aberta: a caixa vira um livro de 2 × 142 mm; no largo a borda esquerda fica onde estava
    let so: number, ox: number;
    if (largo) {
      const esq = cx - L / 2;
      so = Math.min(0.86, (0.02 * Wd - esq) / (2 * L));
      ox = esq + 1.5 * L * so;
    } else {
      so = Math.min(0.92, (0.9 * Wd) / (2 * L));
      ox = cx + (L * so) / 2;
    }
    const k = tv;
    const s = mistura(1, so, k);
    const x = mistura(cx, ox, k);
    const p = camera.position.clone().addScaledVector(vFrente, d).addScaledVector(vDir, x).addScaledVector(vCima, cy);
    tmpE.set(mistura(-2, -6, k) * graus, mistura(-3, -10, k) * graus, 0);
    const q = qCam.clone().multiply(new THREE.Quaternion().setFromEuler(tmpE));
    return { p, q, s };
  }

  const mCaixa = new THREE.Matrix4(), mLocal = new THREE.Matrix4();
  const pTmp = new THREE.Vector3(), qTmp = new THREE.Quaternion(), sTmp = new THREE.Vector3(1, 1, 1);
  const eixoY = new THREE.Vector3(0, 1, 0), eixoZ = new THREE.Vector3(0, 0, 1);
  const qGiro = new THREE.Quaternion();
  const caiu = new Float32Array(n);

  function aplicar() {
    const fo = curva(foco);
    const abre = tampaAlvo ? saida(tampaV) : curva(tampaV); // a tampa e o deslocamento da caixa andam juntos
    const pf = focoI >= 0 && foco > 0 ? poseFoco(abre) : null;
    const desce = curva(limita(foco * 1.25, 0, 1)); // as outras descem um pouco antes
    const chao = -A / 2 - 16;
    itens.forEach((it, i) => {
      let s = modulo(i - pos, n);
      if (s >= n / 2) s -= n;
      const pose = poseFila(s, i, passandoV[i]);
      const ehFoco = i === focoI && !!pf;
      let p = pose.p, q = pose.q, sc = pose.s;
      if (ehFoco) {
        // o voo: sobe em arco e gira no caminho (a referência mostra a lombada no meio do voo)
        const arco = Math.sin(Math.PI * fo);
        p = pose.p.clone().lerp(pf!.p, fo);
        p.y += arco * 0.3 * A;
        q = pose.q.clone().slerp(pf!.q, fo);
        q.multiply(qGiro.setFromAxisAngle(eixoY, -65 * graus * arco));
        sc = mistura(pose.s, pf!.s, fo);
      } else if (focoI >= 0) {
        // as outras descem e somem de cena (um pouco de atraso para as mais distantes)
        const k = limita(desce * 1.15 - Math.min(Math.abs(s), 4) * 0.04, 0, 1);
        p.y -= 260 * k;
        p.z -= 60 * k;
        caiu[i] = k;
      } else caiu[i] = 0;
      it.caixa.position.copy(p);
      it.caixa.quaternion.copy(q);
      it.caixa.scale.setScalar(sc);
      const longe = Math.abs(s) > (largo ? 3.6 : 2.4) && !ehFoco;
      it.caixa.visible = !longe && caiu[i] < 0.999;
      it.tampa.rotation.y = ehFoco ? -TAMPA_ABERTA * abre : 0;

      // o CD: em pé atrás da caixa, saindo pelo lado de fora; no destaque, guardado na bandeja (gira tocando)
      const base = i * 0.9;
      if (ehFoco && fo > 0.5) {
        pTmp.set(1.5, 0, Z_BANDEJA + 0.75);
        qTmp.setFromAxisAngle(eixoZ, base - giroCd);
      } else {
        const ida = ehFoco ? suave(fo / 0.45) : 0;
        pTmp.set(mistura(pose.lado * 58, 1.5, ida), 0, Z_FUNDO - 2.4);
        qTmp.setFromAxisAngle(eixoZ, base);
      }
      mLocal.compose(pTmp, qTmp, sTmp.set(1, 1, 1));
      mCaixa.compose(it.caixa.position, it.caixa.quaternion, it.caixa.scale);
      mLocal.premultiply(mCaixa).decompose(it.cd.position, it.cd.quaternion, it.cd.scale);
      // na fileira o CD fica guardado (invisível); só aparece com a caixa aberta
      it.cd.visible = ehFoco && fo > 0.5 && tampaV > 0.02;

      // a sombra: uma mancha macia no chão, sob a caixa (e sob o livro aberto)
      const sm = it.sombra;
      sm.visible = it.caixa.visible;
      if (ehFoco) {
        const aberta = abre;
        sm.position.set(p.x - L * sc * 0.5 * aberta, p.y - (A / 2 + 22) * sc, p.z - 10);
        sm.scale.set(L * sc * (1.25 + aberta), 70 * sc, 1);
        sm.rotation.z = 0;
        it.mSombra.opacity = opSombra * 0.9;
      } else {
        sm.position.set(p.x, chao + Math.min(0, p.y), p.z + 4);
        sm.scale.set(L * 1.2, 52, 1);
        sm.rotation.z = 0;
        it.mSombra.opacity = opSombra * (1 - caiu[i]) * (1 - 0.4 * passandoV[i]);
      }
    });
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
    if (!arrasto && !tween) {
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
    if (foco !== focoAlvo) {
      foco = op.reduzido ? focoAlvo : aproximar(foco, focoAlvo, dt / (focoAlvo ? T_VOO : T_VOLTA));
      if (foco === 0 && focoAlvo === 0) focoI = -1;
      continuar = true;
    }
    if (tampaV !== tampaAlvo) {
      tampaV = op.reduzido ? tampaAlvo : aproximar(tampaV, tampaAlvo, dt / (tampaAlvo ? T_TAMPA : T_FECHA));
      continuar = true;
    }
    const alvoCd = tocando && tampaV > 0.85 && !op.reduzido ? GIRO_CD : 0;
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
    aplicar();
    renderer.render(cena, camera);
    if (continuar && visivel) pedir();
    else antes = 0;
  }

  // ── comandos ──
  function abrir(i: number) {
    if (focoI >= 0 && focoI !== i) {
      // trocou de disco direto (lista acessível): o anterior volta sem voo
      foco = 0;
      tampaV = tampaAlvo = 0;
    }
    focoI = i;
    focoAlvo = 1;
    passando = null;
    op.aoPassar?.(null, 0, 0);
    pedir();
  }
  function fechar() {
    focoAlvo = 0;
    tampaAlvo = 0;
    tocando = false;
    pedir();
  }
  function tocar(sim: boolean) {
    if (focoI < 0) return;
    tocando = sim;
    tampaAlvo = sim ? 1 : 0;
    pedir();
  }
  function andar(p: number) {
    if (focoI >= 0) return;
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
    const alvos = itens.filter((it, i) => it.caixa.visible && (focoI < 0 || i === focoI)).flatMap((it) => it.alvos);
    const h = ray.intersectObjects(alvos, false)[0];
    return h ? (h.object.userData.i as number) : null;
  }
  let arrasto: { x: number; ini: number; moveu: boolean; ultimo: number; t: number; v: number; id: number } | null = null;
  const pxPorCaixa = () => {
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
        tela3d.style.cursor = i === null ? "" : "pointer";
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
      tela3d.setPointerCapture(a.id);
      tween = null;
      passando = null;
      op.aoPassar?.(null, 0, 0);
    }
    const t = performance.now();
    a.v = 0.8 * ((ev.clientX - a.ultimo) / Math.max(t - a.t, 1)) + 0.2 * a.v; // px/ms
    a.ultimo = ev.clientX;
    a.t = t;
    pos = a.ini - dx / pxPorCaixa();
    pedir();
  };
  const aoSoltar = (ev: PointerEvent) => {
    const a = arrasto;
    arrasto = null;
    if (!a) return;
    if (a.moveu) {
      // solta com o impulso do dedo, que se dissolve de volta na deriva
      vel = limita((-a.v * 1000) / pxPorCaixa(), -4, 4);
      pedir();
      return;
    }
    const i = acertar(ev);
    if (focoI >= 0 && focoAlvo === 1) {
      if (i === focoI) op.aoCaixa();
      else op.aoFora();
      return;
    }
    if (i !== null && focoI < 0) op.aoAbrir(i);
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
  tela3d.addEventListener("pointercancel", () => (arrasto = null));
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

  return {
    cores,
    abrir,
    fechar,
    tocar,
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
      Object.values(geo).forEach((g) => g.dispose());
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
