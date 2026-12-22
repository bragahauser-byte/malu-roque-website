// ─────────────────────────────────────────────────────────────
// A VOZ DO OUTRO LADO
// Textos que só aparecem no lado simbólico (ver components/Lado.tsx).
// Regra: muda a linguagem, nunca a informação. Dados, nomes, datas,
// instituições e avisos clínicos ficam iguais nos dois lados.
// Sem jargão, sem promessa e sem pressa.
// ─────────────────────────────────────────────────────────────

import type { Lingua } from "@/lib/lingua";

type Vozes = {
  /** Atendimento · temas, na ordem de perfil.ts */
  temas: string[];
  /** Atendimento · notas da abordagem, na ordem de NOTAS */
  notas: string[];
  /** Atendimento · os três passos, na ordem de PASSOS */
  passos: string[];
  /** Pesquisa · descrições, na ordem de perfil.ts */
  pesquisas: string[];
  /** Caderno · chamadas dos especiais, por slug */
  especiais: Record<string, string>;
};

const pt: Vozes = {
  temas: [
    "Há dias em que o corpo corre na frente e o sono fica para trás. Escutar o que aperta é procurar um nome para ele e, com o nome, um lugar.",
    "Entre os papéis que a gente veste e quem fica quando eles saem de cena, há uma história. Vale olhar para ela sem pressa.",
    "Ninguém se forma sozinho. Nas histórias de família, de amizade e de amor, certas cenas voltam, com outros rostos, pedindo para ser vistas.",
    "Nos contos, crescer começa quando alguém sai de casa e entra na floresta. Na vida também: escolher um caminho é se despedir de outros.",
    "Dentro de cada pessoa há mais de uma voz. A terapia é um lugar onde todas podem falar, até que se reconheça qual delas é a própria.",
    "Um sonho é uma carta sem remetente. A gente a abre devagar, sem dicionário, com atenção às imagens que insistem em voltar.",
  ],
  notas: [
    "Embaixo do que sabemos de nós, alguma coisa continua falando. Aparece de viés: no que se repete, num sintoma, num afeto que chega sem avisar.",
    "Um sonho não se traduz como quem consulta um dicionário. A gente fica um tempo com a imagem, dá voltas em torno dela, e o sentido se constrói a dois, a partir da história de quem sonhou.",
    "Tornar-se quem se é: para Jung, um caminho sem mapa pronto, em que partes deixadas de lado são chamadas de volta. Sem fórmula, sem prazo.",
    "Às vezes um conto antigo, um quadro ou uma música diz primeiro o que a gente ainda não sabe dizer. Entram na sessão como pontes, sempre por convite.",
  ],
  passos: [
    "Pode ser curta, hesitante, escrita aos poucos. Pelo WhatsApp ou pelas redes, conte do jeito que vier o que te trouxe até aqui.",
    "Antes de começar, a gente combina a casa: horários, idioma e condições. O encontro é sempre online, e toda pergunta cabe.",
    "Os encontros voltam com regularidade, e as histórias vão se mostrando. O ritmo e a duração se constroem pelo caminho.",
  ],
  pesquisas: [
    "Durga e Kali, duas deusas hindus, lidas em seus contos como imagens do feminino. O que elas narram, em linguagem de mito, é uma jornada humana: o processo que Jung chamou de individuação e a necessidade de integrar o feminino na psique.",
    "Depois de um transplante renal, uma paciente em longa internação fala por imagens. Em sete atendimentos à beira do leito, três símbolos a acompanham: o vulcão, com os afetos que buscavam expressão; o guerreiro, que enfrenta e retoma a autonomia; e o elevador, entre os altos e baixos da recuperação.",
  ],
  especiais: {
    intercambios: "Duas cidades, duas maneiras de ser estrangeira: Londres, 2019/2020, e Milão, 2023.",
    destinos: "Toda janela de avião é uma moldura provisória. Estas são as doze que ficaram.",
    discos: "Um disco guarda uma época inteira dentro do acrílico. Aqui estão quinze, para tirar da estante um de cada vez.",
  },
};

const en: Vozes = {
  temas: [
    "Some days the body runs ahead and sleep is left behind. Listening to what tightens means looking for a name for it and, with the name, a place.",
    "Between the roles we put on and whoever remains when they leave the stage, there is a story. It is worth looking at without hurry.",
    "No one takes shape alone. In stories of family, friendship and love, certain scenes come back with other faces, asking to be seen.",
    "In the tales, growing up begins when someone leaves home and enters the forest. In life too: choosing one path means saying goodbye to others.",
    "There is more than one voice inside each person. Therapy is a place where all of them can speak, until you recognise which one is your own.",
    "A dream is a letter with no sender. We open it slowly, without a dictionary, attentive to the images that insist on returning.",
  ],
  notas: [
    "Beneath what we know of ourselves, something goes on speaking. It shows itself sideways: in what repeats, in a symptom, in a feeling that arrives unannounced.",
    "A dream is not translated by looking it up in a dictionary. We stay with the image for a while, walk around it, and the meaning is built by two, from the story of the one who dreamt it.",
    "Becoming who one is: for Jung, a path with no ready-made map, where parts left aside are called back. No formula, no deadline.",
    "Sometimes an old tale, a painting or a song is the first to say what we cannot say yet. They come into the session as bridges, always by invitation.",
  ],
  passos: [
    "It can be short, hesitant, written a little at a time. On WhatsApp or social media, tell me in whatever way it comes what brought you here.",
    "Before we begin, we set the house in order: times, language and terms. We always meet online, and every question fits.",
    "The sessions return regularly, and the stories begin to show themselves. The pace and length are built along the way.",
  ],
  pesquisas: [
    "Durga and Kali, two Hindu goddesses, read through their tales as images of the feminine. What they narrate, in the language of myth, is a human journey: the process Jung called individuation and the need to integrate the feminine in the psyche.",
    "After a kidney transplant, a patient on a long hospital stay speaks through images. Over seven bedside sessions, three symbols keep her company: the volcano, with the feelings that sought expression; the warrior, who faces things and regains autonomy; and the elevator, between the ups and downs of recovery.",
  ],
  especiais: {
    intercambios: "Two cities, two ways of being a foreigner: London, 2019/2020, and Milan, 2023.",
    destinos: "Every aeroplane window is a provisional frame. These are the twelve that stayed.",
    discos: "A record keeps a whole season of life inside its plastic case. Here are fifteen, to be taken off the shelf one at a time.",
  },
};

/** A voz simbólica no idioma da página. */
export const vozesEm = (l: Lingua) => (l === "en" ? en : pt);
