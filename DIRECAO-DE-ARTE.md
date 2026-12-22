# Direção de arte — Maria Luiza Roque

Registro das decisões do projeto, para continuar o trabalho em outras sessões
sem perder o fio. **Versão 5** (motion a partir da forma, grade 12/8/4, ritmo, cores tipográficas, novembro de 2026).

## Conceito

**Um site que funciona como uma passagem entre dois universos.**

- **O visível**: quem é Maria Luiza Roque, como atende (online, em português e em inglês, para o
  Brasil e o mundo), formação, trajetória e pesquisa. Fundo creme, texto preto, destaque rosa.
- **O simbólico**: o imaginário. Arte, sonhos, símbolos, viagens, o caderno.
  Fundo verde, texto creme, destaque amarelo.

O site fica parado até a pessoa decidir atravessar. Não há esferas, véus nem
fundos que mudam sozinhos.

## Identidade × metáfora (correção definitiva)

- **A identidade é tipográfica.** A assinatura é o nome em Gotham Condensed,
  caixa-alta, sem subtítulo (v7; antes Georgia com "Psicóloga · CRP"). **Não existe símbolo de marca**: o
  ícone de janela que existia foi removido do cabeçalho, do rodapé e das
  legendas.
- **A passagem é uma metáfora e um recurso de interação, não um logotipo.**
  Sua forma é um **arco arquitetônico**:
  - topo em semicírculo e laterais retas;
  - **sem divisórias internas**: nada de cruz, grade, montante ou travessa;
  - profundidade com dois recursos: um contorno afastado 12 px (como o batente
    de uma porta) e um segundo arco, mais fundo, dentro do primeiro.
  - Componente: `src/components/Arco.tsx`.
- O mesmo arco emoldura algumas fotos e obras. Isso não o torna um símbolo:
  é uma forma de enquadrar, que aparece também retangular e redonda.

### A passagem

- **Onde fica (v7):** o portal da capa ("Atravessar para o outro lado") e um
  botão no rodapé, em todas as páginas. O botão "O outro lado" saiu do
  cabeçalho, onde agora fica a troca de idioma PT | EN.
  - No visível, o botão diz "Atravessar para o outro lado"; no simbólico, "Voltar ao visível".
  - A pequena amostra em arco no botão tem a **cor do lugar aonde se vai**.
- **O que se vê pelo portal:** sempre o outro lado. No visível, o verde e
  *O carro de Apolo*, de Redon; no simbólico, o creme e a rua de Caillebotte.
- **A transição:** o arco clicado cresce até virar a tela inteira, uma vez
  só, em 0,82 s (View Transitions API).
  - Com `prefers-reduced-motion`, a troca é imediata.
  - O lado escolhido é lembrado durante a visita.

## Referências e o que se aproveitou

| Referência | Como entrou |
| --- | --- |
| claracandelot.com, **cursor** | Inspecionado no código: imagem desenhada à mão em `cursor: image-set(1x, 2x)`, sem nada seguindo o mouse. O site tem um único cursor nativo: seta rosa com contorno preto e, em links, uma mão amarela. |
| claracandelot.com, **cabeçalho** | Poucos itens centrais. No hover, uma pílula de cor cheia surge atrás da palavra e o texto troca de cor. A página atual aparece em contorno. |
| obama.org | Inspecionado no código: Chronicle Text G1 (serifada, com Georgia como fallback), Gotham Condensed Bold nos títulos e Gotham Medium no menu. Daí vieram o par Georgia + Gotham Condensed, a régua grossa sobre cada seção e os símbolos de cor da lista de temas. |
| Camicado (pasta "camicado") | O arco como forma central da composição, o creme quente e os cartões de cor chapada. |
| AC Concierge | A janela de avião como passagem e viagem (traduzida aqui em arco, sem divisórias), réguas finas, numeração 01/02/03, números grandes em Gotham Light e muito respiro. |
| Paleta 4162 | Cores medidas em pixels da imagem. As etiquetas empilhadas em escada vêm daí. |
| Referências de composição texto + imagem + texto | As duas imagens mencionadas como anexo **não chegaram** (nem na mensagem, nem na pasta). Foram interpretadas a partir da descrição: veja "Composições editoriais". |
| Leonora Carrington, Remedios Varo, Livro Vermelho, Redon | Pesquisados. Só Redon está em domínio público. Ver IMAGENS.md. |

## Composições editoriais (texto + imagem + texto)

1. **Frase-manifesto** (capa, lado visível).
   - Texto: "ENTRE aquilo que vemos E TUDO aquilo que nos atravessa."
   - Tipo: Gotham Condensed Bold em caixa-alta, de 48 a 160 px.
   - Três imagens entram entre as palavras, cada uma com 0,72 do corpo do
     texto, em formas diferentes: arco, pílula e círculo.
2. **Frase "universo"** (capa, lado simbólico).
   - Texto: "Psicologia, arte, literatura, cinema, música, sonhos, símbolos,
     viagens e o cotidiano".
   - Tipo: Georgia no tamanho H1, com miniaturas entre as palavras (fotos da
     Malu e obras).
3. **Mosaico**: logo depois da frase "universo", uma foto grande no arco com
   batente, um bloco de texto e duas fotos menores, em escalas diferentes e
   alinhadas à grade.
4. **Atlas do inconsciente**: seis obras em três colunas desencontradas,
   como uma página de revista, cada uma ligada a uma ideia junguiana (sonho,
   sombra, travessia, união dos opostos, transformação, centro).

Nada disso é animado: a brincadeira está na composição.

## Tipografia

**v7 — regra dos 56 px:** tudo o que tem 56 px ou mais é **Gotham Condensed**
em caixa-alta (pedido da Malu, à maneira da Obama Foundation): o nome em
display (160 px no desktop, antes Georgia 128), os títulos de página e de
seção, o convite do rodapé, os nomes de países e de discos. O destaque dentro
desses títulos (o *asterisco*) muda de peso, não de família: Bold → Light.

**Georgia**: o texto (leads, corpo, citações) e os títulos pequenos (H3/H4).
A Gelasio, que tem as mesmas métricas, entra só onde falta Georgia.

**Gotham Condensed** (arquivos locais da pasta "tipografia gotham"): os títulos
grandes, o nome, a interface, navegação, rótulos, legendas, dados e a
frase-manifesto.
- Pesos: Light 300, Book 400, Book Italic 400, Medium 500, Bold 700.
- A pasta não tem a Gotham de largura normal, só a Condensed.

| Papel | Fonte | Tamanho / entrelinha | Observações |
| --- | --- | --- | --- |
| Display (nome, títulos de página) | Gotham Cond Bold | 56→160 / 0,9 | caixa-alta (v7) |
| Frase-manifesto | Gotham Cond Bold | 48→160 / 0,92 | caixa-alta |
| H1 | Gotham Cond Bold | 40→80 / 0,94 | caixa-alta (v7) |
| H2 | Gotham Cond Bold | 32→56 / 1,0 | títulos de seção, coluna 7, caixa-alta (v7) |
| H3 | Georgia | 24→32 / 1,2 | itálico nos títulos do atlas |
| H4 | Georgia | 20 / 28 | dados (fatos, créditos) |
| Corpo grande | Georgia | 20→24 / 1,4 | máx. 32rem |
| Corpo | Georgia | 18 / 28 | máx. 36rem (≈65 caracteres) |
| Corpo pequeno | Georgia | 16 / 24 | |
| Legenda e metadados | Gotham Book | 14 / 20 | caixa normal |
| Eyebrow e rótulo | Gotham Medium | 14 / 16, +0,08em | caixa-alta |
| Chapéu (pequeno título) | Gotham Bold | 24 / 24 | caixa-alta |
| Navegação | Gotham Medium | 16 / 16, +0,06em | caixa-alta |
| Botões | Gotham Medium | 16 / 24 | **caixa normal**, 48 px de altura |

Os tamanhos fluidos vão de 390 a 1440 px de tela, e os dois extremos são
múltiplos de 4 (`tokens.css`).

Decisões da auditoria:
- **Caixa-alta**: ficou só em rótulos, navegação, chapéus e na frase-manifesto.
  Os botões passaram para caixa normal.
- **Itálico**: usado como gesto (a segunda metade dos títulos, o título atual
  no menu do celular e os nomes de obras), nunca em texto corrido.
- **Comprimento de linha**: texto corrido limitado a 36rem e corpo grande a 32rem.
- **Contraste** (WCAG):

  | Combinação | Contraste |
  | --- | --- |
  | Preto sobre creme | ≈19:1 |
  | Creme sobre verde | 9,3:1 |
  | Preto sobre rosa | 9,8:1 |
  | Amarelo sobre verde | 6,4:1 |
  | Rosa ou amarelo sobre creme | nunca como texto, só como campo de cor |

**Licença da Gotham**: os arquivos trazem a licença da Hoefler & Co. Eles
ficam fora do repositório público (`.gitignore`) até a confirmação da licença
web. Online, a reserva é a **Barlow Condensed** (licença aberta SIL OFL, servida
pelo próprio site desde a v7; antes era Arial Narrow ou Helvetica). Ela é um
pouco mais larga que a Gotham: no desktop o nome da capa quebra em três linhas
em vez de duas. Observação: este computador tem a Gotham instalada no Windows,
então aqui o site publicado aparece com a Gotham; quem não tem a fonte vê a
Barlow. Ver README.

**Letra manuscrita** (só nos post-its): Caveat (SIL OFL), baixada quando o
primeiro post-it aparece.

## Espaçamento: múltiplos de 4

- **Escala em `tokens.css`** (a única do projeto; a antiga `--s-*` foi substituída):

| Token | px | Token | px |
| --- | ---: | --- | ---: |
| `--space-1` | 4 | `--space-10` | 40 |
| `--space-2` | 8 | `--space-12` | 48 |
| `--space-3` | 12 | `--space-16` | 64 |
| `--space-4` | 16 | `--space-20` | 80 |
| `--space-5` | 20 | `--space-24` | 96 |
| `--space-6` | 24 | `--space-32` | 128 |
| `--space-8` | 32 | `--space-40` | 160 |

- **Ritmo (papéis, não valores soltos), fluidos entre 390 e 1440 px:**

| Papel | Token | Celular → desktop |
| --- | --- | --- |
| entre grandes seções | `--secao` | 96 → 160 (128 no tablet) |
| régua/título da seção → conteúdo | `--secao-cab` | 48 → 80 |
| entre blocos de uma mesma seção | `--bloco` | 64 → 96 |

  Antes: 64 → 144 entre seções e 48/64 fixos depois do título. O respiro novo
  vale sobretudo para a passagem entre o fim de uma seção e a régua da próxima,
  e para as trocas de lado (rodapé, campos de cor).
- **Componentes:** cabeçalho 72 px (64 no celular); botões e alvos de toque 48 px; régua de seção 4 px.
- **Verificação:** `npm run auditar` (`scripts/auditar-medidas.cjs`).
- **Exceções que ficaram:** corpo 18 px e legendas 14 px (leitura; entrelinhas 28/20/16 seguem a escala); linhas finas de 1–2 px; sulcos do CD.

## Grade

Um só sistema (`.grade` em `base.css`, `--cols`/`--margem`/`--calha` em `tokens.css`). Muda a organização, não a identidade.

| Faixa | Colunas | Margem | Calha | Observação |
| --- | ---: | ---: | ---: | --- |
| Desktop ≥ 1024 px | 12 | **32** | 24 | conteúdo até **1856 px** (caixa de 1920 com as margens); só acima de 1920 px centraliza |
| Tablet 640–1023 px | 8 | 32 | 20 | metades = 4 + 4 colunas; imagens em 4–5 colunas |
| Celular < 640 px | 4 | 24 | 16 | ≤ 374 px: margem 20, calha 12 |
| Dobrável aberto (2 segmentos) | 8 | 28 | ≥ 20 | ver abaixo |

- **Eixos fixos no desktop:** coluna 1 (rótulos, títulos de página, imagens) e coluna 7 (títulos de seção, textos que acompanham imagens).
- **Abertura de toda seção:** régua de 4 px, número na coluna 1, nome em Gotham Bold na coluna 2, título em Georgia na coluna 7.
- **Tablet (novo, 8 colunas):** todas as regras que eram "3 de 6" viraram "4 de 8" (metade), "4 de 6" → "5 de 8"; as janelas de viagem ficam em 2 + 2 + 2.
- **Exceção controlada (celular):** o portal "Atravessar para o outro lado" sai das margens e ocupa a tela de borda a borda (referência Camicado). É a única quebra da grade; a legenda e o botão voltam para a margem de 24 px.

### Margens do desktop (v6)

- **Antes:** margem 40 e conteúdo limitado a 1440 px. O problema maior não era a margem: numa tela de 1920 px o teto deixava **240 px vazios de cada lado**, e o conteúdo parecia pequeno e distante.
- **Comparado** (capturas em 1280, 1440 e 1920 px, capa e Sobre): margem 24, 28 e 32, com teto 1440 e 1760/1856.
- **Escolhido: margem 32 e teto 1856.** 24 encostava demais o cabeçalho e os títulos nas bordas a 1280 px; 28 e 32 ficaram próximos, e 32 é a margem do tablet: **uma só margem para toda tela ≥ 640 px**, sem valor novo no sistema. Em 1920 px a margem passa de 240 para 32.
- A mudança é global (`--margem` e `--largura-conteudo`): cabeçalho, seções, imagens, Caderno, estante de CDs e rodapé seguem juntos. Celular (24) e tablet (32) não mudaram.

### Telas dobráveis (avaliação)

- "iPhone Duo" foi tratado como **categoria** (aparelhos com tela externa compacta e tela interna dobrável), não como produto ou API.
- **Tela compacta:** cai no celular comum (4 colunas, margem 24 ou 20, calha 16/12). Nenhuma regra especial.
- **Tela interna aberta:** quando o navegador expõe a *Viewport Segments API* (`@media (horizontal-viewport-segments: 2)` e `env(viewport-segment-*)`, hoje só em navegadores Chromium em aparelhos que a suportam), a grade passa a 8 colunas (4 + 4), margem 28 px, e a calha cresce até a largura real da dobradiça (mínimo 20 px). Assim, as composições "metade + metade" do tablet caem uma em cada segmento e nada essencial atravessa o centro.
- **Sem suporte à API:** vale o layout responsivo comum pela largura (uma tela interna de ~ 700–900 px cai no tablet de 8 colunas). Nada depende da API para funcionar.
- **Não verificado em aparelho real.** Os valores (área central de 32–48 px etc.) eram hipóteses do briefing; o código usa a largura informada pelo próprio aparelho em vez de um número fixo.

## Cores

Medidas na imagem `paleta de cor/image 4162.jpg`:

| Token | Cor |
| --- | --- |
| `--creme` | #FEFAEE |
| `--creme-2` | #F4EDDB |
| `--verde` | #084E32 |
| `--verde-2` | #0A5838 |
| `--rosa` | #F897F0 |
| `--amarelo` | #F0CE5B |
| `--preto` | #0C0D08 |
| `--lilas` | #B8B7FB |

Sem gradientes de cor como fundo ou decoração. **Exceção única (v6): a estante de CDs**, onde degradês representam material físico (reflexo no acrílico, frisos da dobradiça, brilho furta-cor do disco, sombra de contato).

### Cores tipográficas

A hierarquia é feita em quatro dimensões: **família** (Georgia = voz editorial; Gotham Condensed = interface, rótulos, dados), **peso**, **tamanho** e **cor**. O tom desce do nanquim ao cinza-oliva conforme a importância cai. Os componentes usam os papéis `--tx-*`, que trocam de escala sozinhos no lado simbólico, no rodapé (`.tema-escuro`) e nos campos de cor.

| Papel (`--tx-*`) | Fundo claro (creme) | contraste | Fundo escuro (verde) | contraste |
| --- | --- | ---: | --- | ---: |
| título principal | #0C0D08 | 18.7 | #FEFAEE | 9.4 |
| título secundário, `.lead`, `.chapeu` | #1D1F18 | 16.0 | #F3EDDA | 8.4 |
| texto corrido (carvão, não preto puro) | #2A2C24 | 13.6 | #E6E2CF | 7.5 |
| texto secundário (`.suave`) | #4A4C43 | 8.4 | #CFD6C6 | 6.6 |
| legendas e créditos | #5A5C52 | 6.5 | #BCCAB9 | 5.7 |
| metadados (`.meta`) | #66685E | 5.4 (4.9 sobre creme-2) | #A9BBA8 | 4.8 |
| links | #084E32 (verde) | 9.4 | #F0CE5B (amarelo) | 6.4 |
| destaques | #084E32 | 9.4 | #F0CE5B | 6.4 |
| interativo ativo/foco | anel #0C0D08 | — | #F897F0 (rosa) | 5.0 |
| desabilitado (nunca para leitura) | #8F9087 | 3.1 | #7F9B86 | 3.2 |

No campo rosa do lado simbólico, todo texto pequeno usa no mínimo #2A2C24 (7.2:1).

**Links e estados** (`.link-linha`): cor própria + sublinhado de 1 px; **hover** não depende só da cor: o campo de destaque entra por trás da palavra (o mesmo gesto do menu); **focus** anel de 2 px (`--foco`); **active** = campo de destaque; **visited** mantém a cor (o site é curto e a cor de visitado poluiria a hierarquia).

## Movimento

Ver **MOTION.md** (sistema completo: curvas, durações, regras, acessibilidade) e **REFERENCIAS-MOTION.md** (a pesquisa).

Regra: **todo movimento responde a um gesto ou acontece uma vez, e nasce da forma do arco.**

## Imagens

Ver **IMAGENS.md** (fontes, licenças, recortes e onde cada foto aparece) e a
página `/creditos/`. Princípios:
- fotos da Malu sem retoques, no tamanho nativo, nunca ampliadas, e cada uma em um só lugar;
- três recortes, cada um com função: retângulo (padrão), arco (retratos e obras) e **janelinha de avião** (só para viagem, como recurso narrativo).
- obras só de acervos abertos;
- `srcset` em todas as imagens, para a melhor nitidez possível em cada tela.


## Rodada 4

### Especiais do Caderno

Viagens, intercâmbios e música entraram como **especiais do Caderno**, com
conteúdo real:

| Rota | Conteúdo |
| --- | --- |
| `/caderno/destinos/` | 12 países em janelas de avião |
| `/caderno/intercambios/` | Londres 2019/2020 e Milão 2023, em capítulos separados |
| `/caderno/discos/` | estante de CDs em 3D |

- No índice do Caderno, os especiais vêm antes dos rascunhos.
- Na capa (lado simbólico), aparecem em "Do caderno".

### Janelinha de avião e a vitrine de destinos (referência AC Concierge)

- **Forma da janela:** retângulo vertical com cantos elípticos (`border-radius: 48% / 34%`), sem moldura.
- **O que a referência tem e entrou na vitrine (v5):** uma **única janela grande no centro** (não uma grade de cards); contador "01 / 12" com filete; setas redondas; **trio de metadados** separados por filetes verticais (continente, capital, número da janela: dados públicos do país, nada sobre a viagem); nome do país em corpo grande com a bandeira ao lado; descrição em tom secundário do outro lado da janela; **filete atravessando a composição na linha de base**; grande numeral "12" à direita da cabeça da seção; índice de todas as janelas embaixo (uma por coluna no desktop), que também navega.
- **O que é da Malu:** Georgia + Gotham, creme e verde, a grade de 12, e o gesto do site: a foto nova entra na janela com a borda de ataque arredondada, pela direita ao avançar e pela esquerda ao voltar.
- **Celular:** a ordem da referência mobile: contador e setas, janela, dados, nome, descrição; índice em fileira com deslize.
- **Interação:** setas, teclado (← → Home End), deslizar no toque, clique no índice.
- **Intercâmbios:** a janela aparece na foto de abertura de cada capítulo e numa pequena sequência de viagem, com a persiana que abre ao entrar na tela.

### Bandeiras

- Feitas em SVG, porque o Windows não mostra emojis de bandeira.
- Ficam ao lado do título, como marcador.
- **Inglaterra = Cruz de São Jorge**, a bandeira da Inglaterra, e não a do
  Reino Unido.
- No Vaticano e em Malta, o brasão e a cruz aparecem simplificados, porque não
  são legíveis em 14 px.

### Estante de CDs (v5: materialidade, substituída na v6)

- **Composição horizontal mantida**, sobre uma prateleira (plano sólido um tom abaixo do fundo).
- **Cada caixa é um objeto CSS 3D** com seis faces e espessura real (10 mm em 133): tampa transparente com borda clara em cima/esquerda e escura embaixo/direita; dobradiça fumê com frisos; encarte por baixo da tampa (capa original, sem alteração); bandeja preta; lombada com artista e título; bordas de plástico.
- **Luz de cima e da esquerda:** lombada e borda de cima iluminadas, borda direita e base na sombra; sombra de contato na prateleira.
- **Reflexos especulares:** duas faixas sólidas translúcidas na diagonal da luz (sem degradê). Quando a caixa gira para a frente, as faixas deslizam: é o único movimento além da escolha.
- **Física da fileira:** as caixas giram para longe do disco escolhido e cada uma pousa sobre a anterior, então as lombadas ficam à vista. (Antes giravam todas para o mesmo lado com a sobreposição invertida, o que achatava o 3D.)
- **Ao escolher:** a caixa vem para a frente (6°), o CD sai pela borda aberta, a ficha abaixo mostra os dados. Nada gira sozinho.
- **Técnica:** só `transform`, `opacity` e camadas; sem WebGL.
- Ordem: a da lista enviada. Não é um ranking.

### Estante de CDs (v6: refeita do zero)

- **Referências:** pasta `referencias cd!` (três vídeos, examinados quadro a quadro):
  - `principal.mp4`: fileira de caixas em projeção axonométrica, a escolhida sai da fileira. É a **referência principal**;
  - `65a675b2e0966c299ec71d72.mp4`: um CD girando, com a face de dados furta-cor e arranhões. Daí o disco;
  - `2.mp4`: toca-discos sobre estante cromada, discos folheados. Daí a fileira que se abre em volta da escolhida.
- **Uma só coleção:** os 15 discos numa única estante, na ordem da lista enviada. Saíram as divisões "De 1969 a 2016" e "Black Eyed Peas e Lady Gaga".
- **Composição horizontal:** a fileira corre na horizontal, sem a diagonal da referência. Mantém a projeção sem ponto de fuga: a cena não tem `perspective`, então o CSS 3D projeta em paralelo.
- **Medidas reais** (1 u = 1 mm de uma jewel case de 142 × 125 × 10, encarte 120):
  - bandeja preta vista através da tampa;
  - dobradiça frisada à esquerda;
  - encarte quadrado com a capa original, sem alteração;
  - abas que prendem o encarte;
  - encaixe da tampa;
  - aresta de cima acesa, a de baixo na sombra;
  - lombada com a cor dominante da capa (medida com sharp), artista e título, e as pontas pretas da bandeja;
  - borda de cima transparente com a linha da bandeja por dentro;
  - sombra de contato no chão.
- **Interação:**
  - **Mouse:** a caixa levanta 10 mm, sem trocar a escolha, para a fileira não fugir do cursor.
  - **Clique, toque ou teclado (← → Home End):** a caixa vira de frente e sai da fileira, que se abre em volta dela. O disco (face de dados prateada, com brilho furta-cor e anel central transparente) desliza para fora, e o reflexo atravessa a tampa.
  - **Ficha abaixo:** título, artista, ano e faixas conhecidas (informação pública; nenhuma opinião inventada).
- **Toque:** no celular a fileira rola de lado com caixas maiores, e a escolhida vem para o centro (só a fileira rola, a página não).
- **Técnica:** CSS 3D (transform, opacity), sem WebGL. Com 15 objetos de poucas faces, o CSS dá conta e a qualidade vem da construção, da luz e do material.

### Cartões do Caderno: um só componente

- Todos seguem o cartão de referência ("O que os contos de fadas sabem sobre
  crescer"):
  - campo de cor com imagem;
  - no hover ou no foco, a imagem se recolhe num arco e o título ganha sublinhado;
  - embaixo, categoria · leitura · selo, título em Georgia e chamada;
  - o cartão inteiro é clicável.
- No toque não há hover, e o cartão continua completo.
- Os formatos antigos (citação, disco, postal, lista) foram retirados.

### Contato

- Mesma grade das outras páginas:
  - colunas 1–6: título, texto, botão e dados (WhatsApp, atendimento, registro, atuação);
  - colunas 8–12: o postal.
- As redes ficam em réguas, como as listas do site.

### Portal "Atravessar para o outro lado"

- Imagem editorial em arco, sem batente, contorno ou arco interno.
- **v5:** no lado visível, o pastel de Redon com o arco azul e as flores (arquivo enviado, ver IMAGENS.md); no lado simbólico, *O carro de Apolo*. A rua de Caillebotte saiu da capa.
- **Celular:** exceção controlada da grade, arco de borda a borda (proporção 4:5), legenda e botão na margem, alinhados à esquerda.

### Cabeçalho (v7)

- **Desktop:** o nome à esquerda (Gotham Condensed), o menu ao centro e a troca
  de idioma **PT | EN** à direita.
- **Celular e tablet:** só o nome à esquerda e o botão de menu à direita. A
  troca de idioma fica dentro da folha do menu.
- **Troca de idioma:** uma pílula com o contorno dos botões; o idioma atual fica
  num campo de cor cheio que desliza para o outro lado (420 ms, a curva da
  passagem). Leva à mesma página no outro idioma, com a passagem em arco.
  São links comuns (funcionam sem JavaScript e pelo teclado).
- **Barra do navegador no celular:** acompanha o lado (creme no visível, verde
  no simbólico). Antes ela ficava creme sobre o site verde.

### Versão em inglês (v7)

- Todas as páginas existem em inglês, em `/en/` (`/en/about/`, `/en/therapy/`,
  `/en/notebook/`, `/en/research/`, `/en/contact/`, `/en/credits/`). As
  páginas internas do Caderno mantêm o endereço depois do prefixo.
- Conteúdo: `src/content/en/` (perfil, caderno, viagens) e os textos das
  páginas em `src/paginas/`, onde cada frase aparece com as duas versões
  lado a lado (`t("…", "…")`). Mesmos fatos, sem acréscimos.
- O atendimento passou a ser descrito como **online, em português e em inglês,
  para pessoas no Brasil e em qualquer lugar do mundo** (antes: "todo o Brasil").

### O nome que dança (v7)

- No display "Maria Luiza Roque" (capa e Sobre), a letra sob o mouse dá um
  pequeno salto e troca de cor; as vizinhas acompanham, mais fracas, como uma
  onda. Cores da paleta: rosa, amarelo, lilás, menta e verde (creme no lado
  simbólico), que voltam à cor do título em 1,1 s. No toque, a onda passa por
  todas as letras. Com "reduzir movimento", só a cor muda.

### Post-its da inatividade (v7, referência guglieri.com/feed)

- Depois de 10 s sem nenhum gesto, post-its são colados na tela, um a cada
  1,6 s (até 6 no desktop, 4 no tablet, 3 no celular): "tarefas do dia" de uma
  psicóloga, com cabeçalho escrito à mão (Caveat), a mensagem em Georgia e uma
  data fictícia no canto de baixo. Papel amarelo, rosa, lilás ou menta, com um
  pedaço de fita.
- Ao primeiro movimento, todos se soltam e caem para fora da tela.
- Não recebem clique, não são lidos por leitores de tela, não aparecem com o
  menu aberto nem durante uma passagem. Textos em `components/Lembretes.tsx`.

### Favicon

- **v6 (atual):** o favicon é **o próprio arquivo enviado** (`favcon.png`, o arco creme), sem letra nem acréscimo. O M da v5 foi removido. O script só recorta a área transparente, centraliza e gera os tamanhos (`node scripts/gerar-favicon.mjs`).
- Arquivos: favicon.ico (16, 32, 48), PNG 16/32/192/512 transparentes; apple-touch-icon 180 e ícone *maskable* 512 com campo verde (iOS/Android recortam o ícone e preencheriam a transparência de preto); `site.webmanifest`. URLs com `?v=6` para furar o cache. No iOS/Android (ícones opacos) o arco fica sobre o verde da paleta.
- Observação: creme sobre a barra clara de abas do navegador tem pouco contraste (no tema escuro aparece bem). Foi mantido assim porque é o arquivo aprovado.

### Motion

Substituído na v5: ver **MOTION.md**.

## Ideia separada (não implementada): sazonalidade

A sazonalidade poderia mudar **o que se vê pelo portal** a cada estação, sem
mexer na estrutura do site. Só vale se vier com conteúdo sazonal de verdade no
Caderno.

## Pendências

- Confirmar a licença web da Gotham antes de publicá-la.
- Textos reais do Caderno (os atuais são rascunhos de demonstração).
- Favicon: o arco creme tem pouco contraste nas abas claras do navegador; se incomodar, pedir uma versão do arquivo com fundo.
- Confirmar título e acervo do pastel de Redon da capa (o arquivo não trazia a informação).
- v7: *Olhos fechados* (Redon, Orsay) em "Se fosse uma experiência" foi mantido por ser arquivo enviado por ela; é melancólico. Confirmar se fica.
- v7: revisar a versão em inglês e as mensagens dos post-its.


## Ícones e formas dos temas (dez/2026)

- **Ícones:** um só sistema, `src/components/Icone.tsx`: Feather Icons com traço 2,2, pontas e junções arredondadas, traçados exportados da seleção do Gabriel no Figma (arquivo Mindflow, página "portfolio", nós 640:2102–640:2130). Nenhuma seta em caractere de texto. A direção segue a função: → avança ou leva a outra página/seção, ← volta, ↓ desce na mesma página, ↗ sai do site; menu/fechar na folha do celular. Caixa de 1,2em com o texto (`.icone`), 0,4em entre texto e ícone (`.seta`, `.seta--antes`).
- **Formas dos Temas de atuação:** `src/components/FormaTema.tsx`. Coleção de seis formas (círculo, losango, quadrado, estrela, meia-lua, gota) na mesma caixa de 32, com a mesma luz (alto à esquerda), três tons de uma cor (luz, cor do site, sombra da cor), um brilho pequeno e sombra projetada tingida pela própria cor. Sem contorno. Tamanhos ajustados pelo peso visual, não pela área. Cores: lilás, amarelo, menta, rosa, amarelo, lilás (vizinhos nunca repetem). Referência de acabamento: Guaracava (volume, sombra delicada), sem copiar desenhos.

## Linguagem da capa e a travessia (dez/2026)

- **Chegada (lado visível):** clara e acolhedora. Rótulo "Psicóloga de orientação junguiana · CRP"; frase principal (escolhida por ela): "Para além do que sentimos, existe uma história que merece ser compreendida."; complemento: espaço de escuta e autoconhecimento + formato (online, PT/EN, qualquer lugar do mundo). Sem "superfície"/"superficial", sem jargão (individuação, arquétipos), sem promessa de transformação ou linguagem de coaching.
- **Depois da travessia (lado simbólico):** linguagem poética e autoral. Abre com "Cada história guarda mais de um sentido.", que responde à frase da chegada sem explicar a passagem.
- A nota sob "Atravessar para o outro lado" convida (sonhos, símbolos, arte, viagens e "um pouco da minha maneira de ver o mundo"), não descreve uma oposição entre raso e profundo.

## Rodada 6 (v9): sistema tipográfico, cores, botões e os dois lados

Esta seção **substitui** as tabelas de tipografia e de cores tipográficas acima
quando houver conflito. Tudo está centralizado em `src/styles/tokens.css`.

### Auditoria das fontes

| Família | Arquivos / origem | Pesos reais |
| --- | --- | --- |
| Gotham Condensed (H&Co) | `public/fonts/gotham/` (fora do git, licença) | Light 300, Book 400, Book Italic 400, Medium 500, Bold 700. **Não há SemiBold** nem Bold Italic. |
| Barlow Condensed (reserva online) | `next/font/google` | 300, 400, 500, 700 (+ itálicos): espelha a Gotham |
| Georgia | sistema | Regular, Bold, Italic, Bold Italic |
| Gelasio (reserva da Georgia) | `next/font/google`, sem preload | 400, 500, 700 (+ itálicos) |
| Caveat (post-its) | `next/font/google`, sem preload | 500, 700 |

- `@font-face` da Gotham: uma declaração por arquivo, sem duplicatas (`layout.tsx`).
- **`font-synthesis: none`** no `body`: o navegador não simula negrito nem
  itálico. Onde um estilo não existe (ex.: Gotham Bold Italic), o texto fica
  reto no peso real.
- Pesos viraram tokens: `--peso-light/book/medium/bold`.

### Escala (grade de 4 px)

Só estes tamanhos: **12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96, 120, 164**
(`--fs-*`). Saíram o 14 e o 18 (legendas, rótulos e corpo) e todos os
`clamp()` de tamanho de letra: cada papel muda **em degraus da própria escala**.

| Papel (`--t-*`) | ≥1280 | 1024–1279 | 640–1023 | <640 | Família / peso | Entrelinha | Tracking |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| display (nome, títulos de página) | **164** | 120 | 96 | 64 (56 ≤374) | Gotham Bold, caixa-alta | 1.0 | −0,01em |
| frase-manifesto, "Caderno" | 164 | 120 | 80 | 48 (40 ≤374) | Gotham Bold | 1.0 | −0,01em |
| h1 | 80 | 64 | 56 | 40 | Gotham Bold | 1.05 | −0,005em |
| h2 (títulos de seção) | 56 | 48 | 40 | 32 | Gotham Bold | 1.1 | 0 |
| h3 | 32 | 28 | 24 | 24 | Georgia | 1.25 | −0,01em |
| h4 (dados) | 24 | 24 | 20 | 20 | Georgia | 1.33 | −0,005em |
| numeral (anos, passos) | 56 | 48 | 40 | 32 | Gotham Light | 1.0 | −0,01em |
| chapéu | 24 | 24 | 24 | 24 | Gotham Bold, caixa-alta | 1.15 | +0,01em |
| lead | 24 | 24 | 20 | 20 | Georgia | 1.4 | natural |
| corpo | 20 | 20 | 16 | 16 | Georgia | 1.6 | natural |
| corpo-p (descrições) | 16 | 16 | 16 | 16 | Georgia | 1.5 | natural |
| legenda / metadado (`.ui`) | 16 | 16 | 16 | 16 | Gotham Book | 1.35 | +0,02em |
| rótulo (`.rotulo`) | 16 | 16 | 16 | 16 | Gotham Medium, caixa-alta | 1.25 | +0,08em |
| navegação, botão | 16 | 16 | 16 | 16 | Gotham Medium | 1.25 | +0,06em / +0,02em |
| micro (`.micro`, datas da ficha, selos) | 12 | 12 | 12 | 12 | Gotham Medium, caixa-alta | 1.35 | +0,08em |

- **160 → 164** no desktop largo (o nome e a frase-manifesto).
- O corpo **subiu** de 18 para 20 no desktop (não se reduziu texto importante);
  no tablet e no celular é 16. O 12 só aparece em metadados auxiliares.
- Entrelinhas sem unidade (`--lh-*`), acompanhando o tamanho em cada degrau.
- **Exceções documentadas:** a capitular do texto do Caderno (4em = 80/64);
  a lombada dos CDs (`calc(4.6 * var(--u))`, medida do objeto 3D em mm); a
  letra manuscrita dos post-its (Caveat 24/20, decorativa, `aria-hidden`).

### Cores tipográficas (5 papéis)

O **#1D1F18** virou o primário: nenhum texto é mais escuro (o #0C0D08 ficou
para traços e cursor). Aliases novos: `--tx-primario`, `--tx-auxiliar`,
`--tx-inverso` (além de `--tx-corpo`, `--tx-secundario`, `--tx-destaque`).

| Papel | Sobre creme | contraste | Sobre verde | contraste |
| --- | --- | ---: | --- | ---: |
| primário | #1D1F18 | 15,9 | #FEFAEE | 9,4 |
| corpo | #2A2C24 | 13,6 | #ECE7D5 | 7,9 |
| secundário | #45473E | 9,0 | #D3D9CA | 6,8 |
| auxiliar | #5C5E54 | 6,3 (5,6 no creme-2) | #B4C4B2 | 5,4 (4,7 no verde-2) |
| destaque | #084E32 verde | 9,4 | #F0CE5B amarelo | 6,4 |
| inverso | #FEFAEE (sobre verde) | 9,4 | #1D1F18 (sobre creme/rosa) | — |

Verificado por script em todas as páginas, 390 e 1440, nos dois lados: nenhum
texto abaixo de 4,5:1 (ou 3:1 para texto grande).

Lição: um alias definido no `:root` (`--tx-primario: var(--tx-titulo)`) é
resolvido ali e herdado pronto; toda superfície que troca a escala (`.campo`,
`.tema-escuro`, o rodapé simbólico) precisa redefinir os aliases também.

### Rodapé: o lado invertido (SUBSTITUÍDO na rodada 7: ver abaixo)

| Lado | Fundo da página | Rodapé |
| --- | --- | --- |
| Visível | creme | **verde** (escala escura) |
| Simbólico | verde | **creme** (escala clara; antes era preto) |

Hover do rodapé: campo rosa com texto primário nos dois lados. A régua usa
`--regua`; a amostra do botão de travessia tem a cor do lado de destino.

### Botões

- Um só componente (`.botao`) em todas as larguras: pílula, 48 px, contorno
  1,5 px, Gotham Medium 16, ícone Feather a 0,4em, hover = campo de destaque,
  clique = 98%, foco = anel de 2 px.
- **Corrigido:** a ação do portal ("Atravessar para o outro lado") era texto
  em chapéu 24 no desktop e ganhava um contorno de 2 px só no celular. Agora é
  um `.botao` igual aos outros nos dois tamanhos; o hover do portal inteiro
  acende o botão.
- A troca de idioma da folha do menu usava 20 px; agora usa os mesmos 16 da
  do cabeçalho, só mais alta (48).

### Os dois lados: duas linguagens

`components/Lado.tsx` (e `Palavras simbolico="…"`) põe as duas versões **dentro
do mesmo elemento**; o CSS mostra a do lado atual. Assim ids, `aria-labelledby`
e a hierarquia de títulos não se duplicam.

| | Visível | Simbólico |
| --- | --- | --- |
| Voz | clara, acolhedora, explica o que é a terapia e a abordagem | autoral, por imagens, mais poética |
| Títulos de página (h1) | o que a página é | desde a rodada 15 também mudam em Atendimento, Pesquisa, Contato e Intercâmbios (nome próprio e nome de seção não mudam) |
| Rótulos de abertura | o que é a página ("Atendimento · Psicoterapia online") | o ângulo do outro lado ("Atendimento · A clínica vista do outro lado"), em amarelo |
| Leads e títulos de seção | informativos | metafóricos |
| Destaque nos títulos grandes | peso Light, cor primária | peso Light, **cor de destaque** |
| Navegação | igual nos dois lados (orientação não muda de nome) | |
| Dados (formação, atendimento, contato, avisos de crise, créditos) | **idênticos** nos dois lados | |

Revisados: capa (já tinha as duas vozes), Sobre, Atendimento, Pesquisa,
Contato, Caderno, Destinos, Discos, Intercâmbios e o convite do rodapé.
Créditos e 404 ficaram com um texto só (informação legal/de orientação).

O lado escolhido fica em `sessionStorage` e é aplicado antes da pintura:
vale na navegação, na troca PT ⇄ EN e ao recarregar (testado).

### Acessibilidade (testado em 320, 360, 375, 390, 1024, 1280 e 1440)

- Sem rolagem lateral em nenhuma página, nos dois lados.
- **Espaçamento WCAG 1.4.12** (entrelinha 1,5, parágrafo 2×, letras 0,12em,
  palavras 0,16em): sem rolagem lateral nem texto cortado.
- **Texto a 200%** (tamanho da fonte do navegador): sem rolagem lateral.
  Para isso, margens e calhas passaram a **px** (estrutura não cresce com o
  texto), grades de uma coluna usam `minmax(0, 1fr)` e o `body` quebra
  palavras longas em vez de vazar (`overflow-wrap: break-word`).
- `npm run auditar` agora também acusa tamanhos de letra fora da escala.

## Rodada 7 (v10): Caderno, estante de CDs, post-its e consistência

### Rodapé acompanha o lado
O rodapé tem o mesmo fundo do lado em que a pessoa está: creme no visível,
verde no simbólico. Não há faixa de contraste; um fio de 1 px (`--linha`) e o
respiro de seção (`--secao`) separam o rodapé do conteúdo. A inversão da v9
saiu (`.rodape` sem `.tema-escuro`; `.tema-claro` continua disponível para
superfícies claras pontuais).

### Botões no celular
Medição em 10 rotas, nos dois lados, a 1440 e a 390 (com toque): canto,
contorno, peso, família, espaçamento entre letras, caixa e respiro lateral
são idênticos. Só a altura muda (40 → 44 px nos controles com ponteiro
grosso), como o briefing permite. Corrigido: os botões da página 404
esticavam até 128 px de altura (flex sem `align-items`).

### Etiquetas "psicologia, cultura, cotidiano"
A palavra "cotidiano" quebrava ao meio em TODAS as larguras: o recuo da
escada somado ao `max-width: 100%` prendia a etiqueta à largura da primeira,
e o `overflow-wrap: anywhere` cortava a palavra. Agora cada etiqueta é uma
palavra inteira (`white-space: nowrap`), os recuos são em em e o tamanho da
letra é o menor entre o pedido (40/32) e o que a coluna comporta
(`100cqi / --etiquetas-medida`, calculada no componente para cada idioma).
Conferido de 320 a 1920 e com o texto a 200 %: nenhuma palavra partida.

### Anotações do caderno (o "rascunho")
Os três lugares que dizem "rascunho" falam uma só língua editorial
(`.anotacao`): fio vertical na margem na cor de destaque, rótulo pequeno em
Gotham ("Nota do caderno") e o texto em Georgia itálica um tom abaixo do
corpo, como uma nota escrita à margem. Nos cartões, a palavra vira uma marca
tipográfica (`.marca-rascunho`: itálico com travessão), não uma pílula. Saiu
o bloco amarelo.

### A estante de CDs
Referências estudadas: o vídeo da Plasma (savee-g2j7Ke-.mp4, analisado
quadro a quadro sem alterar o arquivo), ssemenov.com/plasma.org e o Music
Playground da belinatti.com. Elas compartilham uma lógica: cada objeto gira
em torno do eixo vertical em função da sua distância do centro, passa de
perfil ao atravessar o meio e se sobrepõe ao vizinho; a fileira desliza com
aceleração e freada suaves. Aplicado às caixas de CD (nada de vinil):
- a escolhida fica de frente, avança e sobe; as outras formam dois leques
  girados a ~72°; à direita, as lombadas aparecem com a cor e o nome;
- a posição é um número contínuo: trocar de disco é deslizar a fileira, e as
  caixas giram continuamente ao passar pelo centro (não há troca de slide);
- perspectiva real, sombra de contato mais escura perto do centro, caixas ao
  fundo um tom abaixo, reflexo do acrílico que acompanha o giro;
- clique/toque numa caixa, arrastar a fileira, setas na tela e no teclado
  (← → Home End); a ficha entra junto (subida de 8 px);
- "reduzir movimento": troca imediata.

O disco: as fotos da face impressa dos CDs originais disponíveis na web são
de colecionadores e lojas, sem licença de uso; não há fotos dos discos nas
pastas da Malu (recursos/albuns tem só as capas). Seguindo o briefing ("prefiro
uma solução que preserve a caixa e não revele o disco"), o disco genérico
saiu e nenhum disco aparece. O componente aceita a foto verdadeira:
`disco: "<chave da imagem>"` em `content/discos.ts`, e o disco sai pela borda
direita da caixa escolhida.

### Post-its
Referência: guglieri.com/feed (composição em colunas com calhas justas,
peças que entram uma a uma e assentam com um desfoque que some).
- Letra: só Gotham Condensed. Cabeçalho em Medium 12 caixa-alta, mensagem em
  Book 20/24 (16/20 no celular), data em micro com um fio acima. A Georgia e
  a manuscrita (Caveat) saíram; a Caveat deixou de ser baixada.
- Composição: cada bilhete ocupa colunas da grade (2 de 12 a partir de 1280,
  3 de 12 abaixo, 3 de 8, 2 de 4), em lugares que alternam os lados; só o
  giro (1° a 4°) e um pequeno desvio vertical variam. O lado nunca passa da
  altura livre (celular deitado: no máximo 2 bilhetes).
- Papel: sombra em camadas (contato, ambiente e a ponta de baixo levantada).
- Entrada: o papel sobe 20 px, perde o desfoque e assenta; o texto entra
  depois. Os gatilhos continuam: 10 s sem gesto para aparecer, o primeiro
  movimento derruba todos.

## Rodada 8 (v10): grade global, alinhamento e ritmo vertical

### Grade
12 colunas (≥1024), 8 (640–1023), 4 (<640). Margem 32/32/24 (20 abaixo de
375), calha 24/20/16 (12 abaixo de 375), em px. Conteúdo até 1856 px
(`--largura-max` 1920 com as margens): acima disso a página centraliza.
Containers: `.grade` e `.envoltorio`. Sangria total só quando intencional.

### Medida de leitura pela grade
Os blocos de texto que são itens da grade não têm mais `max-width` em rem:
quem dá a medida é o número de colunas, para começarem e terminarem numa
linha de coluna. Vãos: 4 de 12 (≥1600), 5 de 12 (1024–1599), 6 de 8 (tablet),
4 de 4 (celular), o que mantém a linha entre ~55 e ~75 caracteres.

### Ritmo vertical
Tokens em degraus de 8 (sem `clamp()`/vw): `--secao`, `--secao-cab`,
`--bloco`, `--abertura`, `--ritmo-titulo`, `--ritmo-texto`, `--ritmo-midia`,
`--ritmo-cartoes` (quadro completo em tokens.css). Os espaçamentos soltos em
rem viraram `--space-*` (63 trocas). Saíram as margens negativas das
etiquetas.

### Overlay da grade (só em desenvolvimento)
`components/GradeDebug.tsx`: com `npm run dev`, Ctrl+Shift+G (ou `?grade` na
URL) mostra colunas, calhas e a caixa de margens. No `next build` o
componente devolve null e o código sai do pacote: o overlay não existe no
site publicado.

### Validação medida
Script de Playwright (no navegador, sem estimativa): 14 rotas × 16 larguras
(320, 360, 375, 390, 414, 430, 600, 768, 820, 900, 1024, 1280, 1366, 1440,
1600, 1920) × 2 lados. Mede cada item direto de `.grade` contra as linhas
de coluna (esquerda e direita), o primeiro bloco de cada item contra a borda
do item, o cabeçalho e o rodapé contra a margem, e o transbordo. Resultado:
26.208 medidas, nenhuma fora da linha. Mais a bateria da rodada 6
(transbordo, espaçamento de texto WCAG, texto a 200 %, contraste).

## Rodada 9 (v11) — botões, rodapé editorial e CDs em 3D

**Botões.** A diferença entre desktop e celular vinha do `corner-shape: superellipse(1.4)`: só o Chrome desenha esse canto; no Safari do iPhone (e no Firefox) a mesma regra caía no `border-radius: 999px` e virava uma pílula redonda. Agora não há `corner-shape` em lugar nenhum: o canto é um raio comum, medido sobre a superelipse do desktop (menor diferença de área: raio = 0,41 da altura). Tokens `--raio-botao` (48 → 20 px), `--raio-controle` (40 → 16 px; 44 no toque → 18 px) e `--raio-dentro` (campo interno do PT|EN e do Mesa|Lista). Todos os controles usam esses tokens; muda só a altura no toque.

**Rodapé.** Princípio do rodapé da obama.org ("Donate [imagem] Today"), com o componente `Frase` do site: uma frase em Gotham Condensed com uma imagem na altura das maiúsculas, um complemento em Georgia e os contatos. Visível: "Até a [foto de Milão] próxima conversa." + atendimento e convite a escrever. Simbólico: "O sonho [Redon, *Olhos fechados*] continua." + "Se alguma imagem ficou com você, escreva." No desktop a frase fica numa linha (a letra é o menor entre o display e o que cabe); no celular quebra. Linhas: só um fio de 1 px dentro da grade (margens e colunas), entre o encerramento e as informações; saíram a borda na largura da tela e a régua de 4 px. Respiro antes do rodapé: `--respiro-rodape` 240/192/160/128 (1,5 × seção). Fundo: o do lado atual (transparente).

**CDs — desktop/tablet (modo leque).** Estudo do Music Playground da Belinatti em funcionamento (WebGL): capas em pé numa fileira que se abre como um livro; à direita a FRENTE, à esquerda o VERSO (a capa gira continuamente ao atravessar o vão central, ≈ 90° no centro, ≈ 45° na primeira, ≈ 35° nas pontas); as de trás recuam e se afastam do centro; câmera acima; a fileira desliza com impulso ao arrastar; uma etiqueta "álbum · artista" acompanha o mouse; coleção circular. Reconstruído em CSS 3D (sem código nem imagens da referência).

**CDs — celular (modo anel).** Estudo quadro a quadro do vídeo `Downloads/6b141ea13c9caf4b5e1bcd49.mp4`: cartões em pé num anel sobre uma base redonda, vistos de cima (≈ 25°), cada um como um raio do círculo (de perfil na frente, de face nos lados); deslizar gira o anel; o escolhido sobe do anel à frente e à direita, vira de frente e cresce. Aqui com as 15 caixas (24° entre elas).

**A caixa.** Seis faces (frente, verso, duas bordas, topo, base), todas com `backface-visibility: hidden`: o volume aparece para os dois lados (antes só existia a lombada da direita, e a caixa ficava oca girando para a esquerda). Luz calculada por face a partir do giro. O verso é o encarte de trás na cor da capa, com título, artista, faixas conhecidas e ano na tipografia do site (não imita o encarte original). Sem `will-change` (com ele o Chrome não refaz a imagem na escala final e a capa ampliada fica borrada).

**O disco.** Continua sem aparecer: não há foto licenciada da face impressa desses CDs, e a pasta `recursos/albuns` só tem as capas. O campo `disco` em `content/discos.ts` recebe a foto quando ela existir.

## Rodada 10 (v12): a estante de CDs em 3D real

- **Motor:** Three.js 0.187 (`src/lib/estante3d.ts`, sem React), carregado só na página de discos (import dinâmico, ~147 KB gzip). Renderiza sob demanda: parado, não gasta GPU.
- **Objeto:** caixa de CD em mm reais (142 × 125 × 10), cantos arredondados, acrílico (clearcoat) com bandeja preta, dobradiça com frisos, encarte frontal = capa oficial, verso = encarte tipográfico (título, artista, faixas, ano em Gotham Cond), lombadas com texto. Sombras projetadas no chão.
- **Desktop (≥ 640):** composição do Music Playground da Belinatti: dois grupos em camadas, frente à direita, verso à esquerda, a capa da vez de perfil atravessa o vão; cada caixa recua em profundidade e tem pequena variação de ângulo. Etiqueta "Álbum · Artista" acompanha o mouse.
- **Celular (< 640):** anel do vídeo de referência: base redonda (cor por lado: `--base-anel`) com as caixas em pé; a caixa da vez sobe e encara a pessoa. Tocar nela (ou "Ver este disco") a traz para perto, grande; "Voltar à coleção" (ou Esc) devolve.
- **Discos:** geometria pronta (anel com furo, espessura, borda), mas só aparecem com foto verdadeira no campo `disco` de `content/discos.ts`. Hoje nenhuma; não há arte inventada.
- **Acessibilidade:** setas, Home/End, Enter/Esc; lista escondida de botões (aria-pressed) para leitor de tela; movimento reduzido = troca instantânea; sem WebGL = grade de capas clicáveis.

## Rodada 11 (v13): a estante refeita como objetos físicos

A v12 foi reprovada (fileira de capas, frentes de um lado e versos do outro, sem discos). Refeita do modelo à cena:

- **Artes da edição em CD**: para cada disco, digitalizações da MESMA edição (frente, verso com as duas lombadas, face do disco e, em 6 discos, a arte sob a bandeja), do Cover Art Archive / MusicBrainz. Fontes, edição escolhida e o que faltou em `src/content/cds.json`; arquivos em `public/img/cds/<disco>/`. Discogs só para conferência (as condições de uso não permitem republicar). Nada gerado ou inventado.
- **A caixa** (`src/lib/estante3d.ts`): jewel case 142 × 125 × 10,4 mm. Tampa e base de acrílico (corpo levíssimo + reflexo somado de um "estúdio" com réguas de luz laterais: de frente a capa fica legível, inclinada a caixa pega o brilho vertical), encarte de 120 mm por dentro da tampa, encarte de trás dobrado (verso no fundo, lombadas nas laterais, com a tipografia original), bandeja preta com cubo central (ou transparente com a arte da bandeja), pinos da dobradiça. A tampa abre na dobradiça.
- **O CD**: anel de 120 mm com furo de 15 mm, borda, face impressa (foto da mídia, recortada no círculo) e face de dados prateada iridescente. Proporção real (não vira vinil).
- **Desktop (leque)**: a linguagem da Belinatti, mas com as FRENTES visíveis dos dois lados (espelhados, nada de "versos de um lado"); cada caixa em pé, girada para fora, as de trás em camadas, o CD de cada uma em pé atrás dela saindo pelo lado de fora; vão no centro. Cinco caixas de cada lado, as outras entram ao folhear. Clicar traz a caixa para a frente a partir de onde ela está; o CD sai ao lado; arrastar gira a caixa; botões "Ver o verso", "Abrir a caixa", "Voltar à coleção".
- **Celular (anel)**: base redonda, caixas em pé como raios, a da vez sobe com o CD aparecendo por cima; tocar a traz para perto (mesmo modelo, mesmos botões, agora abaixo da cena).
- **Luz**: chave suave com sombra, preenchimento, recorte por trás, ambiente suave; no celular a chave vem do lado (a câmera alta espelharia a luz na capa).
- **Peso**: Three.js só nesta página; texturas de 768 px (verso 960), 3,8 MB no total, carregadas da escolhida para as vizinhas.

## Rodada 12 (v14): a fileira que anda, o voo e a caixa que toca

Pedido: tudo na horizontal, com as interações do Music Playground (Belinatti), a caixa abrindo como a do Silent Hill 2 no mesmo Playground e o CD como os da A24 (Ravi Klaassens). Estudados no Chrome; nenhum código ou imagem copiado.

- **Fileira**: os quinze discos numa linha só, andando da direita para a esquerda, sem fim, a ~1 caixa a cada 9 s (medido na referência). Quem cruza o centro passa de frente; dos lados as caixas abrem para fora (até 38°) e recuam um pouco, e o CD em pé atrás de cada uma aparece pelo lado de fora. Mouse sobre um disco: a fileira desacelera até parar, a caixa sobe e aparece a etiqueta "Álbum Artista". Dá para arrastar (com impulso) e usar as setas.
- **Voo**: clicar leva a caixa em arco até a esquerda (de frente, girando no caminho), as outras descem e somem; a ficha aparece (título, artista · gênero · ano, Tocar, Aleatório) e as faixas à direita. Abaixo de 1000 px a caixa fica no centro e a ficha vem embaixo. Clicar fora (ou ←, ou Esc) devolve a caixa ao seu lugar e a fileira volta.
- **Tocar**: clicar na caixa abre a tampa como um livro (172°, 0,6 s), a caixa diminui para caber e o CD gira na bandeja (0,45 volta/s, com aceleração e frenagem) enquanto toca. Clicar de novo: o disco para e a caixa fecha.
- **Áudio**: prévias de 30 s da Apple Music (iTunes Search API, loja US), tocadas direto dos servidores da Apple, com o link "Prévias: Apple Music"; ao fim de uma, passa para a próxima. Faixas e durações da edição digital (em `cds.json`).
- **CD (A24)**: impressão até 58,6 mm com grão de papel (relevo leve), aro de policarbonato transparente, borda com espessura, miolo transparente com o anel de empilhamento cinza e o furo; face de dados prateada.
- **Luz e sombra (Silent Hill 2)**: luz de estúdio suave e uma sombra macia sob cada objeto, que se alarga sob o livro aberto. O fundo continua o da página (claro no visível, verde no simbólico).

### Rodada 12b: CDs guardados, caixa refeita pelos modelos de referência
- Na fileira os CDs não aparecem: ficam guardados e só surgem quando a caixa abre.
- A tampa abre como a do Silent Hill 2: 0,5 s, rápida no começo e assentando devagar, até ficar plana (178°); a caixa diminui e se desloca junto.
- A caixa foi remodelada estudando no visualizador os modelos "Audio CD + Case" (MARCEL studios) e "PSONE Resident Evil 3 Nemesis" (Carlos H. dos Santos) do Sketchfab. Nenhum dos dois pode ser baixado (um é comercial, o outro tem licença editorial, todos os direitos reservados), então nada deles foi usado: o modelo é nosso, com os mesmos elementos: faixa de 15,5 mm junto da dobradiça com o plástico canelado aparecendo pela tampa, degrau cinza separando o encarte, encarte encostado à direita, friso claro do acrílico grosso em volta e as travas do encarte em cima e embaixo.

## Rodada 13 (dez/2026)

- **Menu no celular:** só navegação + idioma (rótulo pequeno à esquerda, pílula PT | EN de 48 px à direita). Redes e "Fechar" de texto saíram da folha; fecha pelo mesmo botão (ícone vira X), Esc devolve o foco ao botão. Abrir = recorte de cima para baixo (420 ms) + itens subindo 8 px com 30 ms entre eles; fechar = a volta, 260 ms. Com "reduzir movimento", só opacidade.
- **Cabeças de seção:** número e nome viraram uma identificação só (`.secao-cabeca__id`), 16 px entre eles no desktop e 12 px abaixo de 1024, pela linha de base. Corrigido o bug que deixava todo `.titulo.revelar` 24 px abaixo para sempre (faltava `transform: none` no `.visto`).
- **Rodapé:** `--respiro-rodape` 320/256/192/160 e um fio de 1 px dentro da grade no início do encerramento.
- **Imagem do encerramento:** sorteada por lado (`content/encerramentos.ts`, `lib/encerramento.ts`) só ao carregar a página e ao atravessar; nunca repete a anterior (localStorage); fade de 600 ms.
- **CDs:** fileira de borda a borda (sem overflow nem máscara), todas as caixas na mesma diagonal fixa (esquerda longe, direita perto); quatro níveis de transformação (trilho, objeto, tampa, CD). O palco do destaque é um elemento da grade medido pela cena: a borda esquerda da caixa (fechada ou aberta) cai na borda do título. Dobradiça com trava no início e assentar sem rebote; abrir/fechar a caixa é separado de tocar.
- **Player:** `lib/player.ts`. Sem token, toca as prévias de 30 s, sempre ditas como prévias. Com `NEXT_PUBLIC_APPLE_MUSIC_TOKEN` (token de desenvolvedor MusicKit) no build, aparece "conectar o Apple Music" e quem assina ouve as faixas completas.

## Rodada 14 (dez/2026)

- **Disco aberto sem player:** saíram anterior, próxima, aleatório, volume, progresso, "Nada tocando" e "Abrir a caixa". Ordem: caixa → título/artista/ano → faixas → origem do áudio ("Prévias de 30 s · Apple Music" + álbum completo), por último e discreta.
- **A caixa é o controle:** a mãozinha amarela (`--cursor-mao`) só sobre a caixa; clique (ou toque) abre, outro clique fecha. Fechar encerra a música na hora e zera a faixa ativa; reabrir não retoma nada. Clicar numa faixa toca (abre a caixa se estiver fechada); outra faixa substitui.
- **Dobradiça = Belinatti (Silent Hill 2), lida no código do Playground:** 1,5 s nos dois sentidos; abrir luta com a trava até t = 0,32 (4,5%, com tremor), salta até 32% e desacelera em cúbica; estalo de ±2° quando a trava solta; fechar em ease-in-out cúbico com o fim amaciado; inverter no meio remapeia o tempo.
- **Barras de rolagem:** nativas, pintadas com a cor do lado (trilho = texto 6% sobre o fundo, indicador = texto 40%); finas na lista de faixas e no índice de destinos (que deixou de esconder a barra).

## Rodada 15: a travessia em todas as páginas e o verso do cartão

A voz simbólica saiu das aberturas e entrou no corpo das páginas: temas, notas e passos do Atendimento, abordagem e ficha do Sobre, descrições da Pesquisa, especiais do Caderno. Os textos ficam em `src/content/vozes.ts` (PT e EN). Continua valendo: muda a linguagem, nunca a informação.

O cartão-postal do Contato mostra no verso os caminhos de contato com links reais (WhatsApp, Instagram, TikTok, LinkedIn). A animação de virar é a mesma; a face escondida fica inerte. Em cartão estreito (até 30rem) o verso mostra só os links.

**Estante no celular (< 640 px): o anel voltou.** As mesmas caixas físicas da fileira, em pé como raios de um círculo visto de cima (27°); a da vez sobe e vira de frente. Deslizar gira o anel, tocar traz o disco. Ao abrir, o olhar desce até a altura da caixa, então a luz e o ângulo do destaque são os do desktop. A partir de 640 px nada mudou. Constantes `RAIO`, `ESCOLHA` e `VISTA_ANEL` em `lib/estante3d.ts`.

## Rodada 16: no anel, o disco avança em vez de subir

Substitui o movimento do anel da rodada 15 (só < 640 px), refeito a partir do vídeo `6b141ea13c9caf4b5e1bcd49.mp4`.

- **Repouso:** as caixas ficam nos seus lugares sobre um prato oval. Nada anda sozinho; parada, a cena não desenha nada.
- **Escolha:** com o anel quieto, a da vez desliza para fora no próprio plano, vira de frente já livre das vizinhas e vem na direção da câmera. Aberta, segue até o palco; um véu da cor do fundo, num plano entre ela e o anel, apaga as outras, que não saem do lugar. A câmera não se move. A volta é o mesmo caminho, até o lugar exato.
- **Sem colisão:** uma caixa fora do lugar por vez, e o anel só gira com ela de volta. Medido em todos os 15 discos e em uso apressado: 10,8 mm de folga mínima, a mesma das caixas paradas.
- **Giro:** uma mola sem rebote, com o dedo e com as setas.
- **Fluidez:** peças pequenas fundidas (495 → cerca de 200 desenhos por quadro); arte enviada à placa de vídeo só com a cena parada; materiais do CD compilados antes de a caixa abrir (a parada de 317 ms sumiu).
- **Também no desktop:** a caixa desliza junto com a tampa, sem o degrau de quando a tampa cruzava a dobradiça.
- **Prova:** `NEXT_PUBLIC_PROVA=1 npm run build` expõe as poses em `window.__estante` para o roteiro que mede colisões. O build normal não inclui isso.

- **Atendimento, "A abordagem":** a seção perdeu a faixa de cor própria (verde no lado claro, rosa no verde). O fundo é sempre o da página, nos dois lados, como nas outras seções; o rosa continua só na passagem e nos estados de destaque.
