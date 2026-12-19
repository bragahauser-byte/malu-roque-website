import type { ChaveArte } from "./arte";
import type { ChaveFoto } from "./fotos";
import type { Mundo } from "@/lib/mundo";

/**
 * AS IMAGENS DO ENCERRAMENTO (rodada 13)
 *
 * A imagem que entra na frase do rodapé muda de uma visita para outra, mas
 * cada lado tem a sua coleção, escolhida a dedo (nada de sorteio fora daqui):
 *
 * - VISÍVEL, "Até a próxima conversa.": fotografias das viagens da Malu,
 *   paisagens de passagem, chegada e continuidade (canal, arco, ponte, costa).
 * - SIMBÓLICO, "O sonho continua.": obras de acervos abertos já usadas no
 *   site, do universo onírico (Redon, Hokusai, Moreau). Nenhuma obra triste.
 *
 * A primeira de cada lista é a que vai no HTML estático (antes do sorteio).
 */
export const ENCERRAMENTOS: Record<Mundo, (ChaveFoto | ChaveArte)[]> = {
  visivel: ["milao-canal", "viagem-passagem", "londres-ponte", "milao-costa", "viagem-arcos", "viagem-janela"],
  simbolico: ["redon-olhos-fechados-tela", "redon-flower-clouds", "redon-carro-apolo", "redon-buque-pastel", "hokusai-iris", "moreau-inspiration"],
};
