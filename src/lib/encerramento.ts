import { ENCERRAMENTOS } from "@/content/encerramentos";
import { mundoAtual, type Mundo } from "./mundo";

/**
 * O SORTEIO DA IMAGEM DO ENCERRAMENTO
 *
 * Só sorteia em dois momentos: quando a página carrega por inteiro e quando a
 * pessoa atravessa para o outro lado (o lado de chegada ganha uma imagem
 * nova). Entre um e outro a escolha fica guardada aqui, no módulo: rolar,
 * navegar entre páginas e re-renderizar não trocam a imagem.
 *
 * A última imagem mostrada de cada lado fica no localStorage, e o sorteio
 * seguinte a evita (nunca a mesma duas vezes seguidas).
 */
const CHAVE = "malu-encerramento";
type Escolha = Record<Mundo, number>;

let escolha: Escolha | null = null;
const ouvintes = new Set<() => void>();

function lerUltimas(): Partial<Escolha> {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
  } catch {
    return {};
  }
}

function sortear(lado: Mundo, evitar?: number) {
  const n = ENCERRAMENTOS[lado].length;
  if (n < 2) return 0;
  if (evitar === undefined || evitar < 0 || evitar >= n) return Math.floor(Math.random() * n);
  const k = Math.floor(Math.random() * (n - 1)); // um dos outros n − 1
  return k >= evitar ? k + 1 : k;
}

function guardar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(escolha));
  } catch {}
}

/** A escolha atual (sorteada uma vez por carregamento). No servidor e antes do sorteio: a primeira de cada lista. */
export function escolhaAtual(): Escolha {
  return escolha ?? { visivel: 0, simbolico: 0 };
}

/** Chamado uma vez, no navegador, depois da hidratação. */
export function iniciarEncerramento() {
  if (escolha) return;
  const ultimas = lerUltimas();
  escolha = { visivel: sortear("visivel", ultimas.visivel), simbolico: sortear("simbolico", ultimas.simbolico) };
  guardar();
  window.addEventListener("mundo", (e) => {
    // a travessia: o lado de chegada ganha outra imagem da sua coleção
    const lado = (e as CustomEvent<Mundo>).detail ?? mundoAtual();
    escolha = { ...escolha!, [lado]: sortear(lado, escolha![lado]) };
    guardar();
    ouvintes.forEach((f) => f());
  });
  ouvintes.forEach((f) => f());
}

export function aoMudarEncerramento(f: () => void) {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}
