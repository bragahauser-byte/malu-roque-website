/**
 * ESTANTE 3D (v12, rodada 10) — a coleção de CDs em WebGL (Three.js).
 *
 * Módulo sem React: recebe um elemento, os discos e callbacks, cria a cena e
 * devolve comandos (ir, abrir, fechar, destruir). O componente ColecaoCDs
 * cuida do resto (ficha, controles, acessibilidade).
 *
 * Unidade: 1 = 1 mm da caixa real (jewel case 142 × 125 × 10; encarte 120;
 * CD 120 mm com furo de 15 mm e 1,2 mm de espessura).
 *
 * DUAS COMPOSIÇÕES (ver DIRECAO-DE-ARTE.md, rodada 10):
 * - "leque" (desktop e tablet) — Belinatti, Music Playground: dois grupos de
 *   capas em pé, abertos como um livro; à direita a frente, à esquerda o verso,
 *   o vão no meio, as de trás recuando em camadas, câmera um pouco acima.
 * - "anel" (celular) — vídeo de referência: as caixas em pé sobre uma base
 *   redonda, cada uma como um raio do círculo; a da vez sobe do anel; tocar
 *   nela a traz até a frente da câmera, grande; fechar a devolve ao anel.
 *
 * O DISCO: geometria real (anel extrudado, furo central, borda), mas só
 * aparece quando o disco tem foto verdadeira (campo `disco`). Sem foto, nada
 * de disco genérico: a caixa aparece sozinha.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Modo = "leque" | "anel";
export type DiscoCena = {
  capa: string; // url da capa
  disco?: string; // url da foto do CD (só se for verdadeira)
  titulo: string;
  artista: string;
  ano: string;
  faixas: string[];
  lombada: string;
  tinta: "claro" | "escuro";
};
export type Opcoes = {
  modo: Modo;
  ativo: number;
  reduzido: boolean;
  fonte: string; // família da Gotham (var --gotham)
  aoEscolher: (i: number) => void;
  aoAbrir?: (aberto: boolean) => void;
  aoPassar?: (i: number | null, x: number, y: number) => void;
};
export type Estante = {
  cores: () => void;
  ir: (alvo: number) => void; // alvo contínuo (pode passar de n: a coleção é circular)
  andar: (passos: number) => void;
  abrir: () => void;
  fechar: () => void;
  modo: (m: Modo) => void;
  destruir: () => void;
  posicao: () => number;
};

const L = 142, A = 125, E = 10; // caixa
const graus = Math.PI / 180;
const modulo = (a: number, n: number) => ((a % n) + n) % n;
const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const curva = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ── Texturas (canvas) ──────────────────────────────────────────
type Txt = { frente: THREE.CanvasTexture; verso: THREE.CanvasTexture; lombada: THREE.CanvasTexture; topo: THREE.CanvasTexture };

function tela(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}
function textura(c: HTMLCanvasElement, aniso: number) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
/** a frente: bandeja preta, dobradiça com frisos à esquerda e o encarte quadrado */
function pintarFrente(c: HTMLCanvasElement, capa: HTMLImageElement | null, cor: string) {
  const g = c.getContext("2d")!;
  const k = c.width / L;
  g.fillStyle = "#0e0f0d";
  g.fillRect(0, 0, c.width, c.height);
  // dobradiça
  g.fillStyle = "#1b1c1a";
  g.fillRect(0, 0, 13 * k, c.height);
  g.fillStyle = "rgba(255,255,255,0.10)";
  for (let x = 0.6; x < 12.5; x += 1.8) g.fillRect(x * k, 0, 0.6 * k, c.height);
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.fillRect(12.4 * k, 0, 0.6 * k, c.height);
  // encarte
  const x0 = 15.5 * k, y0 = 2.5 * k, lado = 120 * k;
  if (capa) {
    const s = Math.min(capa.naturalWidth, capa.naturalHeight);
    g.drawImage(capa, (capa.naturalWidth - s) / 2, (capa.naturalHeight - s) / 2, s, s, x0, y0, lado, lado);
  } else {
    g.fillStyle = cor;
    g.fillRect(x0, y0, lado, lado);
  }
  // abas da tampa que seguram o encarte
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.fillRect(c.width - 5.6 * k, 7 * k, 3 * k, 8 * k);
  g.fillRect(c.width - 5.6 * k, c.height - 15 * k, 3 * k, 8 * k);
}
/** o verso: encarte de trás na cor da capa, com as duas lombadas e a ficha (tipografia do site, não o original) */
function pintarVerso(c: HTMLCanvasElement, d: DiscoCena, fonte: string) {
  const g = c.getContext("2d")!;
  const k = c.width / L;
  const tinta = d.tinta === "claro" ? "#f6f1e2" : "#141510";
  g.fillStyle = "#0e0f0d";
  g.fillRect(0, 0, c.width, c.height);
  const x0 = 3 * k, y0 = 2.5 * k, w = c.width - 6 * k, h = c.height - 5 * k;
  g.fillStyle = d.lombada;
  g.fillRect(x0, y0, w, h);
  g.fillStyle = "rgba(0,0,0,0.22)";
  g.fillRect(x0 + 6.5 * k, y0, 0.4 * k, h);
  g.fillRect(x0 + w - 6.9 * k, y0, 0.4 * k, h);
  const lomb = `${d.artista} · ${d.titulo}`.toUpperCase();
  g.fillStyle = tinta;
  g.font = `700 ${3.4 * k}px ${fonte}`;
  g.textBaseline = "middle";
  for (const [x, rot] of [[x0 + 3.25 * k, -Math.PI / 2], [x0 + w - 3.25 * k, Math.PI / 2]] as const) {
    g.save();
    g.translate(x, c.height / 2);
    g.rotate(rot);
    g.textAlign = "center";
    g.fillText(lomb, 0, 0, h - 8 * k);
    g.restore();
  }
  const m = x0 + 14 * k;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.font = `700 ${8 * k}px ${fonte}`;
  g.fillText(d.titulo.toUpperCase(), m, y0 + 18 * k, w - 28 * k);
  g.globalAlpha = 0.8;
  g.font = `500 ${4.4 * k}px ${fonte}`;
  g.fillText(d.artista.toUpperCase(), m, y0 + 26 * k, w - 28 * k);
  g.globalAlpha = 1;
  let y = y0 + h - 12 * k - d.faixas.length * 7.5 * k;
  g.font = `400 ${4.4 * k}px ${fonte}`;
  d.faixas.forEach((f, i) => {
    g.globalAlpha = 0.5;
    g.fillRect(m, y, w - 28 * k, 0.3 * k);
    g.fillText(String(i + 1).padStart(2, "0"), m, y + 5.2 * k);
    g.globalAlpha = 1;
    g.fillText(f, m + 9 * k, y + 5.2 * k, w - 38 * k);
    y += 7.5 * k;
  });
  g.globalAlpha = 0.6;
  g.fillText(d.ano, m, y0 + h - 5 * k);
  g.globalAlpha = 1;
}
/** a lombada (as duas bordas): cor da capa, nome, pontas pretas da bandeja */
function pintarLombada(c: HTMLCanvasElement, d: DiscoCena, fonte: string) {
  const g = c.getContext("2d")!;
  const k = c.width / E;
  g.fillStyle = d.lombada;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "rgba(0,0,0,0.16)";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#0d0e0c";
  g.fillRect(0, 0, c.width, 3.2 * k);
  g.fillRect(0, c.height - 3.2 * k, c.width, 3.2 * k);
  g.fillStyle = "rgba(255,255,255,0.3)";
  g.fillRect(0, 0, 0.5 * k, c.height);
  g.fillStyle = d.tinta === "claro" ? "#f6f1e2" : "#141510";
  g.font = `700 ${4.4 * k}px ${fonte}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.rotate(Math.PI / 2);
  g.fillText(`${d.artista}  ·  ${d.titulo}`.toUpperCase(), 0, 0, c.height - 12 * k);
  g.restore();
}
/** topo e base: acrílico com a linha escura da bandeja por dentro */
function pintarTopo(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const k = c.height / E;
  g.fillStyle = "#dfe1db";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#1a1b19";
  g.fillRect(0, 4.6 * k, c.width, 4.8 * k);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.fillRect(0, 0, c.width, 0.5 * k);
}

/** CD: anel extrudado (furo de 15 mm), UV das tampas mapeado para a foto */
function geometriaDisco() {
  const forma = new THREE.Shape();
  forma.absarc(0, 0, 60, 0, Math.PI * 2, false);
  const furo = new THREE.Path();
  furo.absarc(0, 0, 7.5, 0, Math.PI * 2, true);
  forma.holes.push(furo);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 1.2, bevelEnabled: false, curveSegments: 72 });
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 120 + 0.5, pos.getY(i) / 120 + 0.5);
  geo.translate(0, 0, -0.6);
  return geo;
}

// ── Composições ────────────────────────────────────────────────
type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: number; ve: number };
const eixoY = new THREE.Vector3(0, 1, 0);
const tmpE = new THREE.Euler(0, 0, 0, "YXZ");

/** LEQUE (Belinatti). s = distância contínua até a escolhida; a escolhida fica logo à direita do vão. */
function poseLeque(s: number, i: number, destaque: number, passando: number): Pose {
  const u = s + 0.5;
  const a = Math.abs(u);
  const lado = u >= 0 ? 1 : -1;
  // giro contínuo: 90° no vão (de perfil), ~45° na primeira, ~35° nas pontas; à esquerda passa de 90° (verso)
  const abre = 40 * Math.tanh(2.4 * a) + (5 * Math.min(a, 4)) / 4;
  const yaw = (u >= 0 ? 90 - abre : 90 + abre) * graus;
  // pequenas variações individuais (as capas da referência não são uma fila perfeita)
  const varia = Math.sin(i * 12.9898) * 0.5;
  // cada capa fica ATRÁS da anterior (no sentido da espessura), não só ao lado: as camadas não se cruzam
  const x = lado * (50 * Math.tanh(2.4 * a) + 40 * a);
  const z = 50 - 100 * a + varia * 4 + destaque * 14;
  const y = varia * 2 + destaque * 4 + passando * 5;
  tmpE.set(varia * 1.6 * graus, yaw + varia * 2.2 * graus, varia * 0.8 * graus);
  const ve = 1 - suave((a - 3.9) / 0.9);
  return { p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(tmpE), s: 1, ve };
}

const RAIO = 120;
const ESCOLHA = 34; // graus a partir da frente: o lugar da vez (à frente e à direita, como no vídeo)
/** ANEL (vídeo). As caixas são raios do círculo; a da vez sobe e vira para a câmera. */
function poseAnel(s: number, n: number, passando: number): Pose {
  const phi = (ESCOLHA + (s * 360) / n) * graus;
  const k = suave(1 - Math.abs(s));
  const r = RAIO + 44 * k;
  const p = new THREE.Vector3(Math.sin(phi) * r, 0.5 + 96 * k + passando * 6, Math.cos(phi) * r);
  const yaw = (1 - k) * (phi + Math.PI / 2);
  tmpE.set(-0.36 * k, yaw, 0);
  return { p, q: new THREE.Quaternion().setFromEuler(tmpE), s: 1 + 0.28 * k, ve: 1 };
}

// ── A estante ──────────────────────────────────────────────────
export function criarEstante(el: HTMLElement, discos: DiscoCena[], op: Opcoes): Estante {
  const n = discos.length;
  let modo: Modo = op.modo;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const movel = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, movel ? 2 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = "estante__tela";
  el.appendChild(renderer.domElement);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(26, 1, 10, 6000);

  // luz: chave vinda da frente, da esquerda e de cima (como nas duas referências), com sombra suave
  const chave = new THREE.DirectionalLight(0xffffff, 1.9);
  chave.position.set(-260, 520, 640);
  chave.castShadow = true;
  chave.shadow.mapSize.set(2048, 2048);
  chave.shadow.radius = 6;
  chave.shadow.bias = -0.0004;
  Object.assign(chave.shadow.camera, { left: -520, right: 520, top: 360, bottom: -360, near: 100, far: 2000 });
  cena.add(chave, chave.target);
  cena.add(new THREE.HemisphereLight(0xffffff, 0x8a8576, 0.55));

  // chão que só recebe sombra (o fundo é o da página)
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1600), new THREE.ShadowMaterial({ opacity: 0.16 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -A / 2 - 0.5;
  chao.receiveShadow = true;
  cena.add(chao);

  // base redonda do anel (celular)
  const base = new THREE.Group();
  const matBase = new THREE.MeshStandardMaterial({ color: "#efe9da", roughness: 0.55, metalness: 0 });
  const tampo = new THREE.Mesh(new THREE.CylinderGeometry(212, 206, 12, 128), matBase);
  tampo.receiveShadow = true;
  const matMiolo = new THREE.MeshStandardMaterial({ color: "#e4ddcc", roughness: 0.8 });
  const miolo = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 12.4, 96), matMiolo);
  base.add(tampo, miolo);
  base.position.y = -A / 2 - 6;
  cena.add(base);
  /** a base e a sombra acompanham o lado do site (lidas do CSS: --base-anel, --sombra-estante) */
  function cores() {
    const cs = getComputedStyle(el);
    const b = cs.getPropertyValue("--base-anel").trim();
    if (b) {
      matBase.color.set(b);
      matMiolo.color.set(b).multiplyScalar(0.94);
    }
    const s = parseFloat(cs.getPropertyValue("--sombra-estante"));
    if (!Number.isNaN(s)) (chao.material as THREE.ShadowMaterial).opacity = s;
    pedir();
  }

  // geometrias e materiais compartilhados
  const geoCaixa = new RoundedBoxGeometry(L, A, E, 2, 0.9);
  const geoDisco = geometriaDisco();
  const matBorda = new THREE.MeshPhysicalMaterial({ color: 0xd9dcd6, metalness: 0.9, roughness: 0.22 });
  const cTopo = tela(L * 4, E * 4);
  pintarTopo(cTopo);
  const matTopo = new THREE.MeshPhysicalMaterial({ map: textura(cTopo, aniso), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });

  type Item = { g: THREE.Group; caixa: THREE.Mesh; disco: THREE.Mesh | null; txt: Txt; mats: THREE.MeshPhysicalMaterial[]; carregado: boolean };
  const itens: Item[] = discos.map((d, i) => {
    const kF = 4.5, kV = 3, kL = 8;
    const cF = tela(L * kF, A * kF), cV = tela(L * kV, A * kV), cL = tela(E * kL, A * kL);
    pintarFrente(cF, null, d.lombada);
    pintarVerso(cV, d, op.fonte);
    pintarLombada(cL, d, op.fonte);
    const txt: Txt = { frente: textura(cF, aniso), verso: textura(cV, aniso), lombada: textura(cL, aniso), topo: matTopo.map as THREE.CanvasTexture };
    // acrílico: brilho estreito por cima (clearcoat), base fosca para a capa não lavar de frente
    const acrilico = { roughness: 0.7, clearcoat: 0.7, clearcoatRoughness: 0.12, metalness: 0 };
    const mFrente = new THREE.MeshPhysicalMaterial({ map: txt.frente, ...acrilico });
    const mVerso = new THREE.MeshPhysicalMaterial({ map: txt.verso, ...acrilico });
    const mLomb = new THREE.MeshPhysicalMaterial({ map: txt.lombada, ...acrilico });
    // ordem das faces da BoxGeometry: +x, −x, +y, −y, +z (frente), −z (verso)
    const caixa = new THREE.Mesh(geoCaixa, [mLomb, mLomb, matTopo, matTopo, mFrente, mVerso]);
    caixa.castShadow = true;
    caixa.userData.i = i;
    const g = new THREE.Group();
    g.add(caixa);
    let disco: THREE.Mesh | null = null;
    if (d.disco) {
      const tex = new THREE.TextureLoader().load(d.disco, () => pedir());
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = aniso;
      disco = new THREE.Mesh(geoDisco, [new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.3, metalness: 0.1, clearcoat: 0.6 }), matBorda]);
      disco.castShadow = true;
      disco.position.set(0, 0, -1.5);
      disco.userData.i = i;
      g.add(disco);
    }
    cena.add(g);
    return { g, caixa, disco, txt, mats: [mFrente, mVerso, mLomb], carregado: false };
  });

  // carregamento progressivo das capas: as mais próximas da escolhida primeiro
  const ordem = [...itens.keys()].sort((a, b) => {
    const da = Math.min(modulo(a - op.ativo, n), modulo(op.ativo - a, n));
    const db = Math.min(modulo(b - op.ativo, n), modulo(op.ativo - b, n));
    return da - db;
  });
  let destruido = false;
  (async () => {
    for (const i of ordem) {
      if (destruido) return;
      const img = new Image();
      img.decoding = "async";
      img.src = discos[i].capa;
      try {
        await img.decode();
      } catch {
        continue;
      }
      if (destruido) return;
      pintarFrente(itens[i].txt.frente.image as HTMLCanvasElement, img, discos[i].lombada);
      itens[i].txt.frente.needsUpdate = true;
      itens[i].carregado = true;
      pedir();
    }
  })();

  // ── estado ──
  let pos = op.ativo; // posição contínua
  let animIni = 0, animDe = 0, animPara = 0, animDur = 0, animando = false;
  let aberto = 0, abertoAlvo = 0; // 0 = no anel, 1 = diante da câmera (celular)
  let passando: number | null = null;
  const passandoV = new Float32Array(n);

  function enquadrar() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (modo === "leque") {
      // câmera um pouco acima, olhando levemente para baixo; afasta até caber a abertura do leque
      // enquadramento da referência: a capa da frente ocupa ~60% da altura e
      // o conjunto ~85% da largura (a câmera recua se a tela for estreita)
      camera.fov = 13;
      const t = Math.tan((camera.fov * graus) / 2);
      const dist = Math.max(A / (2 * t * 0.6), 480 / (2 * t * camera.aspect));
      camera.position.set(0, dist * 0.09, dist + 10);
      camera.lookAt(0, -2, 0);
      chao.visible = true;
      base.visible = false;
    } else {
      // vista de cima (~26°), como no vídeo
      camera.fov = 30;
      const t = Math.tan((camera.fov * graus) / 2);
      const dist = Math.max(230 / t, 480 / 2 / (t * camera.aspect));
      camera.position.set(0, dist * Math.sin(28 * graus), dist * Math.cos(28 * graus));
      camera.lookAt(0, 44, 0);
      chao.visible = false;
      base.visible = true;
    }
    camera.updateProjectionMatrix();
    pedir();
  }

  // ── posicionar ──
  const qCam = new THREE.Quaternion();
  function aplicar() {
    const ativoI = modulo(Math.round(pos), n);
    camera.getWorldQuaternion(qCam);
    const ab = curva(aberto);
    itens.forEach((it, i) => {
      let s = modulo(i - pos, n);
      if (s >= n / 2) s -= n;
      const pv = passandoV[i];
      let pose: Pose;
      if (modo === "leque") {
        pose = poseLeque(s, i, 1 - Math.min(Math.abs(s), 1), pv);
      } else {
        pose = poseAnel(s, n, pv);
        if (i === ativoI && ab > 0) {
          // diante da câmera: no eixo de visão, de frente, ocupando a largura útil
          const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(qCam);
          const t = Math.tan((camera.fov * graus) / 2);
          const larguraVista = 300; // mm que a caixa deve ocupar na largura
          const d = larguraVista / 2 / (t * camera.aspect) / 0.82;
          const alvoP = camera.position.clone().addScaledVector(dir, d).add(new THREE.Vector3(0, 0, 0).applyQuaternion(qCam));
          const sub = new THREE.Vector3(0, 22, 0).applyQuaternion(qCam);
          alvoP.add(sub);
          const alvo: Pose = { p: alvoP, q: qCam.clone(), s: 300 / L, ve: 1 };
          pose = { p: pose.p.clone().lerp(alvo.p, ab), q: pose.q.clone().slerp(alvo.q, ab), s: pose.s + (alvo.s - pose.s) * ab, ve: 1 };
        } else if (ab > 0) {
          // as outras continuam no anel, um pouco recolhidas
          pose.p.y -= 4 * ab;
        }
      }
      it.g.position.copy(pose.p);
      it.g.quaternion.copy(pose.q);
      it.g.scale.setScalar(pose.s);
      it.g.visible = pose.ve > 0.01;
      const op2 = Math.min(1, pose.ve);
      for (const m of it.mats) {
        m.transparent = op2 < 1;
        m.opacity = op2;
      }
      // o disco sai pela borda de fora da caixa escolhida (só com foto verdadeira)
      if (it.disco) {
        const sai = modo === "leque" ? 1 - Math.min(Math.abs(s), 1) : i === ativoI ? 1 : 0;
        it.disco.position.x = 40 * curva(sai);
        it.disco.rotation.z = -sai * 1.2;
      }
    });
  }

  // ── laço sob demanda ──
  let quadro = 0;
  function pedir() {
    if (!quadro && !destruido) quadro = requestAnimationFrame(passo);
  }
  function passo(agora: number) {
    quadro = 0;
    let continuar = false;
    if (animando) {
      const k = Math.min((agora - animIni) / animDur, 1);
      pos = animDe + (animPara - animDe) * curva(k);
      if (k < 1) continuar = true;
      else animando = false;
    }
    if (aberto !== abertoAlvo) {
      const dv = (op.reduzido ? 1 : 0.055) * Math.sign(abertoAlvo - aberto);
      aberto = Math.abs(abertoAlvo - aberto) <= Math.abs(dv) ? abertoAlvo : aberto + dv;
      continuar = true;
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
      animDur = Math.min(700 + Math.abs(alvo - pos) * 120, 1500);
      animando = true;
    }
    pedir();
  }

  // ── ponteiro: escolher, arrastar, passar ──
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function acertar(ev: PointerEvent): number | null {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const alvos = itens.filter((it) => it.g.visible).map((it) => it.caixa);
    const h = ray.intersectObjects(alvos, false)[0];
    return h ? (h.object.userData.i as number) : null;
  }
  let arrasto: { x: number; ini: number; moveu: boolean; ultimo: number; t: number; vel: number; id: number } | null = null;
  const pxPorCaixa = () => (modo === "anel" ? el.clientWidth / 7 : el.clientWidth / 11);
  const aoDescer = (ev: PointerEvent) => {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    arrasto = { x: ev.clientX, ini: pos, moveu: false, ultimo: ev.clientX, t: performance.now(), vel: 0, id: ev.pointerId };
  };
  const aoMover = (ev: PointerEvent) => {
    const a = arrasto;
    if (!a) {
      if (ev.pointerType === "mouse") {
        const i = acertar(ev);
        if (i !== passando) {
          passando = i;
          renderer.domElement.style.cursor = i === null ? "" : "pointer";
          pedir();
        }
        const r = el.getBoundingClientRect();
        op.aoPassar?.(i, ev.clientX - r.left, ev.clientY - r.top);
      }
      return;
    }
    const dx = ev.clientX - a.x;
    if (!a.moveu && Math.abs(dx) < 6) return;
    if (aberto > 0) return; // aberto: o arrasto não gira o anel
    if (!a.moveu) {
      a.moveu = true;
      renderer.domElement.setPointerCapture(a.id);
      animando = false;
      op.aoPassar?.(null, 0, 0);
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
      const impulso = Math.max(-3, Math.min(3, (-a.vel * 240) / pxPorCaixa()));
      const alvo = Math.round(pos + impulso);
      op.aoEscolher(modulo(alvo, n));
      ir(alvo);
      return;
    }
    // toque/clique simples
    if (aberto > 0 || abertoAlvo > 0) return;
    const i = acertar(ev);
    if (i === null) return;
    const atual = modulo(Math.round(pos), n);
    if (i === atual && modo === "anel") {
      abrir();
      return;
    }
    let delta = modulo(i - pos, n);
    if (delta > n / 2) delta -= n;
    const alvo = Math.round(pos + delta);
    op.aoEscolher(i);
    ir(alvo);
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

  function abrir() {
    if (modo !== "anel") return;
    abertoAlvo = 1;
    op.aoAbrir?.(true);
    pedir();
  }
  function fechar() {
    abertoAlvo = 0;
    op.aoAbrir?.(false);
    pedir();
  }

  const ro = new ResizeObserver(enquadrar);
  ro.observe(el);
  cores();
  enquadrar();

  return {
    cores,
    ir,
    andar: (p) => {
      if (abertoAlvo) return;
      const alvo = Math.round(animando ? animPara : pos) + p;
      op.aoEscolher(modulo(alvo, n));
      ir(alvo);
    },
    abrir,
    fechar,
    modo: (m) => {
      if (m === modo) return;
      modo = m;
      aberto = abertoAlvo = 0;
      enquadrar();
    },
    posicao: () => pos,
    destruir: () => {
      destruido = true;
      cancelAnimationFrame(quadro);
      ro.disconnect();
      itens.forEach((it) => {
        it.mats.forEach((m) => m.dispose());
        Object.values(it.txt).forEach((t) => t !== matTopo.map && t.dispose());
        if (it.disco) (it.disco.material as THREE.Material[])[0].dispose();
      });
      geoCaixa.dispose();
      geoDisco.dispose();
      matTopo.dispose();
      matBorda.dispose();
      matBase.dispose();
      matMiolo.dispose();
      cena.environment?.dispose();
      pm.dispose();
      renderer.dispose();
      tela3d.remove();
    },
  };
}
