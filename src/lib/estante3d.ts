/**
 * ESTANTE 3D (v13, rodada 11) — a coleção de CDs como objetos físicos (Three.js).
 *
 * Módulo sem React: recebe um elemento, os discos e callbacks, cria a cena e
 * devolve comandos. O componente ColecaoCDs cuida da ficha, dos controles e
 * da acessibilidade.
 *
 * Unidade: 1 = 1 mm. A CAIXA é um jewel case de verdade (142 × 125 × 10,4):
 * - tampa de acrílico transparente (transmissão física, não opacidade) com o
 *   encarte da frente (120 × 120) por dentro e os pinos da dobradiça;
 * - base de acrílico com o encarte de trás DOBRADO: o verso no fundo e as duas
 *   lombadas nas laterais (a digitalização de trás tem as lombadas nas pontas);
 * - bandeja preta com o cubo central (ou transparente, mostrando a arte da
 *   bandeja, quando a edição tem essa arte digitalizada);
 * - o CD: face impressa (foto da mídia da edição), face de dados prateada e
 *   iridescente, borda e furo central de 15 mm.
 * A tampa abre na dobradiça (só no disco em destaque).
 *
 * As artes são as digitalizações da MESMA edição em CD (Cover Art Archive /
 * MusicBrainz), listadas em src/content/cds.json. Sem arte inventada.
 *
 * COMPOSIÇÕES
 * - "leque" (desktop/tablet), a linguagem do Music Playground da Belinatti:
 *   dois conjuntos espelhados em camadas, um vão no meio; em cada conjunto as
 *   caixas ficam em pé, giradas para fora, uma atrás da outra como um baralho
 *   aberto, e o CD de cada uma em pé logo atrás, aparecendo pelo lado de fora.
 *   Clicar traz a caixa para a frente (vindo de onde estava), o CD sai ao lado.
 * - "anel" (celular), o vídeo de referência: as caixas em pé sobre a base
 *   redonda, como raios; a da vez sobe; tocar a traz até a câmera.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Modo = "leque" | "anel";
export type DiscoCena = {
  frente: string; // encarte da frente (url)
  verso: string; // encarte de trás com as lombadas (url)
  disco: string; // face impressa do CD (url, recortada no círculo)
  bandeja?: string; // arte sob a bandeja (url), quando existe
  titulo: string;
  artista: string;
  lombada: string; // cor de espera enquanto a arte carrega
};
export type EstadoFoco = { aberto: boolean; virado: boolean; tampa: boolean };
export type Opcoes = {
  modo: Modo;
  ativo: number;
  reduzido: boolean;
  aoEscolher: (i: number) => void;
  aoFoco?: (e: EstadoFoco) => void;
  aoPassar?: (i: number | null, x: number, y: number) => void;
};
export type Estante = {
  cores: () => void;
  ir: (alvo: number) => void;
  andar: (passos: number) => void;
  abrir: () => void;
  fechar: () => void;
  virar: () => void;
  tampa: () => void;
  modo: (m: Modo) => void;
  destruir: () => void;
  posicao: () => number;
};

// medidas (mm)
const L = 142, A = 125, E = 10.4;
const Z_FRENTE = E / 2, Z_JUNTA = 1.4, Z_FUNDO = -E / 2; // tampa: junta→frente; base: fundo→junta
const Z_BANDEJA = 0.8; // topo da bandeja (a base de acrílico fica por baixo dela: a bandeja é a face de cima da base)
const INLAY_L = 137.5, INLAY_A = 117.5, LOMB = 0.042; // fração da digitalização ocupada por cada lombada
const graus = Math.PI / 180;
const modulo = (a: number, n: number) => ((a % n) + n) % n;
const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const curva = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mistura = (a: number, b: number, t: number) => a + (b - a) * t;

// ── Geometrias ────────────────────────────────────────────────
/** o encarte de trás dobrado: lombada | verso | lombada, num só pedaço de papel */
function geometriaInlay() {
  const x = INLAY_L / 2, y = INLAY_A / 2, zb = Z_FUNDO + 0.45, zf = Z_JUNTA - 0.4;
  const s = LOMB;
  // cada quad: 4 vértices (posição, normal, uv) em ordem anti-horária vista de fora
  const quads: [number[][], number[], number[][]][] = [
    // verso (visto de trás: a esquerda de quem olha é +x)
    [[[x, -y, zb], [-x, -y, zb], [-x, y, zb], [x, y, zb]], [0, 0, -1], [[s, 0], [1 - s, 0], [1 - s, 1], [s, 1]]],
    // lombada do lado +x (u de s até 0, do fundo para a frente)
    [[[x, -y, zf], [x, -y, zb], [x, y, zb], [x, y, zf]], [1, 0, 0], [[0, 0], [s, 0], [s, 1], [0, 1]]],
    // lombada do lado −x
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

/** estúdio para os reflexos do acrílico: paredes escuras e duas réguas de luz (softbox) nas laterais,
 *  mais uma luz suave no alto. De frente o acrílico espelha a parede escura (a capa fica legível);
 *  inclinado, pega a régua: o brilho vertical das caixas fotografadas. */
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

// ── Composições ────────────────────────────────────────────────
type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: number; ve: boolean; lado: number };
const tmpE = new THREE.Euler(0, 0, 0, "YXZ");
const passoX = (t: number) => -19 * Math.sin(t) + 46 * Math.cos(t); // um passo no baralho: 17 mm para trás (normal), 40 para fora (face)
const passoZ = (t: number) => -19 * Math.cos(t) - 46 * Math.sin(t);

/** LEQUE: s = distância contínua até a escolhida (que fica logo à direita do vão). */
function poseLeque(s: number, i: number, destaque: number, passando: number): Pose {
  const u = s + 0.5;
  const a = Math.abs(u);
  const lado = u >= 0 ? 1 : -1;
  const varia = Math.sin(i * 12.9898 + 4.1) * 0.5; // −0,5…0,5, fixa por disco
  const t1 = 44 * graus;
  // a primeira de cada lado; quem cruza o vão passa de frente, no centro
  const F = new THREE.Vector3(74, 0, 14);
  let x: number, z: number, yaw: number;
  if (a < 0.5) {
    const k = suave(a / 0.5);
    x = mistura(0, F.x, k);
    z = mistura(70, F.z, k); // à frente das bordas internas dos dois conjuntos (não atravessa as vizinhas)
    yaw = t1 * k;
  } else {
    const k = a - 0.5; // camadas atrás da primeira
    const t = t1 + Math.min(k, 6) * 2.2 * graus; // o baralho abre um pouco mais no fundo
    x = F.x + passoX(t1) * k;
    z = F.z + passoZ(t1) * k;
    yaw = t;
  }
  yaw += varia * 3 * graus;
  const y = Math.abs(varia) * 0 + destaque * 0 + passando * 5;
  tmpE.set(0, lado * yaw, varia * 0.9 * graus * lado);
  return { p: new THREE.Vector3(lado * x, y, z + passando * 8), q: new THREE.Quaternion().setFromEuler(tmpE), s: 1, ve: a < 5.6, lado };
}

const RAIO = 118;
const ESCOLHA = 34;
/** ANEL (vídeo): as caixas são raios do círculo; a da vez sobe e vira para a câmera. */
function poseAnel(s: number, n: number, passando: number): Pose {
  const phi = (ESCOLHA + (s * 360) / n) * graus;
  const k = suave(1 - Math.abs(s));
  const r = RAIO + 40 * k;
  const p = new THREE.Vector3(Math.sin(phi) * r, 92 * k + passando * 6, Math.cos(phi) * r);
  const yaw = (1 - k) * (phi + Math.PI / 2);
  tmpE.set(-0.3 * k, yaw, 0);
  return { p, q: new THREE.Quaternion().setFromEuler(tmpE), s: 1 + 0.22 * k, ve: true, lado: 1 };
}

// ── A estante ──────────────────────────────────────────────────
export function criarEstante(el: HTMLElement, discos: DiscoCena[], op: Opcoes): Estante {
  const n = discos.length;
  let modo: Modo = op.modo;
  const movel = matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = "estante__tela";
  el.appendChild(renderer.domElement);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const cena = new THREE.Scene();
  cena.background = new THREE.Color("#fefaee");
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  cena.environmentIntensity = 0.4;
  const envEstudio = pm.fromScene(estudio(), 0.02).texture;
  const camera = new THREE.PerspectiveCamera(14, 1, 10, 8000);

  // luz de foto de produto: chave suave (com sombra) de cima à esquerda,
  // preenchimento baixo da direita, recorte por trás (acende as bordas do acrílico)
  const chave = new THREE.DirectionalLight(0xffffff, 1.3);
  chave.position.set(-300, 560, 620);
  chave.castShadow = true;
  chave.shadow.mapSize.set(2048, 2048);
  chave.shadow.radius = 5;
  chave.shadow.bias = -0.0003;
  chave.shadow.normalBias = 0.4;
  Object.assign(chave.shadow.camera, { left: -560, right: 560, top: 420, bottom: -420, near: 100, far: 2400 });
  const preenche = new THREE.DirectionalLight(0xfff6ea, 0.3);
  preenche.position.set(500, 120, 400);
  const recorte = new THREE.DirectionalLight(0xffffff, 1.1);
  recorte.position.set(120, 420, -700);
  cena.add(chave, chave.target, preenche, recorte, new THREE.HemisphereLight(0xffffff, 0x8a8576, 0.3));

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2000), new THREE.ShadowMaterial({ opacity: 0.16 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -A / 2 - 0.05;
  chao.receiveShadow = true;
  cena.add(chao);

  // base redonda do anel (celular)
  const base = new THREE.Group();
  const matBase = new THREE.MeshStandardMaterial({ color: "#efe9da", roughness: 0.55 });
  const matMiolo = new THREE.MeshStandardMaterial({ color: "#e4ddcc", roughness: 0.8 });
  const tampo = new THREE.Mesh(new THREE.CylinderGeometry(206, 200, 12, 128), matBase);
  tampo.receiveShadow = true;
  base.add(tampo, new THREE.Mesh(new THREE.CylinderGeometry(56, 56, 12.4, 96), matMiolo));
  base.position.y = -A / 2 - 6;
  cena.add(base);

  function cores() {
    const cs = getComputedStyle(el);
    const fundo = getComputedStyle(document.body).backgroundColor;
    if (fundo && fundo !== "rgba(0, 0, 0, 0)") (cena.background as THREE.Color).set(fundo);
    const b = cs.getPropertyValue("--base-anel").trim();
    if (b) {
      matBase.color.set(b);
      matMiolo.color.set(b).multiplyScalar(0.94);
    }
    const s = parseFloat(cs.getPropertyValue("--sombra-estante"));
    if (!Number.isNaN(s)) (chao.material as THREE.ShadowMaterial).opacity = s;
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
    cdFace: new THREE.RingGeometry(7.5, 60, 128, 1),
    cdBorda: new THREE.CylinderGeometry(60, 60, 1.2, 128, 1, true),
    cdFuro: new THREE.CylinderGeometry(7.5, 7.5, 1.2, 48, 1, true),
    alvo: new THREE.BoxGeometry(L, A, E),
  };
  const mat = {
    // acrílico em duas camadas: um corpo levíssimo (o plástico tem massa) e o reflexo SOMADO por cima
    // (preto + mistura aditiva = só o brilho: Fresnel nas bordas, reflexo do ambiente na face).
    // A arte por dentro continua nítida (a transmissão física borrava o encarte).
    acrilico: new THREE.MeshPhysicalMaterial({ color: 0xf4f6f4, roughness: 0.2, transparent: true, opacity: 0.07, depthWrite: false }),
    reflexo: new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, specularIntensity: 0.25, envMapIntensity: 1, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    bandejaPreta: new THREE.MeshPhysicalMaterial({ color: 0x060706, roughness: 0.3, clearcoat: 0.2, clearcoatRoughness: 0.3, envMapIntensity: 0.22 }),
    bandejaClara: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false }),
    poco: new THREE.MeshStandardMaterial({ color: 0x050605, roughness: 0.75, envMapIntensity: 0.4 }),
    papel: new THREE.MeshStandardMaterial({ color: 0xd8d5cd, roughness: 0.9, envMapIntensity: 0.4 }),
    pino: new THREE.MeshPhysicalMaterial({ color: 0xe9ece9, roughness: 0.15, transparent: true, opacity: 0.5 }),
    dados: new THREE.MeshPhysicalMaterial({ color: 0xd4d6d8, metalness: 1, roughness: 0.14, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 820, side: THREE.FrontSide }),
    borda: new THREE.MeshPhysicalMaterial({ color: 0xdfe2e3, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }),
    alvo: new THREE.MeshBasicMaterial({ visible: false }),
  };
  geo.cdFace.computeVertexNormals();
  mat.reflexo.envMap = envEstudio;
  mat.dados.envMap = envEstudio;

  type Item = {
    caixa: THREE.Group;
    tampa: THREE.Group;
    cd: THREE.Group;
    alvos: THREE.Object3D[];
    mEncarte: THREE.MeshStandardMaterial;
    mInlay: THREE.MeshStandardMaterial;
    mCd: THREE.MeshPhysicalMaterial;
    mArte?: THREE.MeshStandardMaterial;
    tex: THREE.Texture[];
  };
  const itens: Item[] = discos.map((d, i) => {
    const caixa = new THREE.Group();
    // base: acrílico, encarte de trás dobrado, bandeja, cubo
    const baseAcr = new THREE.Mesh(geo.base, mat.acrilico);
    baseAcr.position.z = (Z_BANDEJA - 0.6 + Z_FUNDO) / 2;
    const baseBrilho = new THREE.Mesh(geo.base, mat.reflexo);
    baseBrilho.position.copy(baseAcr.position);
    baseBrilho.renderOrder = 2;
    baseAcr.renderOrder = 1;
    const mInlay = new THREE.MeshStandardMaterial({ color: d.lombada, roughness: 0.66, envMapIntensity: 0.5, side: THREE.DoubleSide });
    const inlay = new THREE.Mesh(geo.inlay, mInlay);
    inlay.castShadow = true;
    const bandeja = new THREE.Mesh(geo.bandeja, d.bandeja ? mat.bandejaClara : mat.bandejaPreta);
    bandeja.position.set(0, 0, (Z_BANDEJA + Z_FUNDO + 0.9) / 2);
    bandeja.castShadow = !d.bandeja;
    const poco = new THREE.Mesh(geo.poco, mat.poco);
    poco.position.set(1.5, 0, Z_BANDEJA + 0.03);
    poco.visible = !d.bandeja;
    const cubo = new THREE.Mesh(geo.cubo, d.bandeja ? mat.bandejaClara : mat.bandejaPreta);
    cubo.rotation.x = Math.PI / 2;
    cubo.position.set(1.5, 0, Z_BANDEJA + 0.6);
    caixa.add(baseAcr, baseBrilho, inlay, bandeja, poco, cubo);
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
    encarte.position.set(L / 2 - 1.6 + 1.8, 0, Z_FRENTE - Z_JUNTA - 1.05);
    encarte.castShadow = true;
    const costas = new THREE.Mesh(geo.encarte, mat.papel); // o verso do livreto (sem impressão inventada)
    costas.rotation.y = Math.PI;
    costas.position.copy(encarte.position).setZ(encarte.position.z - 0.3);
    tampa.add(tampaAcr, tampaBrilho, encarte, costas);
    for (const y of [-A / 2 + 6, A / 2 - 6]) {
      const pino = new THREE.Mesh(geo.pino, mat.pino);
      pino.position.set(0.2, y, -0.1);
      tampa.add(pino);
    }
    caixa.add(tampa);
    const alvo = new THREE.Mesh(geo.alvo, mat.alvo);
    alvo.userData.i = i;
    caixa.add(alvo);
    // o CD
    const cd = new THREE.Group();
    const mCd = new THREE.MeshPhysicalMaterial({ color: 0xc9cccd, roughness: 0.5, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.3, envMapIntensity: 0.4, alphaTest: 0.5 });
    const face = new THREE.Mesh(geo.cdFace, mCd);
    face.position.z = 0.6;
    face.castShadow = true;
    face.userData.i = i;
    const dados = new THREE.Mesh(geo.cdFace, mat.dados);
    dados.rotation.y = Math.PI;
    dados.position.z = -0.6;
    const borda = new THREE.Mesh(geo.cdBorda, mat.borda);
    borda.rotation.x = Math.PI / 2;
    const furo = new THREE.Mesh(geo.cdFuro, mat.borda);
    furo.rotation.x = Math.PI / 2;
    cd.add(face, dados, borda, furo);
    cena.add(caixa, cd);
    return { caixa, tampa, cd, alvos: [alvo, face], mEncarte, mInlay, mCd, mArte, tex: [] };
  });

  // carregamento progressivo: a escolhida e as vizinhas primeiro; frente, depois CD, verso e bandeja
  const carregador = new THREE.TextureLoader();
  let destruido = false;
  const perto = [...itens.keys()].sort((a, b) => Math.min(modulo(a - op.ativo, n), modulo(op.ativo - a, n)) - Math.min(modulo(b - op.ativo, n), modulo(op.ativo - b, n)));
  const fila: [number, "frente" | "disco" | "verso" | "bandeja"][] = [];
  for (const tipo of ["frente", "disco", "verso", "bandeja"] as const) for (const i of perto) if (discos[i][tipo]) fila.push([i, tipo]);
  (async () => {
    const paralelo = 4;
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
    await Promise.all(Array.from({ length: paralelo }, um));
  })();

  // ── estado ──
  let pos = op.ativo;
  let animIni = 0, animDe = 0, animPara = 0, animDur = 0, animando = false;
  let foco = 0, focoAlvo = 0; // a caixa em destaque diante da câmera
  let virado = 0, viradoAlvo = 0; // mostra o verso
  let tampaV = 0, tampaAlvo = 0; // tampa aberta
  let giro = 0; // giro livre da caixa em destaque (arrastar)
  let passando: number | null = null;
  const passandoV = new Float32Array(n);
  let fotoDist = 1000;

  function enquadrar() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (modo === "leque") {
      // lente mais aberta (a perspectiva da referência: as camadas de trás diminuem)
      camera.fov = 17;
      const t = Math.tan((camera.fov * graus) / 2);
      // cinco caixas de cada lado ocupam ~90% da largura; a da frente ~ 2/3 da altura
      fotoDist = Math.max(A / (2 * t * 0.64), 400 / (2 * t * camera.aspect));
      camera.position.set(0, fotoDist * 0.085, fotoDist + 24);
      camera.lookAt(0, -5, -36);
      chave.position.set(-300, 560, 620);
      chao.visible = true;
      base.visible = false;
    } else {
      camera.fov = 30;
      const t = Math.tan((camera.fov * graus) / 2);
      fotoDist = Math.max(230 / t, 470 / 2 / (t * camera.aspect));
      camera.position.set(0, fotoDist * Math.sin(28 * graus), fotoDist * Math.cos(28 * graus));
      camera.lookAt(0, 44, 0);
      // câmera alta: a chave vem do lado e um pouco de trás, senão a face voltada para a câmera espelha a luz
      chave.position.set(-620, 380, -60);
      chao.visible = false;
      base.visible = true;
    }
    camera.updateProjectionMatrix();
    pedir();
  }

  // ── posicionar ──
  const qCam = new THREE.Quaternion();
  const vDir = new THREE.Vector3(), vDir2 = new THREE.Vector3(), vCima = new THREE.Vector3();
  const mCaixa = new THREE.Matrix4(), mLocal = new THREE.Matrix4();
  const pTmp = new THREE.Vector3(), qTmp = new THREE.Quaternion(), sTmp = new THREE.Vector3();
  const qY = new THREE.Quaternion();
  const eixoY = new THREE.Vector3(0, 1, 0), eixoZ = new THREE.Vector3(0, 0, 1);

  /** pose diante da câmera, no espaço da câmera (a mesma ideia nos dois modos) */
  function poseFoco(): { p: THREE.Vector3; q: THREE.Quaternion; cdP: THREE.Vector3 } {
    camera.getWorldQuaternion(qCam);
    vDir.set(0, 0, -1).applyQuaternion(qCam);
    vDir2.set(1, 0, 0).applyQuaternion(qCam);
    vCima.set(0, 1, 0).applyQuaternion(qCam);
    const t = Math.tan((camera.fov * graus) / 2);
    let d: number, dx: number, dy: number, cdX: number, cdY: number;
    if (modo === "leque") {
      // a caixa ocupa ~68% da altura; desloca à esquerda para o CD sair à direita
      d = A / 0.68 / (2 * t);
      dx = -36;
      dy = 2;
      cdX = 80;
      cdY = 0;
    } else {
      // celular: a caixa ocupa ~76% da largura; o CD sai por cima
      d = L / 0.66 / (2 * t * camera.aspect);
      dx = 0;
      dy = -30;
      cdX = 0;
      cdY = 62;
    }
    const p = camera.position.clone().addScaledVector(vDir, d).addScaledVector(vDir2, dx).addScaledVector(vCima, dy);
    qY.setFromAxisAngle(eixoY, giro + Math.PI * curva(virado));
    const q = qCam.clone().multiply(qY);
    // o CD fica no espaço da câmera, atrás da caixa (não gira junto)
    const cdP = p.clone().addScaledVector(vDir2, cdX).addScaledVector(vCima, cdY).addScaledVector(vDir, 12);
    return { p, q, cdP };
  }

  function aplicar() {
    const ativoI = modulo(Math.round(pos), n);
    const fo = curva(foco);
    const pf = fo > 0 ? poseFoco() : null;
    itens.forEach((it, i) => {
      let s = modulo(i - pos, n);
      if (s >= n / 2) s -= n;
      const pv = passandoV[i];
      const pose = modo === "leque" ? poseLeque(s, i, 1 - Math.min(Math.abs(s), 1), pv) : poseAnel(s, n, pv);
      const ehFoco = i === ativoI && pf;
      // as outras recuam um pouco enquanto uma está em destaque
      if (fo > 0 && !ehFoco) {
        if (modo === "leque") {
          pose.p.x *= 1 + 0.22 * fo;
          pose.p.z -= 90 * fo;
        } else pose.p.y -= 6 * fo;
      }
      let p = pose.p, q = pose.q, sc = pose.s;
      if (ehFoco) {
        p = pose.p.clone().lerp(pf!.p, fo);
        q = pose.q.clone().slerp(pf!.q, fo);
        sc = mistura(pose.s, 1, fo);
      }
      it.caixa.position.copy(p);
      it.caixa.quaternion.copy(q);
      it.caixa.scale.setScalar(sc);
      it.caixa.visible = pose.ve || !!ehFoco;
      it.tampa.rotation.y = ehFoco ? -100 * graus * curva(tampaV) : 0;

      // o CD: guardado na bandeja (anel), em pé atrás da caixa saindo pelo lado de fora (leque), ou ao lado (destaque)
      let localP: THREE.Vector3, localQ: THREE.Quaternion;
      if (modo === "leque") {
        const sai = 50 + 5 * Math.sin(i * 3.3);
        localP = new THREE.Vector3(sai, -A / 2 + 60 + 0.4, Z_FUNDO - 2.4);
        localQ = new THREE.Quaternion().setFromAxisAngle(eixoZ, i * 0.9);
      } else {
        const k = i === ativoI ? suave(1 - Math.abs(s)) : 0;
        localP = new THREE.Vector3(1.5, 46 * k, mistura(Z_BANDEJA + 0.75, Z_FUNDO - 2.4, Math.min(1, k * 3)));
        localQ = new THREE.Quaternion().setFromAxisAngle(eixoZ, i * 0.9);
      }
      mCaixa.compose(it.caixa.position, it.caixa.quaternion, it.caixa.scale);
      mLocal.compose(localP, localQ, sTmp.set(1, 1, 1));
      mLocal.premultiply(mCaixa).decompose(pTmp, qTmp, sTmp);
      if (ehFoco) {
        const qF = qCam.clone().multiply(new THREE.Quaternion().setFromAxisAngle(eixoZ, i * 0.9 + fo * 0.6));
        pTmp.lerp(pf!.cdP, fo);
        qTmp.slerp(qF, fo);
        sTmp.setScalar(1);
      }
      it.cd.position.copy(pTmp);
      it.cd.quaternion.copy(qTmp);
      it.cd.scale.copy(sTmp);
      it.cd.visible = it.caixa.visible;
      // em modo leque, o lado de fora do conjunto da esquerda é −x
      if (modo === "leque" && !ehFoco && pose.lado < 0) {
        mLocal.compose(localP.setX(-localP.x), localQ, sTmp.set(1, 1, 1)).premultiply(mCaixa).decompose(pTmp, qTmp, sTmp);
        if (fo > 0 && i === ativoI) pTmp.lerp(pf!.cdP, fo);
        it.cd.position.copy(pTmp);
        it.cd.quaternion.copy(qTmp);
      }
    });
  }

  // ── laço sob demanda ──
  let quadro = 0;
  function pedir() {
    if (!quadro && !destruido) quadro = requestAnimationFrame(passo);
  }
  const aproximar = (v: number, alvo: number, passo: number) => (Math.abs(alvo - v) <= passo ? alvo : v + passo * Math.sign(alvo - v));
  function passo(agora: number) {
    quadro = 0;
    let continuar = false;
    if (animando) {
      const k = Math.min((agora - animIni) / animDur, 1);
      pos = animDe + (animPara - animDe) * curva(k);
      if (k < 1) continuar = true;
      else animando = false;
    }
    for (const [v, alvo, vel, set] of [
      [foco, focoAlvo, 0.045, (x: number) => (foco = x)],
      [virado, viradoAlvo, 0.04, (x: number) => (virado = x)],
      [tampaV, tampaAlvo, 0.035, (x: number) => (tampaV = x)],
    ] as const) {
      if (v !== alvo) {
        set(op.reduzido ? alvo : aproximar(v, alvo, vel));
        continuar = true;
      }
    }
    for (let i = 0; i < n; i++) {
      const alvo = passando === i ? 1 : 0;
      if (Math.abs(passandoV[i] - alvo) > 0.002) {
        passandoV[i] += (alvo - passandoV[i]) * (op.reduzido ? 1 : 0.2);
        continuar = true;
      } else passandoV[i] = alvo;
    }
    aplicar();
    renderer.render(cena, camera);
    if (continuar) pedir();
  }

  function ir(alvo: number) {
    if (op.reduzido) {
      pos = alvo;
      animando = false;
    } else {
      animDe = pos;
      animPara = alvo;
      animIni = performance.now();
      animDur = Math.min(700 + Math.abs(alvo - pos) * 110, 1500);
      animando = true;
    }
    pedir();
  }
  const avisar = () => op.aoFoco?.({ aberto: focoAlvo === 1, virado: viradoAlvo === 1, tampa: tampaAlvo === 1 });
  function abrir() {
    focoAlvo = 1;
    avisar();
    pedir();
  }
  function fechar() {
    focoAlvo = 0;
    viradoAlvo = 0;
    tampaAlvo = 0;
    giro = 0;
    avisar();
    pedir();
  }
  function virar() {
    if (!focoAlvo) return;
    viradoAlvo = viradoAlvo ? 0 : 1;
    if (viradoAlvo) tampaAlvo = 0;
    giro = 0;
    avisar();
    pedir();
  }
  function alternarTampa() {
    if (!focoAlvo) return;
    tampaAlvo = tampaAlvo ? 0 : 1;
    if (tampaAlvo) viradoAlvo = 0;
    giro = 0;
    avisar();
    pedir();
  }
  /** vai até o disco i pelo caminho mais curto */
  function irPara(i: number) {
    let delta = modulo(i - pos, n);
    if (delta > n / 2) delta -= n;
    const alvo = Math.round(pos + delta);
    op.aoEscolher(i);
    ir(alvo);
  }

  // ── ponteiro ──
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function acertar(ev: PointerEvent): number | null {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const alvos = itens.filter((it) => it.caixa.visible).flatMap((it) => it.alvos);
    const h = ray.intersectObjects(alvos, false)[0];
    return h ? (h.object.userData.i as number) : null;
  }
  let arrasto: { x: number; ini: number; giroIni: number; moveu: boolean; ultimo: number; t: number; vel: number; id: number } | null = null;
  const pxPorCaixa = () => (modo === "anel" ? el.clientWidth / 7 : el.clientWidth / 12);
  const aoDescer = (ev: PointerEvent) => {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    arrasto = { x: ev.clientX, ini: pos, giroIni: giro, moveu: false, ultimo: ev.clientX, t: performance.now(), vel: 0, id: ev.pointerId };
  };
  const aoMover = (ev: PointerEvent) => {
    const a = arrasto;
    if (!a) {
      if (ev.pointerType === "mouse") {
        const i = focoAlvo ? null : acertar(ev);
        if (i !== passando) {
          passando = i;
          renderer.domElement.style.cursor = i === null ? (focoAlvo ? "grab" : "") : "pointer";
          pedir();
        }
        const r = el.getBoundingClientRect();
        op.aoPassar?.(i, ev.clientX - r.left, ev.clientY - r.top);
      }
      return;
    }
    const dx = ev.clientX - a.x;
    if (!a.moveu && Math.abs(dx) < 6) return;
    if (!a.moveu) {
      a.moveu = true;
      renderer.domElement.setPointerCapture(a.id);
      animando = false;
      op.aoPassar?.(null, 0, 0);
    }
    if (focoAlvo) {
      // em destaque, arrastar gira a caixa (ver lombada e verso)
      giro = a.giroIni + (dx / el.clientWidth) * Math.PI * 2;
      pedir();
      return;
    }
    const t = performance.now();
    a.vel = 0.8 * ((ev.clientX - a.ultimo) / Math.max(t - a.t, 1)) + 0.2 * a.vel;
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
      if (focoAlvo) return;
      const impulso = Math.max(-2, Math.min(2, (-a.vel * 160) / pxPorCaixa()));
      const alvo = Math.round(pos + impulso);
      op.aoEscolher(modulo(alvo, n));
      ir(alvo);
      return;
    }
    const i = acertar(ev);
    if (focoAlvo) {
      // em destaque: tocar na caixa vira; tocar fora devolve à coleção
      if (i === modulo(Math.round(pos), n)) virar();
      else fechar();
      return;
    }
    if (i === null) return;
    const atual = modulo(Math.round(pos), n);
    if (modo === "anel" && i !== atual) {
      irPara(i);
      return;
    }
    // desktop: clicar numa caixa a traz para a frente (vindo de onde está)
    if (i !== atual) irPara(i);
    abrir();
  };
  const aoSair = () => {
    if (passando !== null) {
      passando = null;
      pedir();
    }
    renderer.domElement.style.cursor = "";
    op.aoPassar?.(null, 0, 0);
  };
  const tela3d = renderer.domElement;
  tela3d.addEventListener("pointerdown", aoDescer);
  tela3d.addEventListener("pointermove", aoMover);
  tela3d.addEventListener("pointerup", aoSoltar);
  tela3d.addEventListener("pointercancel", () => (arrasto = null));
  tela3d.addEventListener("pointerleave", aoSair);

  const ro = new ResizeObserver(enquadrar);
  ro.observe(el);
  cores();
  enquadrar();

  return {
    cores,
    ir,
    andar: (p) => {
      const alvo = Math.round(animando ? animPara : pos) + p;
      op.aoEscolher(modulo(alvo, n));
      if (focoAlvo) {
        // em destaque, troca de disco sem sair do destaque
        viradoAlvo = tampaAlvo = 0;
        virado = tampaV = 0;
        giro = 0;
        foco = 0;
        avisar();
      }
      ir(alvo);
    },
    abrir,
    fechar,
    virar,
    tampa: alternarTampa,
    modo: (m) => {
      if (m === modo) return;
      modo = m;
      foco = focoAlvo = virado = viradoAlvo = tampaV = tampaAlvo = 0;
      giro = 0;
      avisar();
      enquadrar();
    },
    posicao: () => pos,
    destruir: () => {
      destruido = true;
      cancelAnimationFrame(quadro);
      ro.disconnect();
      itens.forEach((it) => {
        it.tex.forEach((t) => t.dispose());
        it.mEncarte.dispose();
        it.mInlay.dispose();
        it.mCd.dispose();
        it.mArte?.dispose();
      });
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
      matBase.dispose();
      matMiolo.dispose();
      cena.environment?.dispose();
      envEstudio.dispose();
      pm.dispose();
      renderer.dispose();
      tela3d.remove();
    },
  };
}
