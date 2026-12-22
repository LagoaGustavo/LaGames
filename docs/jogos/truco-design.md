# Truco — Design do jogo

> **O que é este documento:** como o Truco Paulista se apresenta no LaGames: identidade, todas
> as telas passo a passo, efeitos, sons, acessibilidade e a arquitetura técnica (inclusive o que
> muda na sala compartilhada). O **porquê** das regras, das funcionalidades e do online justo
> está no [truco-estudo.md](truco-estudo.md). Este documento parte do estudo e **segue a seção
> 9.0 dele (as duas rodadas de decisões do dono), que vale sobre todo o resto**: só Paulista, só
> 4 jogadores em 2 duplas, partida única com revanche, sem bot, sem relógio, quem cai faz o jogo
> parar, sem sinais no app, sem conferência do baralho, sem chat nem falas prontas, com emojis e
> arremessos cômicos, identidade Boteco (sem copo nem bebida), mesa de **feltro verde ou
> madeira** à escolha de cada um, placar por cor de dupla, "segurar para ver" a mão, truco num
> toque firme, manilhas que dão um **"PA!" ao abrir a mão** (Naipe vivo, o padrão, ou Carta rara,
> na Config) e **espectador que vê a mão de todos**, com a mesa sempre mostrando quem está
> assistindo. As respostas do dono à rodada 1 do design (9.1) e às manilhas (9.2) já estão
> aplicadas em todas as seções.
>
> **A premissa:** o Truco do LaGames é para jogar **todos juntos no mesmo lugar**, cada um com o
> seu celular. Sinais, conversa e bronca em quem demora acontecem ao vivo, na mesa de verdade. O
> app cuida das cartas, das regras e da graça.
>
> Base: o estudo; três frentes de design (identidade, telas, técnica e efeitos) e um protótipo
> jogável da mesa, juntados aqui sem repetição. Protótipos em
> [prototipos/truco/](../../prototipos/truco/): a mesa em
> [mesa.html](../../prototipos/truco/mesa.html) (imagem estática em
> [mesa.svg](../../prototipos/truco/mesa.svg)), os tokens em
> [identidade-tokens.css](../../prototipos/truco/identidade-tokens.css) e os logos lado a lado em
> [logos-comparar.html](../../prototipos/truco/logos-comparar.html) (abrir pelo Vite, `npx vite`,
> em `/prototipos/truco/...`; aberto direto do disco no painel de prévia, as imagens não
> carregam). Logos em [truco-logos/](truco-logos/).
>
> **Construído na Fase 5** (etapas 1 a 12, conferidas em abas; estado e decisões do porte no
> Status do [plano](../fase-5-truco.md)), mas **ainda não ouvido nem jogado em celular real**:
> tempos e volumes são ponto de partida, a ajustar com 4 aparelhos juntos.
>
> Status: ✅ **aprovado pelo dono em 20/12/2026**, com as respostas da 9.1 aplicadas e o logo
> "Carimbo"; manilhas refeitas pelo dono em 21/12/2026 (9.2). As perguntas técnicas que restaram na seção 9 seguem a recomendação. Plano de
> construção: [fase-5-truco.md](../fase-5-truco.md).

---

## 1. Os 8 pilares

O Papelito é uma festa e o Sudoku é uma escrivaninha; o Truco é uma **mesa de boteco**. Todos os
pilares saem da mesma premissa: as pessoas estão juntas, e o app não pode roubar a mesa delas.
Se uma tela nova surgir, ela responde a eles.

1. **A mesa de verdade é o jogo.** O app cuida das cartas, das regras e da graça. Sinal ao
   parceiro, conversa, blefe falado e bronca em quem demora são ao vivo. Por isso não há chat,
   falas prontas, sinais pelo app, relógio de jogada nem gírias do app: só o vocabulário do jogo
   (Truco!, Seis!, Aceito, Corro, manilha, zap…).
2. **A mão é escondida; o grito é instantâneo.** Com todos lado a lado, as cartas só aparecem
   enquanto o dedo segura a tela, para o vizinho não espiar. Quem assiste vê a mão de todos
   (também segurando), e por isso a mesa **sempre mostra quem está assistindo**. Já o TRUCO! sai
   num toque firme (~0,15 s), porque a demora mata a intenção.
3. **As cartas são sagradas.** Nada cobre a mão, as cartas da mesa, a vira ou os botões de jogo:
   nem arremesso, nem emoji, nem aviso. Só o carimbo de um grito passa por cima, por ~1,2 s, no
   momento em que ninguém joga.
4. **Ninguém joga por você.** Sem bot e sem prazo: quem cai faz o jogo parar até voltar, ou até
   alguém da roda sentar no lugar. Toda troca de lugar é anunciada a todos.
5. **O grito é o pico, e soa como um só.** O carimbo bate em todos os celulares ao mesmo tempo,
   agendado pelo relógio do servidor: quatro aparelhos na mesma mesa fazem coro, não eco.
6. **Cor de dupla, nunca só cor.** Azul × laranja no placar, nos nomes e no anel da carta jogada,
   sempre com o nome das pessoas e uma forma (● e ◆), e com a sua dupla sempre embaixo e à
   esquerda no placar.
7. **Zoeira que não muda nada.** Tomate, chinelo e emojis cruzam a mesa por baixo das cartas,
   somem em até 2 s, têm intervalo mínimo e um botão de silêncio. Não contam ponto, não trocam a
   vez, não entram no resumo.
8. **Boteco sem poluir.** Feltro verde ou madeira (cada um escolhe a sua mesa), azulejo, lousa a
   giz e o carimbo de gravura nos gritos. Nenhum copo, garrafa ou bebida na tela.

**Uma distância de leitura só.** Como cada um tem o seu celular na mão, todas as telas são de
**MÃO** (30 a 40 cm). A ação principal fica embaixo, no alcance do polegar.

---

## 2. Identidade visual — direção "Boteco"

Uma mesa de boteco de bairro vista de cima: a **toalha de feltro verde** de mesa de jogo (ou, para
quem preferir, o tampo de madeira), parede de azulejo, uma lousa com o placar a giz, o baralho
creme e, quando alguém grita, um **carimbo de gravura** batendo na tela (o tempero do Cordel, só
nos picos). Sem copo nem bebida: o boteco está no feltro, no azulejo, na lousa e no carimbo.

![A mesa no protótipo, no feltro verde: "Sua vez" na primeira vaza, com um tomate no ar e o selo "1 assistindo"](../../prototipos/truco/mesa.svg)

### 2.1 Logo

Três propostas em SVG puro (letras desenhadas como formas, sem fonte nem imagem), geradas por
[gerar-logos.py](../../prototipos/truco/gerar-logos.py). Cada uma tem **símbolo** (ícone do
catálogo, 512×512 com cantos de 114, como os outros jogos) e **completo** (símbolo + nome, com um
`<rect id="fundo">` só de visualização).

| 1. "Carimbo" (recomendado) | 2. "Zap" | 3. "Lousa" |
|---|---|---|
| ![Carimbo](truco-logos/logo-1-carimbo-simbolo.svg) | ![Zap](truco-logos/logo-2-zap-simbolo.svg) | ![Lousa](truco-logos/logo-3-lousa-simbolo.svg) |
| [completo](truco-logos/logo-1-carimbo-completo.svg) | [completo](truco-logos/logo-2-zap-completo.svg) | [completo](truco-logos/logo-3-lousa-completo.svg) |

| Proposta | Ideia | Em 48 px | Prós | Contras |
|---|---|---|---|---|
| **1. Carimbo** | Fundo mostarda de letreiro; no meio, o **carimbo TRUCO** em tinta, borda áspera, torto, com traços de grito e respingos | A palavra ainda se lê; o bloco preto no amarelo salta no catálogo escuro e no claro | É o momento central do jogo, e é a mesma peça do TRUCO! na partida: o logo ensina o jogo. O mais diferente dos apps de truco, que usam cartas e feltro | Tem texto dentro do ícone; não mostra carta |
| **2. Zap** | Leque de três cartas na madeira: dois versos de azulejo e, na frente, o **4 de paus** brilhando | Lê-se "cartas" | Diz na hora que é jogo de baralho | O caminho mais comum dos apps de cartas; madeira escura some um pouco no catálogo escuro |
| **3. Lousa** | Lousa com moldura de madeira, um paus a giz e **riscos azuis × laranja** | Paus e riscos ainda se leem | O único que mostra as cores das duplas; calmo e autoral | Contrasta pouco com o catálogo escuro; não tem o barulho do truco |

**Recomendação: 1, "Carimbo"** (seção 9). O que as outras têm de bom não se perde: os riscos azul
× laranja da 3 viram o placar da partida (2.9). **Falta antes de virar ícone:** o `manifest.ts`
do Truco importa `logo-simbolo.svg` como `icone` (o campo já existe em `src/core/jogo.ts` e o
Papelito e o Sudoku já o usam) e atualiza a descrição e `jogadores` para `{ min: 4, max: 4 }`;
tirar o `<rect id="fundo">` do completo. Versão *maskable* não é preciso: ela só vale para o
ícone do app PWA, e o ícone de um jogo no catálogo já tem os cantos arredondados. Os 6 SVGs são
XML válido, têm `<title>`, não usam `<text>`, fonte nem imagem, têm `viewBox` de 512 com `rx` 114
e ids com prefixo próprio (não colidem), e foram vistos em 192, 96 e 48 px sobre o catálogo
escuro (`#14121F`) e sobre fundo claro.

### 2.2 O conceito: um boteco com 6 materiais

Como o "caderno" do Sudoku, cada coisa da tela é um material do boteco.

| Material | Cor | O que é no jogo |
|---|---|---|
| **Azulejo** (parede) | verde `#0F3B33`, rejunte `#174A40` | Fundo do lobby, dos menus e das bordas; o **verso das cartas** na mesa de madeira |
| **A mesa** (feltro ou madeira, 2.3) | feltro `#174B30` com borda de madeira `#6B4428`; madeira `#4E321D`, veios `#5E3E25` | Onde as cartas caem |
| **Lousa e giz** | lousa grafite `#262A29` (feltro) ou verde `#22302B` (madeira), giz `#F2F0E6` | Placar, avisos de vez, "Esperando…" |
| **Papel creme** | `#FFF8EC`, tinta `#1B1B1B` | A face das cartas e as folhas (regras, resumo) |
| **Letreiro mostarda** | `#F2BF2E` | Carimbo dos gritos, ouro das manilhas, logo |
| **Giz colorido** | azul `#7DB8FF`, laranja `#FFA552` | **As duplas**: placar, nomes, anel da carta jogada |

**Feltro ou madeira, e não a mesa de plástico amarela do estudo (6.2):** a carta creme sobre o
amarelo dá 1,6:1 (sobre o feltro, 9,5:1; sobre a madeira, 11,1:1) e o laranja de uma das duplas
some no amarelo. O feltro é a toalha da mesa de jogo (ideia do dono); a madeira é o bar da esquina
e também a mesa de casa e de quintal. O amarelo não sai: vira o **letreiro**, onde chama atenção
sem atrapalhar a leitura.

### 2.3 Estilo de mesa: feltro verde ou madeira (Config)

Decisão 2 da rodada 1 (9.1): **cada um escolhe a sua mesa**, na Config ([18]), só no próprio
celular. Não muda nada para os outros nem no jogo. **Padrão: feltro verde.** Sem estilo de
baralho: as cartas são as mesmas nas duas mesas.

| O que muda | **Feltro verde** (padrão) | **Madeira** |
|---|---|---|
| Mesa | Feltro `#174B30`, liso, com a borda escurecendo de leve; **borda de madeira** `#6B4428` de 6 px (a mesa de jogo), que separa o feltro do azulejo | Tampo `#4E321D` com veios `#5E3E25`, quina `#3A2414` de 3 px |
| Verso das cartas | **Vinho** `#6B1E2A` (o azulejo verde sumiria no feltro), mesma trama, filete creme e losango mostarda | **Azulejo** `#0F3B33` |
| Lousa do placar | **Grafite** `#262A29` (a lousa verde sumiria no feltro e no azulejo), moldura de madeira escura `#6B4428` | Lousa verde `#22302B`, moldura de **pinho** `#9A6B3F`, mais clara, para não sumir junto do tampo escuro |

- **O verde do feltro foi escurecido até as cores de dupla passarem como texto** sobre ele: o
  verde clássico de mesa de jogo (`#1C5A36`) dava azul 4,0:1 e laranja 4,2:1, abaixo dos 4,5:1
  que os nomes pedem. Em `#174B30`: azul **4,9:1**, laranja **5,2:1** (tabela em 2.5).
- **A textura do feltro só escurece** (um véu nas bordas), nunca clareia: o contraste no meio é o
  pior caso, e é ele que está na tabela.
- **O que não muda:** carta, mostarda, cores de dupla, azulejo da parede, carimbos e arremessos.
- **No código:** o feltro é o padrão do `.tc`; a classe `.tc-mesa-madeira` troca `--tc-mesa`,
  `--tc-mesa-textura`, `--tc-mesa-borda`, `--tc-verso`, `--tc-lousa` e `--tc-lousa-moldura` de uma
  vez (2.11). Os desenhos do verso e da lousa usam essas variáveis.
- **No protótipo:** o painel tem "Mesa: feltro verde / madeira".

### 2.4 Cores

| Token | Cor | Uso |
|---|---|---|
| `--tc-azulejo` | `#0F3B33` | Fundo; `theme-color` do celular durante o jogo |
| `--tc-mesa` | feltro `#174B30` · madeira `#4E321D` | A mesa (2.3) |
| `--tc-mesa-borda` | feltro `#6B4428` (6 px) · madeira `#3A2414` (3 px) | Borda da mesa |
| `--tc-mesa-veio` | `#5E3E25` | Veios, só na madeira (só textura) |
| `--tc-verso` | feltro `#6B1E2A` · madeira `#0F3B33` | Verso das cartas |
| `--tc-lousa` / `--tc-lousa-moldura` | feltro `#262A29` / `#6B4428` · madeira `#22302B` / `#9A6B3F` | Placar |
| `--tc-giz` | `#F2F0E6` | Texto sobre mesa, azulejo e lousa |
| `--tc-texto-suave` | `#C9BBA6` | Texto secundário sobre mesa e azulejo (feltro 5,3:1) |
| `--tc-giz-suave` | `#A9B5AE` | Rótulos na lousa ("Vale 3") |
| `--tc-carta` / `--tc-carta-borda` | `#FFF8EC` / `#D8CBB5` | Face e filete da carta, folhas |
| `--tc-tinta` / `--tc-tinta-suave` | `#1B1B1B` / `#6B5F52` | Índice e naipe preto; texto sobre creme e mostarda |
| `--tc-naipe-vermelho` | `#C62828` | Copas e ouros |
| `--tc-mostarda` | `#F2BF2E` | Carimbo, ouro das manilhas, losango do verso, logo |
| `--tc-azul` | `#7DB8FF` | **Dupla azul** |
| `--tc-laranja` | `#FFA552` | **Dupla laranja** |
| `--tc-azul-tinta` / `--tc-laranja-tinta` | `#1F5FAF` / `#A8490B` | Só para escrever o nome da dupla sobre papel creme |

### 2.5 As cores de dupla (decisão 16)

**Azul `#7DB8FF` × laranja `#FFA552`**, em tom de giz claro. Azul e laranja é o par que continua
separado nos três tipos de daltonismo, porque fica dos dois lados do eixo azul–amarelo que todos
enxergam.

- **Quem é de que cor:** a **azul é a dupla dos lugares 0 e 2**, a **laranja a dos lugares 1 e
  3**, **igual em todos os celulares**. Assim a turma diz "a azul virou" em voz alta e todo mundo
  entende. A dupla não escolhe a cor: duas cores fixas evitam pares ruins para daltônicos.
- **Os textos chamam a dupla pelos nomes**, nunca pela cor: "Ana e Bia levaram", escrito na cor
  da dupla. Funciona para daltônico e dispensa batizar as cores.
- **Forma de apoio:** **● bolinha para a azul, ◆ losango para a laranja**, desenhadas em SVG
  (nunca como caractere), ao lado do nome, no placar e nos marcadores das vazas.

**Contraste WCAG 2.x** (calculado por script; 3:1 basta para anel e marca, 4,5:1 para texto):

| Cor de dupla | **Feltro `#174B30`** | Madeira `#4E321D` | Lousa grafite `#262A29` | Lousa verde `#22302B` | Azulejo `#0F3B33` | Faixa de tinta `#1B1B1B` | Carta `#FFF8EC` |
|---|---|---|---|---|---|---|---|
| Azul `#7DB8FF` | **4,88** | **5,66** | 7,04 | 6,67 | 6,01 | 8,34 | 1,96 ✗ |
| Laranja `#FFA552` | **5,16** | **5,98** | 7,44 | 7,05 | 6,35 | 8,82 | 1,85 ✗ |
| Azul tinta `#1F5FAF` | 1,59 ✗ | 1,84 ✗ | — | — | — | — | **6,00** |
| Laranja tinta `#A8490B` | 1,74 ✗ | 2,02 ✗ | — | — | — | — | **5,49** |

Os outros pares no feltro: giz `#F2F0E6` 8,81 · texto suave `#C9BBA6` 5,34 · carta 9,54 ·
mostarda 5,88; giz suave `#A9B5AE` na lousa grafite 6,85. O verde clássico `#1C5A36` foi
descartado por dar azul 3,97 e laranja 4,19.

- Sobre as duas mesas, as duas lousas e o azulejo, azul e laranja passam **até como texto**
  (≥ 4,5:1; o pior caso é o azul no feltro, 4,88:1). O anel de 4 px precisa só de 3:1.
- **Sobre a carta não servem** (≈ 1,9:1): a cor da dupla **nunca entra na face da carta**. A
  "borda da carta jogada" é um **anel de 4 px por fora da carta**, assentado na mesa.
- **Feltro e daltonismo:** verde × laranja é o par que a deuteranopia confunde de matiz, mas aqui
  quem separa é a luminância (5,16:1), não o matiz; e a dupla nunca depende só da cor (regra 3).
  Conferir numa captura simulada do feltro com nomes e anéis laranja.

**Daltonismo** (simulação Machado 2009, severidade total; ΔE2000, abaixo de ~10 começa a
confundir):

| Par | Normal | Deuteranopia | Protanopia | Tritanopia |
|---|---|---|---|---|
| Azul × laranja (giz) | 46,8 | **53,4** | **49,6** | 65,2 |
| Azul tinta × laranja tinta | 46,1 | 54,6 | 50,7 | 58,8 |
| Laranja × naipe vermelho | 35,4 | 25,1 | 36,3 | 25,8 |
| **Laranja × mostarda** | 16,0 | **4,4 ✗** | 7,9 | 7,1 |
| Laranja tinta × naipe vermelho | 14,3 | **3,0 ✗** | 7,3 | 7,0 |

**Três regras que saem daí:**
1. **O mostarda nunca diz de quem é.** Carimbo e ouro das manilhas são mostarda e tinta; o nome de
   quem gritou vai numa **faixa de tinta** embaixo do carimbo, na cor da dupla. O anel de vez é
   de **giz branco**.
2. **Nada laranja perto do anel de dupla que não seja a dupla.** O fogo do zap do Naipe vivo e a
   gema do ovo usam vermelho, mostarda e creme, nunca o laranja (2.6 e 2.10); o zap da Carta rara
   nem tem fogo, e o bronze da pica-fumo dela (o único metal perto do laranja) só aparece vivo na
   mão, onde não há anel: na mesa é um bronze apagado. E **nada mostarda encostado no anel**: na
   carta da mesa o estado parado da manilha (2.6, nos dois estilos) fica **dentro** do contorno da
   carta, e o anel das manilhas ganha um **filete de tinta de 2 px por fora**, que separa do anel
   as chamas paradas do zap do Naipe vivo, as únicas que saem da carta (o halo mostarda colado num
   anel azul se confundiria com a dupla laranja na deuteranopia, ΔE 4,4). Conferido em 21/12/2026
   na página de conferência, com deuteranopia e protanopia simuladas: o anel do zap azul continua
   azul ao lado da carta laranja, e as chamas ficam separadas do anel pelo filete. Repetir na tela
   real.
3. **A cor nunca é a única pista.** Azul e laranja têm a mesma luminância (1,06:1): em escala de
   cinza são iguais. Por isso vêm sempre com o nome, a forma (● ◆) e a posição (a sua dupla
   embaixo na mesa e à esquerda no placar).

### 2.6 As cartas

**Baralho francês de 40 cartas** (sem 8, 9 e 10), proporção **5:7**, cantos de 8% da largura,
figuras próprias.

```
 Na mão (104 px de largura em 360 px)          Na mesa (64 px)
 ┌──────────────┐                              ┌────────┐
 │ 7            │ ← valor: 30% da largura      │ 7      │ ← valor 19 px
 │ ♥            │ ← naipe: 20%                 │ ♥      │
 │    ♥   ♥     │                              │   ♥    │
 │    ♥   ♥     │   miolo: pips clássicos      └────────┘
 │    ♥   ♥     │                              anel de 4 px na cor
 │      ♥       │                              da dupla, POR FORA
 └──────────────┘
```

- **Um índice só, no canto de cima à esquerda.** As cartas nunca aparecem de cabeça para baixo e,
  no leque, só o canto esquerdo fica visível. Sem índice repetido, ele pode ser bem maior: valor =
  **30% da largura**, naipe = **20%**.
- **Valores:** A, 2, 3, 4, 5, 6, 7, Q, J, K em formas grossas, desenhadas em SVG (a mesma forma em
  todo celular), com o 6 fechado e o 7 de barra reta.
- **Naipes** cheios, desenhados à mão: o paus com três bolas bem separadas (é o naipe do zap) e o
  ouros um pouco mais largo que alto.
- **Cores dos naipes:** tinta e vermelho. Sem opção de baralho de 4 cores (a Config ficou só com
  o que importa no meio do jogo, 9.1): os naipes já são desenhados grandes e com formas bem
  diferentes.
- **Figuras "gente do boteco"**, de meio corpo, sem espelhamento, chapadas, contorno de tinta de
  2 px e só 4 cores (tinta, creme, cor do naipe e mostarda). **3 desenhos × 4 variações de
  naipe** (muda a cor dos detalhes e o naipe que a pessoa segura):

  | Figura | Personagem | Detalhe |
  |---|---|---|
  | **J** | O **garçom**: pano no ombro, gravata-borboleta | Bandeja sempre com petisco, nunca bebida |
  | **Q** | A **sambista da roda**: lenço na cabeça, argola | Pandeiro na mão |
  | **K** | O **dono do bar**: bigode, avental, lápis atrás da orelha | Chapéu-coco com o naipe na fita |

  Nenhuma figura é caricatura de corpo, origem ou sotaque (estudo 6.5).
- **Verso:** segue o estilo de mesa (2.3): **vinho** `#6B1E2A` no feltro, **azulejo** `#0F3B33` na
  madeira; filete creme de 4 px (é ele que separa o verso da mesa: 9,5:1 no feltro, 11:1 na
  madeira), trama diagonal clara e um **losango mostarda** no meio.
- **Sombra** de papelão grosso sobre a mesa.
- **Mão escondida ("segurar para ver"):** as 3 cartas ficam de verso; enquanto o dedo segura,
  viram de frente (120 ms) num leque **sobreposto** (passo de 0,62× a largura: o índice único do
  canto esquerdo continua à vista) e voltam ao soltar (80 ms). Detalhes em [7].
- **Carta coberta** (2ª e 3ª vazas): pousa de verso, com o anel da dupla.

**Manilhas: o "PA!" ao abrir a mão, em dois estilos** (decisão 18 da 2ª rodada, no lugar do selo
simples; refeita pelo dono em 21/12/2026, 9.2: o brilho parado que crescia com a força saiu).
Quando a mão abre, cada manilha dá um "PA!" que cresce da pica-fumo ao zap. Cada um escolhe o
estilo na Config ([18], só no próprio celular):

- **Naipe vivo** (o padrão): cada manilha ganha vida com o elemento do próprio naipe.
- **Carta rara** (a opção): a sensação de tirar uma carta rara. A manilha salta do leque, lampeja
  e assenta com uma moldura de metal que sobe de raridade, com 1 a 4 brilhos sob o índice (a força
  pela quantidade, sem depender de cor). O código dela vem num pedaço à parte, carregado só por
  quem a escolhe (o app instalado já o guarda com o resto, 9 KB, para valer sem rede; revisão final).

| Manilha | Naipe vivo (padrão) | Carta rara (opção) | PA completo |
|---|---|---|---|
| **Pica-fumo** (♦ ouros) | O ouro reluz: pulinho, estrelinhas sobre os naipes, losangos de ouro saltando | **Bronze:** um fio e 1 brilho | 0,6 s |
| **Espadilha** (♠ espadas) | Uma lâmina de luz parte a carta na diagonal, faíscas de metal, brilho de aço; as vizinhas abrem espaço | **Prata:** dois fios, tachas e 2 brilhos; as vizinhas abrem espaço | 0,85 s |
| **Copas** (♥) | A carta bate como coração (tum-tum, duas vezes), ondas vermelhas e calor | **Ouro:** aro, cantoneiras e 3 brilhos; a mesa escurece e há raios atrás | 1,1 s |
| **Zap** (♣ paus) | **Explode:** clarão, onda de choque, tremor, vizinhas arremessadas, fogo e brasas em vermelho, mostarda e creme (**nunca laranja**) | **Lendária, sem fogo e sem brasa:** ouro vivo, diamantes, reflexo de prisma e 4 brilhos; treme, paira e bate na mesa (a mesa treme, corre uma onda, a coroa de raios estoura) | 1,4 s |

- **PA completo e curto:** o completo toca na 1ª vez que a mão abre em cada mão dada. Reabrir na
  mesma mão toca o curto (0,3 a 0,6 s), e numa mão nova volta o completo. Com 2 ou mais manilhas,
  o PA vai da mais fraca para a mais forte: no Naipe vivo, uma depois da outra; na Carta rara,
  sobrepostas. Só a mais forte vibra e, na Carta rara, só ela escurece a mesa e empurra as
  vizinhas. No máximo 30 partículas soltas na tela ao mesmo tempo.
- **Laço calmo:** depois do PA, enquanto o dedo segura, a manilha continua viva, sem nada piscar
  acima de 2 Hz. No Naipe vivo, a pica-fumo respira e uma estrelinha cintila a cada 0,8 s; na
  espadilha, um brilho de aço percorre a carta a cada 3,2 s; copas continua batendo (tum-tum a
  cada 1,6 s, uma onda por batida); no zap, o fogo lambe a borda e as brasas sobem. A manilha
  aberta fica também mais alta que as outras, 4, 8, 12 e 16 px (uma escada que se lê sem cor). Na
  Carta rara, um reflexo cruza a moldura, mais frequente a cada degrau (no zap, o de prisma), as
  faíscas cintilam, a moldura do copas e do zap pulsa devagar, e o reflexo do metal e uma leve
  inclinação seguem o dedo.
- **Estado parado:** com movimento reduzido (5.5) e onde não há PA. Nada salta, voa nem pisca, e
  as 4 continuam distintas. No Naipe vivo: estrelinhas (ouros), risco de luz e reflexo (espadas),
  ondas congeladas (copas), fogo parado e brasas (paus). Na Carta rara: a moldura de cada metal,
  os 1 a 4 brilhos e a aura e os raios parados; com movimento reduzido, a manilha só esmaece.
- **Na mesa (64 px):** a carta jogada mostra o estado parado do estilo **de quem olha**, todo
  **por dentro** do contorno da carta, com o anel da dupla e o filete de tinta de 2 px por fora
  (2.5, regra 2). No Naipe vivo, só as chamas paradas do zap saem, pela borda de cima, por cima do
  filete. Na Carta rara nada sai, e o bronze é apagado.
- **Quem vê o PA:** só o dono da mão, no próprio celular, enquanto segura. O parceiro na mão de
  onze ("Ver as de Bia", [11]) e o espectador ([15]) veem as manilhas no estado parado do próprio
  estilo, sem PA e sem vibração. Na mão de ferro as cartas ficam de costas, sem nada.
- **Nada com a mão escondida:** fechada, a mão é o verso, igual pixel a pixel com ou sem manilha.
  As camadas do efeito já ficam montadas e escondidas: abrir não cria nada, só mostra. Soltar no
  meio do PA apaga tudo na hora (partículas, animações, relógios), e a manilha volta na hora ao
  lugar (uma descida lenta entregaria a manilha).
- **Sem som:** o som contaria à mesa que você tem manilha.
- **Vibração crescente** (só Android): um padrão por força e estilo, mais longo e mais forte a
  cada degrau, só na manilha mais forte da mão (uma vibração por evento, 5.7). Segue o Som da
  Config (Desligado = sem vibração). Só vibra depois de um toque de verdade na página e para ao
  soltar.
- Na mão (carta aberta), cada manilha ganha também, dentro da carta embaixo, uma **faixa mostarda
  com o apelido** em letras de carimbo: **ZAP**, **COPAS**, **ESPADILHA**, **PICA-FUMO**. É a
  pista que não depende de efeito nem de cor. Na carta de 64 px da mesa a faixa some e fica o
  estado parado.
- **Cores:** no Naipe vivo, tinta, creme, mostarda, vermelho e aço, **nada laranja** (o anel da
  dupla laranja fica colado na carta jogada e as duas coisas não podem se misturar). Na Carta
  rara, os metais, creme e branco; o prisma fica só dentro da carta; o zap não tem vermelho nem
  nada que lembre fogo.
- **Desempenho:** só `transform` e `opacity` animam (também nas transições), sobre camadas já
  desenhadas, nunca `filter` nem `box-shadow` (5.3). Nada pisca acima de 2 Hz.

### 2.7 O carimbo dos gritos (o tempero do Cordel)

Todos os gritos usam a mesma peça: um **bloco de tinta com borda áspera de carimbo de gravura**,
letras recortadas, levemente torto, que **cai na tela com um tranco** (160 ms, de 140% para
100%), com um véu escuro atrás e o tremor da mesa.

| Grito | Bloco | Letras | Detalhe |
|---|---|---|---|
| **TRUCO!** | tinta, 80% da largura | creme | giro sorteado entre −8° e +8°; tremor de 6 px |
| **SEIS!** | tinta, 88% | creme | **bate por cima** do anterior, que fica meio apagado atrás |
| **NOVE!** | tinta, 94% | mostarda | dois carimbos empilhados atrás |
| **DOZE!** | tinta, sangra para fora da tela | mostarda com filete creme | 0°; tremor de 9 px; é o máximo |
| **ACEITO!** | creme com borda de tinta | tinta | o chip do valor sobe: "Vale 3" |
| **CORRO** / **CORREU** | contorno de tinta sobre **fundo creme apagado** (só o contorno não se lia na mesa escura; decisão do dono), **tinta falhada** (40%) | tinta | sem tremor e sem zoeira |
| **MÃO DE ONZE** / **MÃO DE FERRO** | faixa de tinta estreita no topo | creme | a luz da mesa cai; ferro em silêncio |

- **Embaixo de todo carimbo de grito, uma faixa de tinta com o nome de quem gritou**, em Nunito
  800, caixa alta, na **cor da dupla** (azul 8,3:1, laranja 8,8:1 sobre a tinta) e a forma (● ◆).
- **Textura de tinta falhada:** máscara SVG estática, gerada uma vez, **sem filtro em tempo
  real** (`feTurbulence` pesa em celular barato).
- **Sem "VIROU!"** (9.1): a lousa já mostra a virada, e a turma grita ao vivo.
- **Avisos de lugar** ("Edu entrou no lugar de Duda", **"Olha quem voltou: Duda!"**, aprovado na
  9.1, e "Edu está assistindo"): carimbo **pequeno** (40% da largura), creme com borda de tinta,
  no alto da mesa, 1,6 s, sem véu e sem tremor. É aviso, não pico.
- **"Esperando Duda…"**: sem carimbo; escrito a giz numa faixa no meio da mesa ([14]).

### 2.8 Tipografia

| Uso | Fonte | Peso | Tamanho |
|---|---|---|---|
| Interface, nomes, botões | **Nunito** (já no projeto) | 600–800 | nomes 16 px (700); nada abaixo de 14 px |
| Placar e avisos a giz | **Shantell Sans** (já no projeto) | 600–700 | número do placar 25 px na partida, 44 px no fim (seção 6), `tabular-nums` |
| Gritos e índices das cartas | **Desenhados em SVG**, no alfabeto "tipo de madeira" do logo | — | 2.6 e 2.7 |

**Nenhuma fonte nova.** As palavras dos carimbos são poucas e fixas: sai mais barato e mais
autoral desenhar as letras (o `gerar-logos.py` já tem T, R, U, C, O e !; faltam S, E, I, N, V,
D, Z, A, M, F, H, L, P). Plano B: **Alfa Slab One** (OFL, só o subset latino). O nome de quem
gritou é texto variável, em Nunito 800.

### 2.9 O placar por cor (decisão 16)

Uma **lousa pequena com moldura de madeira**, no canto de cima à esquerda, com uma coluna por
dupla e um risco de giz no meio. A lousa e a moldura seguem o estilo de mesa (2.3): grafite com
moldura escura no feltro, verde com moldura de pinho na madeira.

```
┌──────────── lousa ────────────┐
│ ● Ana·Bia     │  ◆ Caio·Duda  │  nomes curtos em Nunito 700, na cor da dupla
│   7  ||||\ || │    4  ||||    │  número grande (Shantell 25 px, seção 6) + riscos de giz
└───────────────────────────────┘
```

- **A sua dupla é sempre a coluna da esquerda** (e a de baixo na mesa), seja azul ou laranja.
  Para quem assiste, a azul fica à esquerda.
- **Número grande** na cor da dupla dá a conta; **riscos de giz** em grupos de 5 (quatro em pé e
  um cortando), até 12, dão o sentimento. Cada tento **risca na hora**, com o som de giz. Riscos
  em vez de feijões: cabem em 56 px de altura e combinam com a lousa.
- **Mão de onze:** o 11 de quem está nela ganha um **círculo de giz**.
- **Tocar na lousa** abre um balão por extenso: "Ana e Bia 7 · Caio e Duda 4".
- **Fim do jogo:** a lousa desce para o meio da tela, grande, com a dupla vencedora sublinhada a
  giz duas vezes.

### 2.10 Arremessos e emojis: o traço

- **Objetos desenhados por nós em SVG**, nunca o emoji do sistema (que muda de celular para
  celular): **tomate, ovo, flor, chinelo, beijo**. Mesmo estilo das figuras: chapados, contorno de
  tinta de 2 px, no máximo 3 cores cada. Os **6 emojis sem alvo** (rindo, susto, fogo, olhos,
  palmas, chorando) também são carinhas desenhadas, em cor neutra.
- **Não usam as cores de dupla nem o mostarda**, para não parecerem jogada: a gema do ovo é um
  amarelo-claro cremoso (`#FFE9A8`, com contorno de tinta), não o mostarda do letreiro (o
  protótipo ainda usa um amarelo mais forte). **Nada de bebida entre os arremessos.**

### 2.11 Tokens

Prontos em [identidade-tokens.css](../../prototipos/truco/identidade-tokens.css), que vira o
começo de `src/games/truco/truco.css`.

- **Sem claro/escuro:** as duas mesas já são escuras o bastante para jogar no escuro.
  `color-scheme: dark` para os controles nativos. O que muda é só o **estilo de mesa**:
  `.tc-mesa-madeira` no contêiner troca mesa, verso e lousa (2.3); sem a classe, feltro.
- **Contêiner `.tc`** tomando a tela inteira, como o `.pp` do Papelito e o `.sd` do Sudoku. Ao
  entrar, o `theme-color` passa a `#0F3B33` e volta ao sair.
- **Dupla:** `.tc-dupla-azul` / `.tc-dupla-laranja` trocam só `--tc-cor` e `--tc-cor-tinta`.
  Todo componente de dupla usa essas duas variáveis e mais nada.
- **Texturas só com CSS** (`--tc-mesa-textura`): azulejo com dois `linear-gradient` de 1 px a
  cada 32 px; feltro com um `radial-gradient` que só escurece a borda; veios da madeira com
  `repeating-linear-gradient`. Nenhuma imagem de textura.

---

## 3. Mapa das telas

```
Catálogo LaGames ──("Voltar para a sala 4821 como Duda")─────────────┐
   ├─ Truco ──→ [1] Seu nome → Criar sala ──┐                        │
   └─ Entrar em sala ─→ código ─→ Seu nome ─┤                        │
                                            ▼                        │
                        [2] LOBBY "Arrumando a mesa" ◀───────────────┘
                     (4 lugares, duplas, quem assiste, de próximo)
                       │   ├─ [3] Regras desta mesa
                       │   └─ [4] Como jogar
                       │ Começar (anfitrião; só com os 4 sentados e presentes)
                       ▼
        ┌──→ [5] Dando as cartas (vira, quem é o mão)
        │          ▼               (ou a abertura de [11] Mão de onze / [12] Mão de ferro)
        │    [6] A MESA  ◀────────────────────────────────────────┐
        │     │  [7] A mão: segurar para ver e jogar              │
        │     │  [8] Truco: pedir e responder (3-6-9-12)          │
        │     │  [9] Fim de vaza e empates ───────────────────────┘ (próxima vaza)
        │     ▼
        └── [10] Fim de mão ── (ninguém chegou a 12)
                    │ alguém chegou a 12
                    ▼
             [13] Fim da partida ──→ Revanche (→ [5]) · Mudar a mesa (→ [2])

   Em qualquer momento da partida:
     [14] Queda e retorno ("Esperando Duda…", "Sentar no lugar de Duda", anúncios)
     [16] Emojis e arremessos (tocar num jogador)
     [17] Menu da mesa (⋮ ou "voltar") → [18] Config (mesa, mão sem segurar, som) · [3] Regras
          · [4] Como jogar · [19] Sair
   Quem não está sentado vê tudo isso como [15] Espectador, com a mão de todos (e pode ficar
   "de próximo"). A mesa mostra sempre "👀 N assistindo".
```

---

## 4. Passo a passo, tela por tela

**Nomes de exemplo:** Ana (lugar 0) e Bia (lugar 2) são a **dupla azul ●**; Caio (lugar 1) e
Duda (lugar 3) são a **dupla laranja ◆**; Edu é o 5º celular, assistindo. Salvo aviso, os
desenhos são **o celular da Ana**.

**Regras que valem para todas as telas**

1. **As cartas são sagradas** (pilar 3). Só os carimbos dos gritos passam por cima, por ~1,2 s.
2. **Nunca um toque só para o que não se desfaz.** Jogar carta é um gesto (segurar, escolher,
   subir, soltar). Gritar, responder e decidir a mão de onze é um **toque firme**: o botão enche
   um anel em **~0,15 s** e só então vale; um roçar mais curto é ignorado.
3. **Sem relógio.** Nenhuma tela conta tempo. O que anda sozinho são as transições curtas (fim de
   vaza, fim de mão, dar as cartas), de 1 a 3 s.
4. **A sua dupla está sempre embaixo e em frente:** você embaixo, o parceiro em cima, os
   adversários dos lados. A ordem da vez segue a mesa física, no sentido anti-horário (você → à
   sua direita → em frente → à sua esquerda).
5. **O que é de todos aparece em todos ao mesmo tempo** (carimbos, cartas na mesa, placar,
   arremessos, avisos de queda). O que é de cada um (a mão, os botões de resposta) só aparece em
   quem pode usar.
6. **Lados fixos:** o TRUCO e a área "Coberta" ficam à direita, o 😀 à esquerda, para todo mundo
   (sem opção de canhoto: a mão já abre onde o dedo encosta, [7], e a Config ficou só com o que
   importa no meio do jogo, 9.1).
7. **Só o vocabulário do jogo** nos textos de jogo; os avisos do app são frases simples e
   neutras, sem gíria.
8. **Quem assiste está sempre à vista.** Toda tela da partida mostra o selo **"👀 N assistindo"**
   ([6]); quem assiste vê a mão de todos ([15]), e o selo é o que deixa um aparelho a mais à vista
   da roda.

Para cada tela: **objetivo**, **quem vê**, **layout**, **interação**, **estados e textos** e o
"voltar" do celular (tabela completa em 4.20).

---

### [1] Entrar no Truco (a sala do LaGames, como está)

- **Objetivo:** do catálogo à mesa em 3 toques, sem nada novo para aprender.
- **Não é tela nova:** é o fluxo de sala que já existe (Fase 1 e `AbrirJogo.tsx`). O Truco só tem
  o modo "vários celulares", então tocar no card vai direto para o "Seu nome".
  - **Quem cria:** Catálogo → **Truco** → "Seu nome" → **Criar sala** → [2] com o código.
  - **Quem entra:** Catálogo → **Entrar em sala** → código → "Seu nome" → [2].
  - **Quem volta** (fechou o app, acabou a bateria): o catálogo mostra **"Voltar para a sala 4821
    como Duda"**; um toque e cai na mesa, no mesmo lugar (ou como espectadora, se alguém sentou
    no lugar; [14]).
- **Card no catálogo:** **"4 jogadores"**. Descrição: "Blefe, truco e seis! Em duplas, todos na
  mesma mesa."
- **Quem entra com a partida andando** não recebe cartas: cai em [15].

---

### [2] Lobby ("Arrumando a mesa")

- **Objetivo:** sentar as pessoas como elas estão sentadas na mesa de verdade e começar.
- **Quem vê:** todos na sala. O **anfitrião** (quem criou; se ficar fora da sala por mais de
  15 s, o próximo presente, [19]) mexe em tudo; os outros podem **sentar num lugar vazio**, **levantar** do próprio lugar e **ficar de
  próximo**.

```
┌───────────────────────────────────┐
│ ←   Truco · sala 4821        ⋮    │  ⋮ = Config, Como jogar
│   Código  4 8 2 1     [Copiar]    │  grande, para ler em voz alta
│   Sentem-se como na mesa:         │
│   parceiro em frente.             │
│            ┌────────┐             │
│            │ ● Bia  │             │  lugar em frente ao seu
│  ┌───────┐ └────────┘ ┌────────┐  │
│  │◆ Duda │   MESA     │ ◆ Caio │  │  mini-mesa vista de cima,
│  └───────┘ ┌────────┐ └────────┘  │  girada: você sempre embaixo
│            │ ● Ana  │             │
│            │ (você) │             │
│            └────────┘             │
│   ● Ana e Bia   ×   ◆ Caio e Duda │  as duplas, nas cores
│        [ Sortear duplas ]         │  só anfitrião, com 4 sentados
│   👀 Assistindo: Edu, Fabi        │
│   Quem assiste vê as mãos  [✓]    │  só o anfitrião mexe; os outros leem
│   De próximo: Edu                 │  fila: revanche e lugar vago
│   Regras desta mesa ›             │  → [3]
│ ┌───────────────────────────────┐ │
│ │          Começar              │ │  só anfitrião
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

- **A mini-mesa** mostra os 4 lugares como na mesa real, **girada para cada um ficar embaixo**
  (no celular do Caio, o Caio está embaixo e a Duda em cima). Combinar a mini-mesa com as
  cadeiras faz a ordem da vez bater com a mesa e evita o "ué, não era a minha vez?".
- **Sentar e levantar:**
  - qualquer um toca num **lugar vazio** ("Sentar aqui"); tocar no **próprio lugar** mostra
    **Levantar** (vai para Assistindo);
  - **a fila tem vez no lugar vago:** quando um lugar fica vazio, ele aparece **em destaque só
    no celular do 1º de próximo presente** ("Edu, sente aqui"), e os outros veem "Vez de Edu
    sentar". Ninguém é impedido: qualquer um ainda pode tocar e sentar (é a mesa que combina);
  - o **anfitrião** toca no nome de alguém e depois num lugar (vazio ou ocupado) para mover ou
    trocar, ou escolhe **Assistir** para tirar da mesa;
  - **Sortear duplas** (só com 4 sentados) embaralha quem é parceiro de quem, mantendo as 4
    pessoas; as plaquinhas trocam de lugar com um giro curto e o som de embaralhar. Dá para
    sortear de novo à vontade.
- **Quem assiste vê as mãos** (decisão 10b, 9.1): **ligado** por padrão. Só o anfitrião troca
  (aqui e no menu da mesa, [17], a qualquer momento, valendo na hora); para os outros é uma linha
  de leitura: "Quem assiste vê as mãos" / "Quem assiste não vê as mãos". Ao trocar, aviso pequeno
  em todos: "Ana desligou a visão das mãos para quem assiste." (ou "ligou"). É a saída para
  quando alguém da mesa desconfia de um aparelho a mais.
- **De próximo:** quem está assistindo toca **Ficar de próximo** e entra na fila (de novo para
  sair). A fila aparece aqui e no fim da partida; dá a vez no lugar vago (aqui), na revanche
  ([13]) e no lugar de quem caiu ([14]). Quem está fora da sala aparece **apagado** na fila e é
  pulado até voltar.
- **Começar** (só o anfitrião vê ativo):

  | Situação | Botão | Linha embaixo |
  |---|---|---|
  | 4 sentados e presentes | **Começar** ativo | — |
  | Menos de 4 sentados | apagado | "Falta 1 pessoa na mesa." / "Faltam 2 pessoas na mesa." |
  | Alguém sentado está fora há menos de 15 s | apagado | "Esperando Duda…" |
  | Alguém sentado está fora da sala há 15 s ou mais | apagado | "Duda está fora da sala. Espere a pessoa voltar ou tire do lugar." |
  | Só você na sala | apagado | "Só você aqui. Passe o código 4821 para a turma." |

  Quem não é anfitrião vê: **"Ana começa a partida quando a mesa estiver pronta."**
- **Efeitos:** sentar faz um "toc" de cadeira; as plaquinhas entram com um pulinho; ao começar, a
  mini-mesa cresce até virar a mesa de [5].

---

### [3] Regras desta mesa

- **Objetivo:** encerrar a briga "na minha casa é diferente" antes de começar.
- **Quem vê:** todos, pelo lobby e pelo menu da mesa. Só leitura: a mesa não tem regras da casa
  na v1.
- **Texto exato** (uma folha creme que rola):

  > **Truco Paulista** · Regras da Federação Paulista de Truco
  >
  > **Cartas:** baralho de 40 (sem 8, 9, 10 e coringas). Da mais forte para a mais fraca:
  > 3, 2, A, K, J, Q, 7, 6, 5, 4. Fora as manilhas, o naipe não importa.
  >
  > **Manilhas:** a carta virada (a vira) diz quais são: as do posto seguinte. Vira J, manilhas
  > K. Vira 3, manilhas 4. Entre elas: ♣ Zap > ♥ Copas > ♠ Espadilha > ♦ Pica-fumo.
  >
  > **Mão:** 3 cartas, 3 vazas. Leva quem ganhar 2. A mão vale 1 tento.
  >
  > **Empates (melou; em algumas mesas, "cangou"):** empatou a 1ª, leva quem ganhar a 2ª. Empatou a 2ª ou a 3ª, leva quem
  > ganhou a 1ª. Empatou a 1ª e a 2ª, leva quem ganhar a 3ª. Empatou as três, ninguém marca.
  >
  > **Truco:** só na sua vez, antes de jogar. Vale 3. A outra dupla aceita, corre (você leva 1)
  > ou pede seis. Depois vêm nove e doze. Correr do seis dá 3; do nove, 6; do doze, 9.
  > O app não oferece o pedido que já não muda nada no placar.
  >
  > **Carta coberta:** só na 2ª e na 3ª vaza. Ela não ganha a vaza.
  >
  > **Mão de onze:** a dupla com 11 vê as cartas do parceiro e escolhe jogar (vale 3) ou correr
  > (a outra dupla leva 1). Ninguém pede truco.
  >
  > **Mão de ferro:** 11 a 11. Ninguém vê as próprias cartas: cada um escolhe uma carta virada.
  > Quem levar a mão leva o jogo. Se empatar tudo, dá de novo.
  >
  > **Fim:** 12 tentos. Uma partida; no fim, revanche se quiserem.
  >
  > **Quem assiste:** vê a mão de todos (menos na mão de ferro, em que ninguém vê). *(Ou, se o
  > anfitrião desligou: "não vê as mãos, só a mesa".)* A mesa mostra sempre quem está assistindo.
  >
  > **Nesta mesa não tem:** sinais pelo app (os sinais são na mesa mesmo), relógio, espiar o
  > parceiro antes de responder ao truco.
  >
  > *(Revisão final: saiu "guardar o seis". A dupla que aceitou pode pedir SEIS depois, na sua vez
  > ([8], 7.3), que é o "guardar" do Pagat; o texto contradizia o jogo.)*

---

### [4] Como jogar (tutorial curto)

- **Quando aparece:** sozinho **uma vez**, na primeira vez que o aparelho entra num lobby de
  Truco (cartão por cima do lobby, com **Pular**); e quando pedem, no ⋮ do lobby e no menu da
  mesa. Nunca no meio de uma mão sem ser pedido.
- **Layout:** um cartão por vez, desenho animado em cima e 2 linhas embaixo; pontinhos de
  página; **Próximo** e **Pular**; no último, **Entendi**.
- **Os 4 cartões:**
  1. **Ganhe 2 de 3.** Três cartas caem, a maior acende. "Cada um joga uma carta. A mais forte
     leva a vaza. Quem levar 2 vazas leva a mão. A partida vai a 12."
  2. **A vira manda.** A vira gira e as 4 manilhas sobem, da pica-fumo ao zap, cada uma com o
     seu efeito parado (no estilo da Config, 2.6). "A carta virada diz quais são as manilhas, as
     mais fortes. Muda toda mão."
  3. **Segure para ver, suba para jogar.** Um dedo segura, as cartas aparecem; desliza e sobe uma
     carta. "Sua mão fica escondida. Segure para ver; sem soltar, suba a carta até a mesa."
  4. **Grite TRUCO!** O anel enche, o carimbo bate. "Toque firme no TRUCO para a mão valer 3. Os
     outros aceitam, correm ou pedem seis."
- **Embaixo do último cartão**, uma linha: "Usa leitor de tela ou não consegue segurar a tela?
  Ligue "Mostrar a mão sem segurar" na Config." (a web não detecta leitor de tela; seção 6).
- **Voltar do celular:** o mesmo que Pular.

---

### [5] Dando as cartas

- **Objetivo:** mostrar em 1–2 s quem é o mão e qual é a vira, e já deixar jogar.
- **Quem vê:** todos (espectadores também).
- **Em ordem (≈1,5 s; com movimento reduzido, ≈0,5 s):**
  1. O baralho aparece em frente a quem dá (o jogador à esquerda do mão, o último a jogar, como
     na mesa), com o som de embaralhar.
  2. As cartas voam uma a uma, de costas, 3 para cada lugar.
  3. A **vira** sai do monte e gira, de face para cima. Ao lado acende o chip **"Manilha: K"**.
  4. O selo **MÃO** aparece no avatar de quem abre a primeira vaza.
- **Primeira mão da partida:** o mão é sorteado; carimbo pequeno "Caio é o mão" por 1 s. Nas
  seguintes, o mão gira no sentido anti-horário, sem carimbo.
- **Na sua mão:** as cartas chegam **de costas** e ficam de costas ([7]).
- **Quando o placar pede:** em vez desta sequência, entra a abertura de [11] ou [12].

---

### [6] A mesa (celular em pé)

- **Objetivo:** ler tudo de relance: placar, quanto vale, de quem é a vez, o que já saiu.
- **Como é de verdade:** [mesa.svg](../../prototipos/truco/mesa.svg) (imagem no começo da seção 2)
  e [mesa.html](../../prototipos/truco/mesa.html), jogável.

**360 × 780** (celular comum; desenho comprimido)

```
┌───────────────────────────────────┐
│┌──────────────────┐ ┌──────┐   ⋮  │  56 px: lousa · valor · menu
││● Ana·Bia │◆ Caio·│ │Vale 1│      │  sua dupla à esquerda
││  7 ||||\  │ Duda 4│ └──────┘      │
│└──────────────────┘ ( 👀 1 assist.)│  selo de quem assiste, sempre à vista
│              ( Bia ●)             │  parceiro em cima
│               ▯ ▯ ▯               │  costas das cartas que restam
│ (◆ Duda)                 (◆ Caio) │  adversários, um de cada lado
│  ▯ ▯       ┌──┐  ┌──┐    ▯ ▯ MÃO  │
│            │ 7│  │K │ ← da Bia    │  cartas jogadas em cruz, anel
│  ┌───┐     └──┘  └──┘             │  de 4 px na cor da dupla, por fora
│  │ J │ vira    ┌──┐               │
│  └───┘         │ 5│ ← do Caio     │
│ Manilha: K     └──┘               │
│ vazas: ● = ·                      │  marcadores das 3 vazas
│          ─ Vez de Duda ─          │  aviso discreto da vez
│   ┌────┐ ┌────┐ ┌────┐            │
│   │▒▒▒▒│ │▒▒▒▒│ │▒▒▒▒│            │  SUA MÃO, de costas ([7])
│   └────┘ └────┘ └────┘            │
│        Segure para ver            │
│ ( 😀 )       (Ana ●)   ( TRUCO! ) │  barra do polegar (72 px)
└───────────────────────────────────┘
```

**320 × 600** (celular pequeno): as mesmas peças, mais apertadas.

```
┌──────────────────────────────┐
│● 7  ◆ 4    Vale 1  👀1   ⋮   │  44 px: lousa só com forma e número; selo curto
│           ( Bia )            │  avatar 40 px; alvo = a plaquinha toda
│( Duda )            ( Caio )  │
│        ┌──┐ ┌──┐             │
│ ┌──┐   │ 7│ │K │             │
│ │J │   └──┘ └──┘   ● = ·     │  vira menor (48 px de largura)
│ └──┘ Manilha K  ┌──┐         │
│                 │ 5│         │
│      ─ Vez de Duda ─         │
│  ┌───┐ ┌───┐ ┌───┐           │  cartas da mão ~84 × 118 px
│  └───┘ └───┘ └───┘           │
│ (😀)  Segure para ver (TRUCO)│  barra de 64 px
└──────────────────────────────┘
```

- **Orçamento de altura:** em 360 × 780, lousa 56 · parceiro 72 · mesa ~330 · linha da vez 28 ·
  mão ~200 · barra 72. Em 320 × 600: 44 · 56 · ~230 · 24 · ~160 · 64. Alvos de toque nunca abaixo
  de 44 px: onde o desenho é menor, uma caixa invisível completa os 44 px.
- **Teto da mão aberta:** o leque aberto ([7]) **nunca passa da borda de baixo das cartas da
  mesa**: a pessoa compara a mão com o que já saiu. Se não couber (320 × 600, mesa de ~230 px),
  enquanto a mão está aberta as cartas da vaza aparecem **em miniatura na linha da vez** (forma da
  dupla + índice), e o leque pode descer sobre o polegar: o índice fica no canto de cima, o dedo
  tapa só a parte de baixo.
- **Mesa:** feltro verde ou madeira, conforme a Config de cada um (2.3); o desenho é o mesmo.
- **Lousa** (2.9): a sua dupla à esquerda; em 320 px, só forma, cor e número.
- **Valor da mão:** chip **"Vale 1"** apagado no começo; com truco aceito vira **"Vale 3"**, 6, 9,
  12, **na cor de quem pediu por último**, com um pulso ao mudar. Na mão de onze: **"Mão de onze
  · vale 3"**; na de ferro: **"Mão de ferro"**.
- **Avatares (plaquinhas):** círculo com a inicial, anel na cor da dupla, **nome curto** (a regra
  única de `textos.ts`: a primeira palavra, no máximo 8 caracteres **contando as reticências**,
  decisão do dono: "Maximiliano" → "Maximil…"; 6 em 320 px) e
  forma embaixo; a sua plaquinha fica no meio da barra do polegar. **A plaquinha inteira** (avatar,
  nome e costas das cartas) é o alvo de toque do arremesso, com pelo menos 44 px. Embaixo dos outros, as costas das cartas que
  ainda têm. Quem está fora da sala fica esmaecido, com "fora" ([14]).
- **De quem é a vez (sem relógio):** o avatar da vez ganha um **anel de giz branco que respira**
  devagar, e a linha **"Vez de Duda"** aparece entre a mesa e a mão. Na sua vez, a linha vira
  **"Sua vez"** em destaque, as costas da mão ganham um brilho suave, toca um "toc" de madeira e,
  no Android, uma vibração curta. Durante um truco, a linha diz de quem é a resposta. Nada pisca
  nem conta tempo.
- **Cartas jogadas:** cada uma pousa **em frente ao lugar de quem jogou**, com o **anel da
  dupla** e um leve giro (o mesmo em todos os celulares). A carta que está ganhando a vaza fica
  um pouco por cima. A coberta pousa de costas.
- **Vira:** à esquerda do centro (longe do polegar que segura o TRUCO), menor que as cartas
  da mão, com o chip **"Manilha: K"**. Tocar na vira abre um balão: "Vira J. Manilhas: os K. ♣ Zap
  > ♥ Copas > ♠ Espadilha > ♦ Pica-fumo."
- **Marcadores das vazas** (ao lado da vira), três casinhas: vazia **·**; ganha, a forma cheia na
  cor da dupla (**●** ou **◆**); melada, **=**. Os três formam **um único alvo de 44 px de
  altura**: segurar ali mostra as cartas da vaza **mais perto do dedo** enquanto ele segura (o "o
  que saiu mesmo?" de toda mesa).
- **Barra do polegar:** **😀** (emojis, [16]) à esquerda, **TRUCO!** ([8]) à direita e a sua
  plaquinha no meio. O TRUCO só aparece quando você pode pedir; fora disso o
  lugar fica vazio, sem a mesa pular.
- **Selo "👀 N assistindo"** (decisão 10b, 9.1): no canto de cima à direita da mesa, **sempre**
  que há alguém assistindo (some só com 0). Pílula escura com os olhos desenhados (não o emoji do
  sistema, 2.10) e "1 assistindo"; em 320 px, só "👀 1". **Tocar** abre um balão com os nomes:
  "Assistindo: Edu, Fabi. Quem assiste vê as mãos de todos." (ou "…não vê as mãos."). Quando
  alguém passa a assistir com a partida andando, o aviso pequeno **"Edu está assistindo"** (2.7)
  aparece em todos: os nomes chegam à roda sem ninguém precisar tocar. Alvo de 44 px; fora de
  toda carta e caminho de arremesso.
- **Voltar do celular:** fecha o que estiver aberto; sem nada aberto, abre o menu [17].

---

### [7] A mão: segurar para ver e jogar

- **Objetivo:** ninguém do lado espia, e jogar continua rápido, com uma mão só e sem jogar sem
  querer.
- **Quem vê:** só o dono da mão. Nos outros celulares ninguém sabe se você está olhando.

**O gesto, do começo ao fim (um dedo, igual para destro e canhoto):**

| Passo | O dedo | O que aparece |
|---|---|---|
| 0. Em repouso | — | 3 cartas **de costas**, com "Segure para ver" (some depois das 3 primeiras mãos do aparelho) |
| 1. Encostar | Em qualquer ponto da área da mão, **fora das margens laterais de 28 px** | As cartas viram de face (120 ms) e **sobem e crescem** (no máximo **1,1×** em telas de até 360 px, 1,2× acima), **sobrepostas** com passo de **0,62× a largura** (o índice do canto esquerdo de cada uma fica à vista), acima do dedo e **nunca acima da borda de baixo das cartas da mesa** ([6]). Na mão de ferro continuam de costas |
| 2. Escolher | Desliza para os lados, sem soltar | A carta mais perto do dedo fica **na mira**: sobe mais um pouco e ganha contorno de giz. Um "tic" de papel a cada troca |
| 3. Levar à mesa | Sobe com a carta na mira (mais de ~48 px) | A carta solta da mão e **segue o dedo**; a mesa acende **"Solte para jogar"**. Na 2ª e 3ª vazas aparece também a área **"Coberta"** |
| 4a. Jogar | Solta em cima da mesa | A carta voa para o seu lugar e bate (manilha bate mais forte). As outras voltam a ficar de costas |
| 4b. Desistir | Desce de volta à mão antes de soltar | A carta volta; a mão segue aberta enquanto o dedo estiver na tela |
| 5. Soltar na mão | Tira o dedo na área da mão | As cartas viram de costas (80 ms). Nada foi jogado |

- **Fora da sua vez:** dá para segurar e olhar à vontade. Se subir uma carta, ela volta sozinha e
  a linha da vez mostra **"Ainda não é sua vez."** Com truco esperando resposta: **"Esperando a
  resposta do truco."**
- **Carta coberta (só 2ª e 3ª vazas):** ao subir uma carta aparece, **à direita**, na
  altura média da mesa, uma área menor com o desenho do verso e **"Coberta"** (~96 × 72 px).
  Soltar ali joga **de costas**: todos veem só o verso, inclusive o parceiro. Na primeira vez do
  aparelho, uma linha explica: "Solte em Coberta para jogar de costas. Ela não ganha a vaza."
- **Manilhas:** ao abrir a mão, cada manilha dá o "PA!" do seu estilo (2.6): o completo na 1ª
  abertura de cada mão, o curto ao reabrir, depois o laço calmo enquanto o dedo segura; mudo, com
  vibração crescente no Android. Com a mão aberta, mostram também a faixa com o apelido.
- **Por que não "tocar para levantar":** com a mão escondida, um toque rápido não mostra nada;
  "tocar para levantar, tocar de novo para jogar" faria a pessoa jogar às cegas. Segurar e subir
  resolve ver e jogar com o mesmo dedo, e o "nunca um toque só" continua valendo.
- **Uma mão só, destro ou canhoto:** o gesto começa onde o dedo encostar dentro da área da mão;
  as cartas abertas se centram no dedo (presas às bordas da tela). Por isso não há opção de
  canhoto: o resto (TRUCO, 😀, "Coberta") fica no mesmo lado para todos.
- **Margens laterais de 28 px:** um toque que começa a menos de ~24–32 px da borda e desliza
  para dentro é o "voltar" do Android com navegação por gestos e, no Safari, volta uma página;
  `touch-action` e `preventDefault` não bloqueiam isso. Por isso a área da mão começa 28 px para
  dentro de cada lado (o leque continua centrado no dedo). Teste de mesa: escolher a carta
  deslizando a partir das bordas num Android com gestos e num iPhone no Safari.
- **Dois dedos:** só o primeiro conta.
- **Acessibilidade:** "Mostrar a mão sem segurar" (Config, desligado; seção 6).
- **Voltar do celular:** com a mão aberta, nada muda (o dedo está na tela); de resto, menu.

---

### [8] Truco: pedir e responder

- **Objetivo:** o grito é o pico do jogo. Tem que ser impossível gritar sem querer, impossível
  não perceber que alguém gritou, e **rápido** como o grito de verdade.

**Pedir**
- **Onde:** botão redondo **TRUCO!** de 72 px (64 px em 320 × 600) no canto do polegar, longe das
  cartas.
- **Quando aparece:** só no celular de **quem está na vez, antes de jogar a carta**, se a dupla
  dele pode pedir. O texto segue a escada: **TRUCO! → SEIS! → NOVE! → DOZE!**
- **Não aparece** (some, sem ficar apagado) quando:
  - é mão de onze ou mão de ferro;
  - foi a sua dupla quem fez o último pedido aceito (quem sobe é sempre quem foi desafiado);
  - a mão já vale 12;
  - o pedido já não muda nada: a sua dupla **já fecharia o jogo ganhando a mão pelo valor
    atual** (tentos da dupla + `mao.valor` ≥ 12; regra em 7.3).
- **Toque firme:** o anel enche em **~0,15 s** com um som subindo; soltar antes não faz nada.
  Na primeira vez do aparelho, uma linha diz "Toque firme para gritar." O protótipo deixa
  comparar 0,15, 0,25 e 0,4 s.
- **Teclado e leitor de tela:** o `BotaoFirme` também aceita **Enter**, **Espaço** e um `click`
  com `detail === 0` (é assim que chegam o clique de teclado e o do TalkBack, que manda o
  `pointerdown` e o `pointerup` juntos e nunca encheria o anel). Um toque de dedo de verdade tem
  `detail ≥ 1` e continua precisando do anel. Com **"Mostrar a mão sem segurar"** ([18]) os
  gritos viram toque simples com confirmação ("Gritar TRUCO?" · **Gritar** / Cancelar).
- **Ao completar, em todos os celulares ao mesmo tempo:**
  - o **carimbo TRUCO!** (2.7), quase tela cheia, com tremor curto; embaixo, a
    faixa **"ANA PEDIU"** em azul, com a ● (sempre o nome curto);
  - golpe e "uooo" da torcida; vibração na dupla desafiada;
  - depois de ~1,2 s o carimbo encolhe para uma **faixa no alto da mesa**: **"TRUCO! · Ana ·
    vale 3 se aceitarem"**, que fica até a resposta.
  - SEIS, NOVE e DOZE: carimbo maior, que **bate por cima** do anterior, com o golpe mais agudo
    a cada degrau.
- **Quem pediu:** o anel completo mostra "gritando…" e o carimbo chega junto com o dos outros (o
  grito não é otimista: soa igual em todos).

**Responder**
- **Quem responde:** a **dupla desafiada inteira** recebe os botões; **a primeira resposta vale
  pela dupla**. Os dois podem segurar a própria mão para olhar antes de responder (só a própria:
  espiar o parceiro não vale; em pessoa eles combinam com sinais, como na mesa de verdade).
- **O painel** substitui a barra do polegar e empurra a mão um pouco para cima (a mão continua
  segurável):

```
┌───────────────────────────────────┐
│ TRUCO! · Ana · vale 3             │  faixa no alto da mesa
│               ...                 │
│   ┌────┐ ┌────┐ ┌────┐            │  sua mão, ainda segurável
│   └────┘ └────┘ └────┘            │
│ ┌─────────┐┌─────────┐┌─────────┐ │
│ │ ACEITO  ││  CORRO  ││  SEIS!  │ │  três botões de toque firme
│ │ vale 3  ││● Ana·Bia││ vale 6  │ │  no máximo 2 linhas por botão
│ │         ││   +1    ││se aceito│ │
│ └─────────┘└─────────┘└─────────┘ │
└───────────────────────────────────┘
```

  - **ACEITO** · "vale 3" (6, 9, 12 conforme o degrau);
  - **CORRO** · "● Ana·Bia +1" (3, 6 ou 9; o custo sempre escrito), com os **nomes curtos** e a
    forma; se nem assim couber em 2 linhas (nomes longos em 320 px, botão de ~96 px), fica só
    "● +1": a forma e a cor dizem a dupla, e o leitor de tela lê "Ana e Bia levam 1";
  - **SEIS!** · "vale 6 se aceito" (NOVE!, DOZE!). **Some** no doze ou quando subir já não
    mudaria nada: se a dupla que responde **já fecharia 12 aceitando** (tentos dela +
    `pedido.valor` ≥ 12, 7.3). Ex.: com 9, respondendo a um TRUCO, o SEIS! some. Ficam dois
    botões, mais largos.
  - **Nomes longos:** todas as telas testadas com nomes de 20 letras (o máximo da sala) em 320 ×
    600; nenhum painel cresce para cima da mão.
  - Os três são de **toque firme** (~0,15 s), como o TRUCO: responder também é grito, e o anel
    evita o CORRO por um roçar.
  - Ordem fixa, igual para todos (não se aprendem duas posições do CORRO).
- **O parceiro que não respondeu:** assim que um dos dois completa, o painel do outro some e
  aparece "Duda aceitou." (ou correu, ou pediu seis).
- **Quem pediu e o parceiro:** a linha da vez diz **"Esperando Caio ou Duda…"**. Sem relógio. A
  mão deles segue segurável; jogar carta fica bloqueado para todos até a resposta.
- **Resultados** (carimbo curto, ~1 s, em todos):

  | Resposta | Carimbo | Depois |
  |---|---|---|
  | Aceito | **"ACEITO!"** e o chip vira "Vale 3" | A vez volta para quem pediu, que ainda joga a carta |
  | Corro | **"CORREU"** + "Ana e Bia levam 1" | As cartas de quem correu viram de costas; vai para [10] |
  | Seis! (e acima) | **"SEIS!"** batendo por cima | Agora responde a dupla que pediu truco, com o mesmo painel (ACEITO · vale 6 / CORRO · ◆ Caio·Duda +3 / NOVE!) |

- **Subir depois:** a dupla que **aceitou** pode subir mais tarde **na sua vez**, pelo botão do
  polegar, que agora diz **SEIS!**.
- **Voltar do celular:** com o painel aberto, o "voltar" **não responde nada**: abre o menu [17]
  por cima, e fechar o menu traz o painel de volta.

---

### [9] Fim de vaza e empates

- **Objetivo:** todo mundo entende quem levou a vaza sem perguntar.
- **Quando a 4ª carta pousa:**
  1. ~0,4 s com as cartas paradas;
  2. a carta vencedora sobe com o anel da dupla em destaque; se dois **parceiros** empataram na
     mais forte, as duas sobem (a vaza é da dupla);
  3. a casinha da vaza enche com a forma da dupla (ou "=");
  4. uma linha curta na altura da vez (~1,5 s): **"Bia levou."** / **"Melou!"**;
  5. as cartas deslizam juntas para um montinho do lado de quem levou (no empate, para o
     centro). A vaza seguinte começa com **"Vez de Bia"** (quem ganhou abre; depois de empate,
     quem abriu a vaza empatada).
- **Textos de empate** (segunda linha embaixo de "Melou!", pela UFFS):

  | Situação | Linha |
  |---|---|
  | Empatou a 1ª | "Quem ganhar a próxima leva a mão." |
  | Empatou a 2ª (a 1ª tinha dono) | "Ana e Bia levam a mão: ganharam a 1ª." → [10] |
  | Empataram a 1ª e a 2ª | "Melou de novo! A 3ª decide." |
  | Empatou a 3ª | "Leva quem ganhou a 1ª: Caio e Duda." → [10] |
  | Empataram as três | "Melou nas três! Ninguém marca." → [10] sem pontos |

- **Mão decidida antes da 3ª vaza:** "Ana e Bia levaram a mão." e vai para [10]; as cartas que
  sobraram **não** são mostradas (como na mesa).

---

### [10] Fim de mão

- **Objetivo:** placar atualizado com clareza, e a próxima mão sem ninguém apertar nada.
- **Em ordem (~2,5 s):**
  1. carimbo médio no centro: **"Ana e Bia levaram!"** com **"+3"** grande, na cor da dupla. Se
     correram: **"Caio e Duda correram. Ana e Bia +1."** Melou nas três: **"Ninguém marca."**
  2. na lousa, os riscos de giz aparecem tento a tento, com o som de giz;
  3. as cartas voltam ao monte e começa [5] (ou [11]/[12]). Sem "VIROU!" (9.1): a lousa mostra a
     virada.
- **A próxima mão entra sozinha**, ~3 s depois do fim da mão. Não é relógio de jogada: é só a
  transição.
- **Chegou a 12:** vai para [13].

---

### [11] Mão de onze

- **Objetivo:** o momento de maior tensão: a dupla com 11 decide, olhando a própria mão e a do
  parceiro, se joga.
- **Abertura (todos):** a luz da mesa cai, um coração lento abafado (8 batidas e para), faixa
  **"MÃO DE ONZE"** com **"Ana e Bia decidem"**. As cartas são dadas, a vira aparece. O chip diz
  **"Mão de onze · vale 3"**. Ninguém pede truco nessa mão.
- **Para a dupla com 11 (Ana e Bia):**

```
┌───────────────────────────────────┐
│   MÃO DE ONZE · vocês decidem     │
│   vira ┌──┐  Manilha: 4           │
│        │ 3│   ┌─────────────────┐ │
│        └──┘   │ Ver as de Bia ⇄ │ │  alternar (≥ 44 px), fora da
│               └─────────────────┘ │  área das cartas e longe dos botões
│   Suas cartas                     │  rótulo de qual mão está à vista
│   ┌────┐ ┌────┐ ┌────┐            │  o mesmo leque de [7],
│   └────┘ └────┘ └────┘            │  um conjunto de cada vez
│       Segure para ver             │
│ ┌──────────────┐┌──────────────┐  │
│ │    JOGAR     ││    CORRER    │  │  dois botões de toque firme
│ │   vale 3     ││ Caio e Duda  │  │
│ │              ││   levam 1    │  │
│ └──────────────┘└──────────────┘  │
└───────────────────────────────────┘
```

  - **Segurar a área da mão mostra a sua mão**, com o mesmo leque de [7] (decisão 8b da 2ª
    rodada: "um botãozinho para trocar as cartas"). O botão **"Ver as de Bia" / "Ver as minhas"**
    (pelo menos 44 px, no alto à direita da mesa, fora da área das cartas e longe de JOGAR e
    CORRER) troca qual mão aparece; vale também com o dedo segurando (o outro dedo toca o botão).
    Um rótulo acima do leque diz de quem são: "Suas cartas" / "Cartas de Bia" (sem artigo antes do nome, como em todos os textos). Soltar esconde.
    As manilhas da sua mão dão o PA como em [7]; as da Bia aparecem no estado parado (2.6).
    Um conjunto de cada vez cabe em 320 × 600; as 6 juntas não caberiam sem cobrir a vira e os
    botões.
  - **JOGAR · vale 3** e **CORRER · Caio e Duda levam 1**. **A primeira decisão vale pela
    dupla**; o painel do parceiro some com "Bia escolheu jogar."
  - **Jogar:** faixa "Ana e Bia jogam · vale 3", as cartas do parceiro somem e a mão corre normal.
    **Correr:** carimbo "CORRERAM" e [10] com +1 para a outra dupla.
- **Para a outra dupla:** a própria mão normal e, na linha da vez, **"Ana e Bia estão
  decidindo…"**. Nada para tocar. O espectador vê a mesma linha e, segurando, as mãos de todos
  ([15]).

---

### [12] Mão de ferro (às cegas de verdade)

- **Objetivo:** 11 a 11, tudo ou nada, às cegas.
- **Abertura (todos):** o som ambiente some, a mesa escurece, um gongo grave e a faixa **"MÃO DE
  FERRO"** com **"Quem levar, leva o jogo"**. Chip: **"Mão de ferro"**.
- **Ninguém vê as próprias cartas, nem consegue abrir** (decisão 8 da 2ª rodada). Segurar a mão
  abre o leque como sempre, mas **as cartas não viram**: a linha diz "Ninguém vê. Escolha uma."
  O gesto de jogar é o de [7]; a carta **vira ao pousar na mesa**, com um estalo seco. As cartas
  nem chegam ao celular antes de serem jogadas (7.5), **nem ao de quem assiste**: na mão de ferro
  o espectador também não vê mão nenhuma (senão poderia soprar).
- **Sem truco e sem coberta.**
- **Fim:** quem levar a mão vai para [13] como vencedor. Se **melar nas três:** carimbo
  **"Melou tudo! Dando de novo."** e nova mão de ferro.

---

### [13] Fim da partida e revanche

- **Partida única, até 12** (decisão 9 da 2ª rodada). Sem melhor de 3.
- **Todos:** palmas e batucada; confete na cor da dupla vencedora (movimento reduzido: só o
  texto). A lousa desce para o meio: **"Ana e Bia venceram!"** e o placar final, "12 a 7".
- **Linha do resumo:** "14 mãos · 3 trucos aceitos" (só curiosidade, dados que o jogo já tem).
- **Botões:**
  - **Anfitrião:** **Revanche** e **Mudar a mesa**.
  - **Quem jogou:** "Ana decide a revanche." e **Dar meu lugar** (levanta e vai para Assistindo).
  - **Quem assiste:** **Ficar de próximo** (ou "Você é o 1º de próximo").
  - Todos: o link **Sair da sala**.
- **Revanche:** mesmos lugares e duplas; o mão é sorteado de novo. **Lugar vazio** (alguém deu o
  lugar ou tocou Sair, que levanta antes de sair, [19]): o **primeiro de próximo presente** senta
  nele automaticamente, com o carimbo "Edu entrou no lugar de Duda" em todos; quem está fora da
  sala é pulado na fila (aparece apagado em "De próximo"). **Sentado fora da sala** (○: caiu,
  bloqueou a tela, acabou a bateria) **nunca é trocado sozinho**: a Revanche exige a mesma
  condição do Começar e mostra as mesmas linhas:

  | Situação | Revanche | Linha embaixo |
  |---|---|---|
  | 4 sentados e presentes (contando quem a fila vai sentar) | ativa | — |
  | Lugar vazio e ninguém presente na fila | apagada | "Falta 1 pessoa na mesa." |
  | Sentado fora há menos de 15 s | apagada | "Esperando Duda…" |
  | Sentado fora há 15 s ou mais | apagada | "Duda está fora da sala. Espere a pessoa voltar ou use Mudar a mesa." |

  Nos dois últimos casos, quem decide trocar é o anfitrião, em Mudar a mesa.
- **Mudar a mesa:** volta para [2] com todos onde estavam e a fila à vista; ali o anfitrião troca
  quem joga, de que lado e com quem (e pode sortear as duplas).

---

### [14] Queda e retorno

- **Objetivo:** quem cai não perde o lugar e ninguém joga por ele; mas um amigo presente pode
  assumir, e todos ficam sabendo.
- **Quando a mesa para:** quando um jogador **sentado** fica fora da sala por **15 s seguidos**
  (a **tolerância de saída**, 7.6), a qualquer momento da mão, não só na vez dele. Antes disso
  nada muda para ninguém: no iPhone o Safari derruba a conexão quando a tela bloqueia ou a pessoa
  troca de app, e quem olha uma mensagem por 3 s não pode parar a mesa nem ganhar carimbo. Se for
  a vez dela, a mesa só espera, como espera qualquer um que pensa. Quem fecha o app fica fora na
  hora e a pausa aparece 15 s depois; um celular que some sem avisar (bateria, túnel) é notado em
  até ~60 s (7.6). Como todos estão juntos, a mesa normalmente já viu a pessoa sair.

**Com a mesa parada**

```
┌───────────────────────────────────┐
│ ● 7  ◆ 4       Vale 3        ⋮    │
│              ( Bia )              │
│ ( Duda )                 ( Caio ) │  Duda esmaecida, "fora"
│   fora   ┌───────────────────┐    │
│          │ Esperando Duda…   │    │  faixa a giz no meio da mesa,
│          │ O jogo continua   │    │  sem cobrir cartas jogadas nem vira
│          │ quando voltar.    │    │
│          └───────────────────┘    │
│   ┌────┐ ┌────┐ ┌────┐            │  sua mão: segurável, não jogável
│ ( 😀 )                            │  arremessos e emojis continuam
└───────────────────────────────────┘
```

- **Sentados:** a faixa **"Esperando Duda… O jogo continua quando voltar."** (sem pronome). Não
  dá para jogar nem pedir truco; olhar a mão continua valendo. Sem ninguém assistindo, uma
  segunda linha: **"Alguém pode entrar com o código 4821 e sentar no lugar."** Dois fora:
  "Esperando Duda e Caio…".
- **Quem assiste:** a mesma faixa com o botão **Sentar no lugar de Duda** (um por lugar vago; só
  depois da tolerância de 15 s). O botão aparece **em destaque no celular do 1º de próximo
  presente** ("Edu, a vez é sua"); os outros espectadores também podem tocar (decisão 6: qualquer
  um da roda pode sentar), num botão comum.
- **Anfitrião:** no menu [17] aparece **Encerrar partida** (confirmação: "Encerrar a partida? O
  placar se perde e todos voltam para arrumar a mesa." · **Encerrar** / **Continuar esperando**).
  É a saída para quem não volta mais.
- **Se quem caiu é o anfitrião:** o papel passa ao próximo presente da lista **só depois da mesma
  tolerância de 15 s** (um tropeço de rede não faz os controles pularem de celular). Na faixa
  aparece uma linha a mais, **"Bia pode encerrar a partida."**, e o Encerrar surge no menu da
  Bia. Quando o anfitrião volta, o papel volta para ele na hora (ele é o primeiro da lista), sem
  carimbo; a linha some junto com a pausa.

**Alguém senta no lugar (Edu no lugar de Duda)**
- Edu toca **Sentar no lugar de Duda** e confirma: "Sentar no lugar de Duda? Você fica com as
  cartas de Duda e joga com Caio. Se Duda voltar, pode pedir o lugar." (sem "dela": o nome não diz
  o gênero) · **Sentar** /
  **Cancelar**. Dois ao mesmo
  tempo: o primeiro vale; o outro vê "Edu já sentou."
- **Em todos:** carimbo pequeno **"Edu entrou no lugar de Duda"**, faixa em laranja com a ◆, e
  um "toc" de cadeira. O lugar passa a mostrar Edu, com a mesma cor e as mesmas cartas. **No
  celular do Edu**, as mãos dos outros somem na hora: sentado, ele recebe só a mão daquele lugar
  (7.5), e o selo "👀 N assistindo" desconta um. O jogo
  segue do ponto exato (inclusive um truco esperando resposta ou a decisão da mão de onze).

**Duda volta**
- **Ninguém sentou:** Duda volta pela aba ou pelo "Voltar para a sala". Se a pausa chegou a
  aparecer (ficou fora 15 s ou mais), carimbo em todos: **"Olha quem voltou: Duda!"** (seção 9).
  A faixa some e o jogo segue. Se voltou antes disso, nada aparece para ninguém.
- **Alguém entrou digitando o nome "Duda"** (a sala deixa, Fase 1, 4.2) com a Duda fora: a pessoa
  fica com o lugar e o carimbo **"Olha quem voltou: Duda!"** aparece em todos **sempre**, mesmo
  sem pausa. O aviso é a proteção (decisão 6b): a mesa vê que a Duda de verdade não voltou.
  **A Duda de verdade fica trancada fora da identidade antiga:** quem entrou pelo nome ganhou uma
  chave nova, então o celular dela é recusado com `nomeEmUso` (o nome já está conectado), tanto
  pela aba quanto pelo "Voltar para a sala como Duda" do catálogo. O shell já trata esse erro
  pedindo outro nome (`TelaDaSala`); numa sala de Truco o texto é:
  **"Alguém entrou como Duda. Se não foi você, avise a mesa."** · **Entrar com outro nome**. Ela
  entra como espectadora (por exemplo "Duda B") e usa o **Pedir o lugar** abaixo, que vale para
  qualquer espectador. Na mesa de verdade todos sabem quem é a Duda.
- **Edu já está no lugar:** Duda entra como espectadora e vê **"Edu está no seu lugar."** com o
  botão **Pedir o lugar de volta**. Qualquer espectador tem o mesmo botão, **Pedir o lugar**, em
  cada plaquinha de quem está sentado (no menu da plaquinha, ao lado dos arremessos): é a saída
  de quem perdeu a identidade e de quem combinou trocar com alguém.
  - Edu vê um balão acima da mão: **"Duda quer o lugar de volta."** (ou "Duda B quer o lugar.")
    · **Devolver** / **Continuar jogando**. Nada trava enquanto o balão está aberto.
  - **Devolver:** carimbo **"Olha quem voltou: Duda!"** em todos (ou "Duda B entrou no lugar de
    Edu"); Duda recebe a mão daquele lugar; Edu volta a assistir.
  - **Continuar jogando:** Duda vê "Edu vai continuar. Você pode pedir de novo." e o botão fica
    apagado por 30 s.
  - **Um lugar por mão** (revisão final): quem teve um lugar nesta mão (recebeu as cartas, deu o
    lugar ou o perdeu ao cair) viu as cartas dele, e na onze as do parceiro. Com "Quem assiste vê as
    mãos" **desligado**, essa pessoa não senta nem pede **outro** lugar até a próxima mão: "Espere a
    próxima mão para sentar em outro lugar." Voltar para o próprio lugar continua valendo. Com a
    opção ligada, quem assiste já vê as 4 mãos (o risco aceito em 10b) e nada muda.
  - Na mesa de verdade eles resolvem falando; o botão só faz a troca.

**O seu próprio celular perde a rede**
- Faixa no topo **só para você:** "Sem conexão. Tentando voltar…". A mão vira de costas e não
  abre; nenhum botão de jogo funciona. Ao reconectar, a faixa some, sem carimbo para os outros se
  você nem chegou a ficar fora.

---

### [15] Espectador e "de próximo"

- **Quem é:** quem sobrou no lobby, quem chegou com a partida andando, quem levantou, quem teve o
  lugar assumido. A sala aceita até 16 pessoas.
- **O que vê (decisão 10b, 9.1): a mesa inteira e a mão de todos.** Placar, valor, cartas
  jogadas, vira, marcadores, carimbos, arremessos e **as 3 cartas de cada um dos 4 lugares**,
  inclusive as cartas cobertas (de face, marcadas "coberta") e as de quem correu. **Exceções:** na
  **mão de ferro** ninguém vê, nem quem assiste ([12]); e se o anfitrião desligou "Quem assiste vê
  as mãos" ([2], [17]), o espectador vê só a mesa, com as costas das cartas.
- **Também segurando:** o espectador está sentado na mesma roda, e o celular dele mostraria as
  4 mãos ao vizinho. Por isso as mãos aparecem **só enquanto o dedo segura** a área de baixo
  ("Segure para ver as mãos"): as costas embaixo de cada plaquinha viram de face, em miniatura
  (48 px de largura, índice grande), e as manilhas aparecem no estado parado do estilo de quem
  assiste (2.6), sem o PA, que é só do dono da mão. Soltar esconde. Com
  "Mostrar a mão sem segurar" ligado na Config, ficam sempre à vista.
- **Orientação fixa:** a **dupla azul embaixo** (lugar 0 embaixo, 1 à direita, 2 em cima, 3 à
  esquerda), para dois espectadores lado a lado verem igual.
- **No lugar da mão:** **"Você está assistindo"**, "Segure para ver as mãos", e o botão **Ficar de
  próximo** (ou "Você é o 2º de próximo · Sair da fila"). O selo "👀 N assistindo" ([6]) conta
  você também.
- **Ao sentar** (no lugar vago, no de quem caiu ou pela fila na revanche), as mãos dos outros
  somem **na hora**: o servidor passa a mandar só a mão daquele lugar (7.5).
- **Pode:** mandar emojis e arremessar em quem está sentado ([16]); sentar no lugar de quem caiu
  ([14], em destaque para o 1º de próximo); **pedir o lugar** a quem está sentado ([14]); ficar
  de próximo; abrir o menu.
- **Não pode:** jogar, responder, decidir, nem ser alvo de arremesso ([16]).

---

### [16] Emojis e arremessos

- **Objetivo:** zoeira de mesa de bar, só cômica, que nunca atrapalha o jogo (decisão 14).

**Arremessar num jogador**
- **Tocar na plaquinha de um jogador** (qualquer sentado, menos você) abre em volta dela uma roda
  com **tomate · ovo · flor · chinelo · beijo**, cada um um alvo de 48 px, e um ícone de som
  (liga/desliga o som dos arremessos, o mesmo "Sem arremessos" da Config), também de 48 px. Para quem assiste, a roda tem ainda
  **Pedir o lugar** ([14]). Tocar fora fecha sem lançar.
- **Tocar num objeto** lança na hora. **Em todos os celulares:** o objeto sai do lugar de quem
  arremessou (para espectador, da borda de baixo da tela, "da plateia") e voa em arco até a
  plaquinha do alvo em ~650 ms, girando. O arco é puxado para a **borda da mesa**, para não cruzar
  o centro. Cada celular vê o caminho do seu ponto de vista.
- **Acerto, só na plaquinha** (~0,8 s), com o seu barulhinho:

  | Objeto | Voo | Acerto | Som |
  |---|---|---|---|
  | Tomate | gira devagar | mancha vermelha escorrendo no círculo | splat |
  | Ovo | gira rápido | casca quebrando e gema escorrendo | craque + splat |
  | Flor | balança, sem giro | cai na frente e solta pétalas | plim |
  | Chinelo | duas voltas | "pof", a plaquinha balança | plaft |
  | Beijo | flutua reto | marca de batom e um coração que estoura | mua |

- **No celular do alvo**, o acerto cai na própria plaquinha, no meio da barra do polegar (por trás
  da mão e dos botões), com uma vibração curtinha no Android.
- **Tudo some em até 2 s** do toque.

**Emojis sem alvo**
- **😀** na barra do polegar (ou tocar na **própria** plaquinha) abre uma fileira de 6 carinhas:
  **rindo · susto · fogo · olhos · palmas · chorando**.
- A carinha sobe como um balão da plaquinha de quem mandou, cresce um pouco e some em ~1,2 s, com
  um "pop" baixo.

**Regras dos dois**
- **Nunca cobrem cartas nem botões:** voam numa camada **abaixo** das cartas da mesa, da mão, dos
  botões e dos carimbos, sem receber toque. O acerto fica dentro da plaquinha; os balões sobem
  para fora da mesa.
- **Intervalo mínimo por pessoa:** um arremesso a cada **3 s**, um emoji a cada **2 s**. Na
  espera, o objeto (ou o 😀) mostra um anel enchendo; tocar não faz nada. O servidor também corta
  excessos (7.7).
- **No máximo 3 objetos no ar** na mesa inteira: o 4º espera a vez (até 2 s; depois disso é
  descartado).
- **Durante carimbos** e a abertura da mão de onze/ferro, os arremessos esperam o carimbo acabar.
- **Silenciar:** o ícone de som na roda, que é o mesmo ajuste "Som: sem arremessos" da Config
  ([18]); os efeitos continuam, sem som.
- **Não mudam nada no jogo:** não contam, não aparecem no resumo, não trocam a vez.
- **Espectador arremessa, mas não é alvo** (aprovado na 9.1): o alvo precisa de um lugar fixo e igual em todas as
  telas, e o espectador não tem lugar na mesa; uma fileira de até 12 avatares roubaria a mesa em
  320 × 600. E ele está ali de corpo presente: quem quiser zoar, zoa ao vivo.

---

### [17] Menu da mesa

- **Abre por:** o ⋮ ou o "voltar" do celular. **Não para o jogo** (não há relógio); os outros não
  sabem que você abriu.
- **Layout:** folha que sobe da base, cobrindo só a barra do polegar e a mão; a mesa continua
  visível, para ninguém perder um grito. Na partida, a folha tem a altura da mão e da barra (do alto
  da linha da vez até a base) e os itens que não cabem rolam dentro dela (revisão final).
- **Itens:** Regras desta mesa → [3] · Como jogar → [4] · Config → [18] · Sala 4821 · Copiar
  código · **Quem assiste vê as mãos** (só anfitrião, liga/desliga na hora, [2]) · **Encerrar
  partida** (só anfitrião, [14]) · Sair da sala → [19] · Fechar.

---

### [18] Config pessoal

Só vale para o seu celular; salva no aparelho, como no Papelito e no Sudoku. **Pouca coisa, só o
que importa no meio do jogo** (9.1): quatro ajustes (o das Manilhas entrou com a 9.2), numa
folha só, sem rolar.

| Ajuste | Padrão | Opções e texto de apoio |
|---|---|---|
| **Mesa** | Feltro verde | **Feltro verde / Madeira**, com uma prévia pequena de cada (mesa, verso e lousa, 2.3). "Só no seu celular." |
| **Som** | Ligado | **Ligado / Sem arremessos / Desligado**. "Desligado também tira a vibração." |
| **Manilhas** | Naipe vivo | **Naipe vivo / Carta rara** (2.6). "Como a manilha aparece quando você abre a mão. Só no seu celular." Escolher a Carta rara já carrega o pedaço dela, para estar pronto antes da 1ª abertura |
| **Mostrar a mão sem segurar** (Acessibilidade) | Desligado | "Mão à vista sem segurar e gritos com um toque e confirmação. Para quem não consegue segurar e arrastar ou usa leitor de tela. O vizinho vai poder ver suas cartas, e o leitor de tela as lê em voz alta: use fone de ouvido." |

**O que saiu, e para onde foi:**
- **Baralho de 4 cores, destaque das manilhas, destro/canhoto:** cortados. Os naipes são grandes
  e de formas bem diferentes; a faixa com o apelido já marca a manilha; a mão abre onde o dedo
  encosta ([7]).
- **Desligar o efeito das manilhas:** não existe. O ajuste Manilhas só escolhe o estilo; com o
  "reduzir movimento" do sistema o efeito fica parado (5.5), e a vibração dele segue o Som.
- **Animações:** segue o "reduzir movimento" do sistema (5.5), sem ajuste próprio.
- **Vibração:** segue o Som (desligado = sem vibração).
- **Som mesmo no silencioso** (iPhone): sempre ligado (5.6): é jogo de mesa barulhento, e quem
  quer silêncio desliga o Som aqui.
- **Sons dos arremessos:** virou a opção "Sem arremessos" do Som (o mesmo ícone da roda, [16]).

### [19] Sair da sala

A sala nunca tira ninguém da lista e as regras só enxergam "conectado" ou "fora": não dá para
separar quem **saiu** de quem **caiu**. Por isso o **Sair** do Truco manda **antes** uma ação
explícita e só depois chama `kit.sair`:

- **No lobby e no fim da partida, sentado:** "Sair da sala?" · **Sair** / **Ficar**. Manda
  `levantar` (libera o lugar) e volta ao catálogo, com o "Voltar para a sala" lá.
- **Na partida, sentado:** **"Sair da mesa? O jogo para até você voltar ou alguém sentar no seu
  lugar."** · **Sair** / **Ficar**. Não levanta (as cartas são do lugar); para os outros você fica
  fora e, depois da tolerância, entra [14].
- **Espectador:** sai sem perguntar; manda `sairDaFila` antes, se estava de próximo.
- **É só uma tentativa:** sem rede, ou com o app fechado à força, a ação não chega. O caso fica
  coberto pelo "tire do lugar" do lobby, pela fila que pula quem está fora e pela revanche que
  nunca troca sentado sozinha ([13]).
- **Anfitrião saindo ou caindo:** o papel passa para o próximo presente **depois de 15 s fora**
  (a mesma tolerância de [14]); todos veem "Bia agora arruma a mesa." assim que passa (no lobby,
  no fim e, na partida, como "Bia pode encerrar a partida."). Se ele volta, o papel volta.

---

### 4.20 O "voltar" do celular e os estados vazios

| Onde | O "voltar" faz |
|---|---|
| [1] Seu nome / Entrar em sala | Como hoje no shell (volta ao catálogo) |
| [2] Lobby | Abre o menu com Sair da sala |
| [3] Regras · [4] Como jogar · [18] Config | Volta para onde estava |
| [5]–[13] Mesa, sem nada aberto | Abre o menu [17] |
| Roda de arremesso / fileira de emojis | Fecha |
| Painel de resposta ao truco ou decisão da mão de onze | Abre o menu por cima; **nunca responde** |
| Confirmações (sentar, sair, encerrar, devolver o lugar) | O mesmo que o botão seguro (Cancelar / Ficar / Continuar esperando / Continuar jogando) |
| [17] Menu | Fecha |

Como no Sudoku, a captura do "voltar" só é recolocada no próximo toque; dois "voltar" seguidos sem
tocar saem para o catálogo. No Truco isso conta como **sair** ([19]): o jogo para até a pessoa
voltar.

| Situação | Onde | O que aparece |
|---|---|---|
| Só você na sala | [2] | "Só você aqui. Passe o código 4821 para a turma." |
| Faltam pessoas | [2], [13] | "Falta 1 pessoa na mesa." / "Faltam 2 pessoas na mesa." |
| Alguém sentado fora da sala (≥ 15 s) | [2], [13] | "Duda está fora da sala. Espere a pessoa voltar ou tire do lugar." (no fim: "…ou use Mudar a mesa.") |
| Seu nome foi usado por outra pessoa | ao voltar | "Alguém entrou como Duda. Se não foi você, avise a mesa." · Entrar com outro nome |
| Ninguém de próximo | [2], [13] | Sem a linha "De próximo" |
| Jogador fora, sem espectador | [14] | "Alguém pode entrar com o código 4821 e sentar no lugar." |
| Subir carta fora da vez | [7] | "Ainda não é sua vez." |
| Subir carta com truco esperando | [7] | "Esperando a resposta do truco." |
| Arremesso no intervalo | [16] | Anel enchendo no objeto; nada acontece |
| Sem conexão no seu celular | qualquer | "Sem conexão. Tentando voltar…" |
| Sala acabou | qualquer | "Essa sala acabou" (o 4004 da Fase 1) → catálogo |
| Versão do app diferente | qualquer | "Atualizando o app…" (o 4026 da Fase 1) |

---

## 5. Efeitos e sons

**A diferença para o Sudoku:** o Sudoku é um celular só e silencioso. No Truco, **4 a 6 celulares
estão na mesma mesa**, e cada efeito de todos (o grito, o zap, o fim) toca **ao mesmo tempo em
todos os aparelhos**. Bem feito vira coro; mal feito vira eco. Por isso os efeitos de todos são
**agendados pelo relógio do servidor** (5.1).

**Quatro níveis.** Quanto mais frequente, mais curto e mais baixo.

| Nível | Quando | Por partida | Som | Imagem |
|---|---|---|---|---|
| **S0** | Segurar para ver, escolher carta, anel do TRUCO enchendo, abrir a roda de arremessos | Centenas | Nenhum ou um "tic" de 15 ms | Na hora, ≤ 120 ms |
| **S1** | Dar as cartas, jogar carta, coberta, recolher a vaza, "sua vez", arremesso e emoji | Dezenas | ≤ 250 ms | ≤ 400 ms |
| **S2** | Gritos, Aceito, Corro, manilha e zap na mesa, melou, tentos, "Esperando…", troca de lugar, retorno | ~40 | ≤ 1 s | ≤ 900 ms |
| **S3** | Mão de onze, mão de ferro, fim da partida | Poucos | Com cauda | ≤ 2,5 s, um toque pula |

**Regras para qualquer efeito novo:**
1. **O estado manda; o efeito enfeita.** A tela mostra o estado certo no primeiro quadro; a
   animação vai de onde a coisa estava até onde o estado diz. Quem reconecta no meio vê a mesa
   certa, sem animação.
2. **Nada bloqueia o toque.** Nenhum `await` de animação antes de liberar a mão ou os botões.
3. **Nada cobre cartas nem botões** (pilar 3).
4. **Um evento, uma resposta.** Se a mesma carta fecha a vaza e a mão, toca a resposta maior, numa
   sequência curta e ordenada (5.2), nunca empilhada.
5. **Efeito de todos, ao mesmo tempo:** S2 e S3 tocam em `em + ATRASO_COMUM` no relógio do
   servidor. S0 e S1 tocam na hora, só onde fazem sentido.
6. **Nada em loop sem fim.** O único som contínuo (o coração da mão de onze) para em 8 batidas.
   O único movimento contínuo, o laço calmo das manilhas (2.6), só corre enquanto o dedo segura a
   mão. Nada pisca mais de 3 vezes por segundo; nada pulsa acima de 2 Hz.
7. **O tremor é raro:** só no TRUCO e nos aumentos, nunca com movimento reduzido.
8. **Zoeira é do arremesso, não do jogo.** Correu: as cartas viram, sem risada. A graça fica com
   quem joga o tomate.

### 5.1 Ao mesmo tempo em todos os celulares

- Cada mudança de estado traz **eventos** com número (`seq`) e hora do servidor (`em`) (7.4). Cada
  celular já conhece o relógio do servidor (`EstadoDaSala.ajusteDoRelogio`, `src/net/relogio.ts`).
- **Efeito de todos (S2, S3):** toca quando `Date.now() + ajusteDoRelogio` chega a `em +
  ATRASO_COMUM` (**250 ms**, a calibrar). O erro é o do acerto do relógio (dezenas de ms), menor
  que o "flam" que incomoda o ouvido.
- **Chegou atrasado:** até 600 ms depois do ponto, toca já; mais que isso, só a imagem, sem som
  (um grito fora de hora soa como eco); mais de 3 s (reconexão), nada: a mesa aparece pronta.
- **Efeito pessoal** (S0, S1 do próprio toque, "sua vez", o PA das manilhas, vibração): na hora,
  só naquele celular.
- **A própria carta não espera a rede:** ao soltar, ela já começa o voo (até 40% em 120 ms) e
  termina quando a mesa confirma; se a jogada for recusada, volta com um "tuc". **O TRUCO não é
  otimista:** o carimbo de quem gritou chega junto com o dos outros.

### 5.2 Uma jogada, uma resposta

A última carta de uma mão pode, de uma vez, fechar a vaza, fechar a mão, marcar tentos e fechar
a partida. Ordem (a partir de `em + ATRASO_COMUM`):

| t (ms) | Som | Imagem | Vibração |
|---|---|---|---|
| 0 | `bater` (ou `tapa`/`zap`) | A carta pousa | — |
| 450 | `vaza` | A vencedora em destaque com o anel da dupla; as cartas deslizam para quem levou | — |
| 900 | `giz` por tento (90 ms cada) | Riscos na lousa | 15 ms em quem ganhou a mão |
| depois | `fimDaPartida` | Lousa grande no meio (S3) | `[20, 60, 40]` |

- Nada disso segura o próximo toque; a mão nova vem ~3 s depois (7.6).
- **Correu:** sem bater nem vaza: `corro` + as cartas de quem correu viram + tentos.
- **Melou nas três:** `melou` + "Ninguém marca", sem giz.

### 5.3 Animações

Só `transform` e `opacity` (mais `stroke-dashoffset` nos riscos de giz), Web Animations para o que
tem atraso, CSS para o simples, sem `will-change` permanente.

| Efeito | Como é | Duração |
|---|---|---|
| **Carimbo do grito** | Entra de 140% para 100% com tranco, giro sorteado; a tela treme (6 px; 9 px no DOZE); "pó de tinta" de 6 manchas estáticas. Cada aumento **bate por cima** do anterior, maior. Depois de 1,2 s encolhe para a faixa do pedido no alto da mesa | 160 ms de entrada, 1,2 s visível |
| **Aceito** | O chip do valor cresce (1 → 3) com um pulo; carimbo "ACEITO!" pequeno | 400 ms |
| **Corro** | As cartas de quem correu viram (giro em Y, 200 ms cada, 60 ms entre elas); "CORREU" em tinta falhada | 500 ms |
| **Dar as cartas** | 3 cartas para cada lugar, uma por vez, na ordem do jogo (60 ms entre elas); a vira gira no fim | ~900 ms |
| **Carta voando** | Do lugar de quem jogou até a frente dele no centro; curva leve, giro final de ±6° (sorteado pelo `seq`, igual em todos), sombra que encolhe no pouso. **Manilha:** pousa com um "tapa" (achata 6% e volta). **Zap:** tapa + uma onda de ar. **Manilha contra manilha:** as duas trombam. **Coberta:** chega virada, sem tapa | 260 ms |
| **Vaza recolhida** | A vencedora em destaque por 300 ms; as 4 deslizam para o lado de quem levou e viram uma pilhinha; a casinha da vaza se pinta | 450 ms |
| **Tentos a giz** | Cada tento é um risco desenhado (`stroke-dashoffset`) com borda irregular | 90 ms por tento |
| **Segurar para ver** | As cartas viram juntas e sobem acima do dedo; ao soltar, voltam. Só no próprio celular, mudo | 120 / 80 ms |
| **Sua vez** | A linha "Sua vez" acende e as costas da mão "respiram" uma vez | 300 ms, uma vez |
| **Vez dos outros** | Anel de giz branco respirando no avatar da vez | ciclo de 2 s |
| **Manilhas** | O "PA!" ao abrir a mão, no estilo da Config (2.6): só no próprio celular, mudo. O completo na 1ª abertura de cada mão, o curto ao reabrir; da mais fraca para a mais forte; até 30 partículas. Web Animations para o PA; depois, o laço calmo em CSS enquanto o dedo segura. Camadas já montadas e escondidas: abrir só mostra; soltar apaga tudo na hora | PA de 0,6 s (pica-fumo) a 1,4 s (zap), curto de 0,3 a 0,6 s; laço ≤ 2 Hz |
| **Esperando…** | O lugar esmaece; "Esperando Duda…" a giz com reticências que andam (1 passo/s) | 300 ms |
| **Troca de lugar / retorno / "está assistindo"** | Carimbo pequeno no alto da mesa; o nome da plaquinha troca com um giro; o número do selo "👀 N" muda com um pulo | 1,6 s |
| **Mão de onze** | A luz cai (véu de 40% nas bordas), faixa "MÃO DE ONZE", painel Jogar/Correr | 600 ms |
| **Mão de ferro** | Escurece mais, gongo e silêncio, faixa "MÃO DE FERRO" | 800 ms |
| **Fim da partida** | Lousa grande no meio, sublinhado duplo, confete na cor da vencedora | 2,5 s; um toque pula |

### 5.4 Arremessos: trajetória e camada

- **Do lugar de quem jogou ao do alvo, na tela de cada um** (eu sempre embaixo): o mesmo tomate
  faz caminhos diferentes em cada tela, sempre coerente com a mesa de verdade.
- Curva de Bézier quadrática com o ponto de controle **puxado para a borda da mesa**; altura de
  30% da distância; 650 ms com leve aceleração no fim.
- **Impacto na plaquinha do alvo**, nunca nas cartas; a mancha não passa de 24 px da plaquinha.
- **Camada:** acima do tampo e das plaquinhas, **abaixo da mão, das cartas jogadas, dos botões e
  dos carimbos**, com `pointer-events: none`.
- **Sem React a cada quadro:** elementos criados e removidos pelo `efeitos.ts`, como os
  "fantasmas" do Sudoku.

### 5.5 Movimento reduzido

Vale com `prefers-reduced-motion: reduce`, o "reduzir movimento" do sistema (a mesma função
`movimentoReduzido()` do Papelito; sem ajuste próprio na Config, [18]). **Nada escala, desliza, gira ou treme: tudo esmaece** (100 a
250 ms).

| Efeito | Reduzido |
|---|---|
| Carimbo | Aparece no tamanho final, esmaecendo; sem tremor nem pó |
| Carta voando | Esmaece na mão e aparece no centro (150 ms) |
| Vaza | O destaque aparece; as cartas esmaecem e a pilhinha aparece |
| Tentos | Os riscos aparecem de uma vez (o som do giz continua) |
| Dar as cartas | As cartas aparecem nos lugares |
| Manilhas | Sem PA, sem partículas e sem laço: a manilha aparece no estado parado do estilo (2.6); na Carta rara, só esmaece. A vibração fica |
| Arremesso | Sem voo: o objeto aparece já na plaquinha do alvo, parado, e some em 1 s |
| Segurar para ver | Troca direta entre verso e frente |
| Fim da partida | Só o texto, sem confete |

**Ficam:** sons, cores, vibração e o estado final.

### 5.6 Catálogo de sons

Todos **originais e sintetizados** (Web Audio, 0 KB, offline), sobre o motor do Papelito e do
Sudoku: `AudioContext` criado no primeiro toque, troca do contexto emperrado depois de ligação no
iPhone, suspensão ao sair da tela, cadeia vozes → mestre → compressor, rajada (o mesmo som em
menos de 60 ms toca a 60%), teto de vozes e **"som é enfeite: nada lança erro para o jogo"**.

| Item | Papelito | Sudoku | Truco | Por quê |
|---|---|---|---|---|
| Sessão de áudio no iPhone | `playback` | `ambient` | **`playback`, sempre** (sem ajuste: quem quer silêncio desliga o Som, [18]) | Jogo de mesa barulhento: o grito precisa sair |
| Mestre | 0,9 | 0,7 | **0,8** | Vários celulares juntos já somam volume |
| Escala | — | Pentatônica de Ré | **Golpes sem escala; acordes em Sol maior** (aceito, fim) | Percussão de mesa, não sino |
| Agendado pelo servidor | — | Não | **Sim, S2 e S3** | Coro em vez de eco |
| Teto de vozes | — | 60 | **48**, mais o limite de 3 arremessos no ar | Arremessos em rajada |

**Blocos novos** (além de `tom`, `sopro`, `tum` e `coracao`):
- **`baque`:** a carta na madeira. Triângulo 150→90 Hz (60 ms) + ruído passa-baixa 900 Hz (25 ms).
- **`estalo`:** o "flick" do papel cartão. Ruído passa-alta 2,5 kHz, 18 ms.
- **`torcida`:** o "uooo" do boteco, sem voz sintetizada: ruído rosa por 3 filtros passa-banda
  (350, 800 e 2.400 Hz) subindo de 300 para 900 Hz, com tremolo de 6 Hz.
- **`eco`:** atraso de 120 ms com retorno de 0,3, só no zap e no DOZE.
- **`giz`:** ruído passa-banda 3,5–5 kHz com modulação irregular.

"Rel." é o volume percebido, com o fim da partida = 100.

| Som | Receita | Duração | Nível | Rel. |
|---|---|---|---|---|
| **`embaralhar`** | 30 `estalo` acelerando (40 → 12 ms) + um "frrrr" de ponte | ~700 ms | S1 | 35 |
| **`dar`** | Um `estalo` por carta, `variar ±5%` | 18 ms cada | S1 | 20 |
| **`vira`** | `estalo` + `baque` baixinho | 60 ms | S1 | 25 |
| **`bater`** | `baque`, `variar ±4%` | 80 ms | S1 | 40 (referência) |
| **`coberta`** | Ruído passa-baixa 600 Hz deslizando, sem golpe | 120 ms | S1 | 20 |
| **`tapa`** (manilha) | `baque` 1,4× + ruído 1,5 kHz (a palma da mão) | 120 ms | S2 | 60 |
| **`zap`** | `tapa` + `eco` + grave de 55 Hz | 400 ms | S2 | 75 |
| **`trombada`** | Dois `tapa` a 30 ms | 150 ms | S2 | 65 |
| **`vaza`** | Ruído deslizando (2 kHz → 800 Hz) + `baque` pequeno | 200 ms | S1 | 30 |
| **`melou`** | Dois `baque` iguais, 120 ms entre eles | 250 ms | S2 | 35 |
| **`truco`** | Golpe (seno 60 Hz caindo + caixa 1,8 kHz) + `torcida` de 700 ms | ~900 ms | S2 | 85 |
| **`seis` / `nove` / `doze`** | O mesmo, golpe 3, 6 e 9 semitons acima e torcida mais longa; DOZE com `eco` e prato | 1,0–1,3 s | S2 | 88 / 91 / 95 |
| **`aceito`** | Acorde curto de Sol maior em dente-de-serra filtrado: um "pam!" de metais | 300 ms | S2 | 55 |
| **`corro`** | Assobio de ruído descendo + `baque` macio. **Sem risada** | 450 ms | S2 | 45 |
| **`giz`** | 70 ms, `variar ±6%` | 70 ms | S2 | 25 |
| **`suaVez`** | Bloco de madeira (triângulo 1,2 kHz). Só no meu celular | 30 ms | S1 | 25 |
| **`esperando`** | Duas notas descendo (Ré5, Si4), macias | 400 ms | S2 | 30 |
| **`sentou`** (troca de lugar / retorno) | Sininho de balcão duas vezes | 500 ms | S2 | 40 |
| **`maoDeOnze`** | Ambiente abafado + `coracao` lento, **8 batidas e para** | ~6 s | S3 | 45 |
| **`maoDeFerro`** | Gongo grave (82 Hz + parciais inarmônicas) e silêncio | 2 s | S3 | 55 |
| **`fimDaPartida`** | Palmas + 2 compassos de batucada + acorde final de Sol maior + `torcida` | ~3,5 s | S3 | **100** |
| **`recusado`** | "Tuc" abafado; no máximo 1 a cada 200 ms | 50 ms | S1 | 15 |
| **Arremessos** | `woosh` no voo + `splat`, `craque`, `plim`, `plaft`, `mua`; emojis com `pop` | 0,6–1,0 s | S1 | 20–30 |

**Quem toca o quê** (quem assiste ouve o mesmo que a mesa; a `suaVez` nunca):
- **Em todos, agendado (5.1):** gritos, aceito, corro, tapa/zap/trombada, melou, vaza, giz,
  esperando, sentou, mão de onze, mão de ferro, fim.
- **Só no meu celular:** `suaVez`, `recusado`, escolher carta, segurar para ver e o PA das
  manilhas (os dois mudos: um som contaria à mesa que você tem manilha).
- **Bater carta comum:** em todos (é o ritmo da mesa), mas a **60%** nos celulares que não
  jogaram, para 5 aparelhos não somarem um estrondo.
- **Arremessos e emojis:** em todos, com os limites de [16].

**Anti-cansaço:** `variar` e ruído sorteado nos sons frequentes; rajada; teto de vozes.

### 5.7 Vibração (só Android; no iPhone a web não vibra)

| Evento | Padrão | Quem |
|---|---|---|
| Sua vez | `15` ms | Só quem joga |
| Pedido contra a minha dupla | `[30, 40, 30]` | Só a dupla desafiada |
| Mão de onze (minha dupla decide) | `[20, 80, 20]` | Só a dupla com 11 |
| Fui acertado por um arremesso | `12` ms | Só o alvo (desliga junto com os sons de arremesso) |
| Manilha na mão (o PA, 2.6) | Crescente da pica-fumo (um toque curto) ao zap (o mais longo), um padrão por estilo e por PA completo ou curto | Só o dono da mão, ao abrir; só a manilha mais forte; para ao soltar |
| Ganhei a mão | `15` ms | A dupla que ganhou |
| Fim da partida | `[20, 60, 40]` | Todos |

No máximo uma vibração por evento e 60 ms entre vibrações; só onde existe `navigator.vibrate`;
sem ajuste próprio: segue o Som da Config (desligado = sem vibração; "Sem arremessos" tira também
a do arremesso); todo evento que vibra também tem som e imagem, menos o PA das manilhas, que é
mudo de propósito (2.6) e tem só a imagem.

---

## 6. Legibilidade e acessibilidade

| Elemento | Tamanho |
|---|---|
| Carta na mão | 104 px de largura em 360 px (84 px em 320 px); valor 30% da largura (31 px), naipe 20% |
| Carta aberta (segurando) | até 1,1× a carta da mão em telas de até 360 px (1,2× acima), sobrepostas com passo de 0,62× a largura; topo nunca acima das cartas da mesa |
| Carta na mesa | 64 px; valor 19 px |
| Vira | 48–56 px de largura |
| Nomes | Nunito 700, 16 px; nada abaixo de 14 px |
| Número do placar | Shantell Sans 700, `tabular-nums`: **25 px** na lousa da partida (22 px em 320, a lousa só com forma e número), 44 px na lousa grande do fim. Os 32 px pedidos em 2.8 não cabem com os nomes na lousa de 44 px do orçamento de altura (56 px em 360 × 780, com a moldura): decisão da revisão final |
| Botão TRUCO | 72 px (64 px em 320 × 600) |
| Botões de resposta e da mão de onze | ≥ 56 px de altura, largura de 1/3 ou 1/2 da tela, no máximo 2 linhas (nomes curtos) |
| Objetos de arremesso e botão de som na roda | 48 px |
| Plaquinha (alvo do arremesso) | a plaquinha inteira, ≥ 44 px, mesmo com avatar de 40 px |
| Marcadores das vazas | um alvo só, 44 px de altura |
| Qualquer alvo de toque | ≥ 44 px (caixa invisível onde o desenho é menor) |

- **Contraste:** texto ≥ 4,5:1 em todo fundo, **nas duas mesas**; carta 9,5:1 sobre o feltro e
  11:1 sobre a madeira; cores de dupla ≥ 4,88:1 sobre feltro, madeira, lousas e azulejo (o pior é
  o azul no feltro), e nunca sobre a carta (2.5).
- **Nunca só cor:** dupla = cor + forma (● ◆) + nome + posição; vaza = forma ou "="; manilha =
  efeito do estilo (no Naipe vivo, o elemento do naipe e a altura de 4 a 16 px; na Carta rara, a
  moldura e 1 a 4 brilhos, 2.6) + faixa com o apelido; vez = anel + a linha "Vez de…"; pedido =
  carimbo + faixa com o nome. Daltonismo simulado (2.5).
- **Leitor de tela:** cada carta lida como "Rei de paus, manilha, zap", com as ações "Jogar" e
  (2ª e 3ª vazas) "Jogar coberta"; região `aria-live` com os textos de `anuncios.ts` para S2 e
  S3 ("Ana pediu truco", "Bia levou", "Edu entrou no lugar de Duda", "Edu está assistindo").
  O selo é lido como "1 pessoa assistindo: Edu". Arremessos não são lidos
  (são enfeite). **Meta mínima: jogar uma mão inteira com TalkBack.**
- **Segurar é a regra, com saída:** **"Mostrar a mão sem segurar"** (Config, desligado), uma
  opção só que
  junta duas coisas: **a mão à vista sem segurar** e **os gritos com um toque e confirmação**.
  Com ela, as cartas ficam de face e o jogo usa o modelo do estudo: **tocar levanta** a carta
  (com "Jogar" e, na 2ª e 3ª vazas, "Coberta" ao lado), **tocar de novo ou deslizar para cima
  joga**. O texto da opção avisa que o vizinho vai ver as cartas e que o TalkBack as lê em voz
  alta (sugere fone de ouvido).
- **A web não sabe se há leitor de tela ligado**, então o modo **não liga sozinho**: o Como jogar
  ([4]) tem uma linha "Usa leitor de tela? Ligue 'Mostrar a mão sem segurar' na Config." Mesmo
  sem a opção,
  o `BotaoFirme` aceita Enter, Espaço e o clique do leitor de tela (`click` com `detail === 0`,
  [8]), porque o TalkBack ativa com um clique simulado e nunca encheria o anel de 0,15 s.
- **Toque firme e não segurar longo:** os botões de grito pedem só ~0,15 s, que quem tem tremor
  ou pouca força consegue; um roçar acidental não chega lá.
- **Movimento reduzido** (5.5), pelo ajuste do sistema. Nada pulsa acima de 2 Hz, nada pisca
  mais de 3 vezes por segundo.
- **Naipes** sempre desenhados grandes, em formas bem diferentes (sem opção de 4 cores, [18]).
- **Destro ou canhoto:** a mão abre onde o dedo encosta ([7]); TRUCO e 😀 ficam nos mesmos lados
  para todos.
- **Tamanho de fonte do sistema** na interface (rem); as cartas escalam pela largura da tela.

---

## 7. Como fica bom no celular de verdade (técnico)

### 7.1 Em resumo

| Tema | Decisão |
|---|---|
| **Motor** | Pasta `motor/` **pura** (sem DOM, React nem contrato da sala): baralho de 40, vira e manilhas, força, vazas e empates da UFFS, escada, mão de onze e de ferro, placar. 100% de cobertura |
| **Regras online** | `regras.ts` no formato `RegrasOnline` (como o Papelito): lugares, anfitrião, fila de próximo, quem pode o quê, pausa de quem caiu, sentar no lugar, revanche, eventos. **Só online** |
| **Visão** | `visao.ts`, a única saída do estado: cada um sentado recebe só as próprias cartas e a mesa pública; **quem assiste recebe as 4 mãos** (se o anfitrião não desligou; nunca na mão de ferro), e quem senta passa a receber só a do lugar. Ações apontam **a posição na mão** (0, 1, 2), nunca um id de carta. Teste de propriedade em milhares de partidas sorteadas |
| **Sorteio** | A sala passa a sortear com `crypto.getRandomValues` (53 bits) em vez de `Math.random`. Sem conferência do baralho (decisão 13) |
| **Sem relógio de jogada** | O único `prazo` do Truco é o **intervalo entre mãos** (~3 s), para dar as cartas sozinho. Ninguém joga pelo outro |
| **Quem cai** | A pausa é **calculada da presença**, sem gravar nada no estado do jogo, com uma **tolerância de saída de 15 s**: a sala grava `foraDesde` de cada um no armazenamento e o entrega às regras; só conta como fora quem está ○ há 15 s ou mais. A sala ganha uma **conferência de presença** opcional para notar o celular que sumiu sem avisar |
| **Arremessos** | Canal novo e genérico da sala: **mensagens efêmeras** (não gravadas, não mudam o estado), com limite de taxa no servidor |
| **Anúncios** | "E entrou no lugar de D" vem de um evento das regras; "Olha quem voltou: D!" vem de um aviso efêmero da sala quando alguém retoma um lugar; "E está assistindo" sai da comparação de `assistindo` entre duas visões, só com a partida andando |
| **Catálogo** | `jogadores: { min: 4, max: 4 }`: o texto "4 jogadores" já sai do `textoJogadores` de hoje |
| **Som** | Motor do Papelito/Sudoku. **O Truco é o 3º jogo com som**: momento de extrair o motor para `src/core/som/` (decisão 16 do Sudoku). Papelito e Sudoku migram depois, em passo separado |
| **Tela acesa** | `telaAcesa.ts` do Sudoku (vai para `src/core/` junto), ligado durante a partida: diminui as quedas falsas por tela bloqueada |
| **Toques** | Área da mão com `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none` e *pointer capture*, **recuada 28 px de cada lateral** (o "voltar" do sistema começa ali): segurar para ver, escolher, subir e soltar; toque firme nos botões de grito, que também aceitam Enter, Espaço e o clique do leitor de tela |
| **Cartas** | SVG próprio: faces montadas de peças (`<symbol>` de naipes, valores e as 3 figuras), reutilizadas com `<use>` |

### 7.2 Os módulos de `src/games/truco/`

```
src/games/truco/
  manifest.ts              (já existe) jogadores { min: 4, max: 4 }, descrição nova, icone, carregar
  jogo.tsx                 liga tudo: kit.sala, useSala, roteiro, som, tela acesa, "voltar"

  motor/                   PURO: não importa nada de fora do motor/
    cartas.ts              Posto, Naipe, Carta ('7c'), BARALHO (40), ordem comum, ciclo da vira
    baralho.ts             embaralhar(aleatorio) Fisher-Yates, dar(baralho) → 4 mãos + vira
    forca.ts               manilhaDa(vira), forca(carta, vira), comparar
    vaza.ts                vencedor da vaza (a melhor de cada dupla), quem abre a próxima
    mao.ts                 a mão inteira: jogar, cobrir, pedir, responder, onze, ferro, fim
    escada.ts              próximo valor, quem pode aumentar, quanto vale correr, pedido inútil
    placar.ts              somar tentos, fim da partida (12)
    *.test.ts

  regras.ts (+ .test)      RegrasOnline: estado, lerAcao, aplicar, prazo
  visao.ts (+ .test)       o que cada um vê; teste de propriedade "nunca vaza"
  consultas.ts (+ .test)   derivados para a tela: botões possíveis, manilhas, "vez de Fulano",
                           posição de cada lugar na MINHA tela (eu embaixo)
  roteiro.ts (+ .test)     eventos novos → sons, vibração, animações e quando (5.1, 5.2)
  arremessos.ts (+ .test)  catálogo de objetos e emojis e lerEfemero
  anuncios.ts (+ .test)    textos dos carimbos e da região aria-live
  textos.ts                todas as frases (só o vocabulário do jogo, decisão 19) e nomeCurto()
  som.ts                   as vozes da 5.6 sobre src/core/som/
  efeitos.ts               carimbo, voo, vaza, giz, arremesso (Web Animations)
  preferencias.ts          as 4 opções da Config [18]: mesa, som, manilhas (estilo), mão sem segurar
  truco.css                tokens do Boteco (prefixo tc-), feltro por padrão e .tc-mesa-madeira
  cartas/                  SVG das faces e do verso (peças + montagem)
  manilhas/                PURO (2.6): roteiro.ts (estilos, receitas e plano do PA, memória do
                           completo/curto, forcaNaMao), naipeVivo.ts, cartaRara.ts; + testes
  componentes/manilhas/    a fachada do PA: CartaNaMao, FundoDoPA, CeuDoPA (CartaNaMao.tsx),
                           tocarPA (pa.ts), carregarEstilo (estilos.ts); o Naipe vivo vai junto
                           com o Truco, a Carta rara num pedaço à parte (import())
  componentes/             Mesa, Mao, Carta (memo), Lousa, Plaquinha, BotaoFirme, Carimbo,
                           CamadaDeArremessos, SeloAssistindo
  telas/                   ArrumandoAMesa, Partida, FimDaPartida, RegrasDestaMesa, ComoJogar, Config
```

- **`motor/` separado de `regras.ts`:** o motor sabe Truco; as regras sabem sala (quem é quem,
  presença, anfitrião, eventos). O motor vira a base do Mineiro depois.
- **Mineiro depois:** `forca.ts` recebe a função das manilhas e `escada.ts` a tabela de valores
  como parâmetros (`Variante`). Na v1 só existe `PAULISTA`.

### 7.3 O motor

**Cartas:** texto de 2 caracteres, posto + naipe: `'4o'`, `'Qc'`, `'Ap'` (`o` ouros, `e` espadas,
`c` copas, `p` paus).

```ts
type Posto = '4' | '5' | '6' | '7' | 'Q' | 'J' | 'K' | 'A' | '2' | '3';   // ordem comum e ciclo da vira
type Naipe = 'o' | 'e' | 'c' | 'p';                                       // entre manilhas: o < e < c < p
type Carta = `${Posto}${Naipe}`;
```

**Força:** `manilhaDa(vira)` é o posto seguinte no ciclo `4 → 5 → 6 → 7 → Q → J → K → A → 2 → 3 →
4`. Comum = índice do posto (4 = 0 … 3 = 9); manilha = 10 + índice do naipe (ouros 10, espadas
11, copas 12, **zap 13**). Fora das manilhas o naipe não conta. **Carta coberta tem força −1**:
perde de qualquer aberta; duas cobertas empatam.

**Vaza:** ganha a dupla da maior carta; se as maiores das duas duplas empatam, a vaza empata;
dois parceiros empatados no topo, a vaza é da dupla. **Quem abre a próxima:** quem jogou a carta
vencedora; com parceiros empatados no topo, **quem jogou primeiro** dos dois; depois de vaza
empatada, quem abriu a empatada (Pagat).

**A mão**, com os empates da UFFS:

| Vazas | Resultado |
|---|---|
| A ganha a 1ª e a 2ª | A leva (não há 3ª) |
| Empata a 1ª | Quem ganhar a 2ª; se empatar a 2ª também, quem ganhar a 3ª |
| A ganha a 1ª, empata a 2ª | A leva (não há 3ª) |
| A ganha a 1ª, B a 2ª, empata a 3ª | A (quem ganhou a 1ª) |
| Empatam as três | **Ninguém pontua** |

- **Coberta** só na 2ª e na 3ª vazas; na 1ª, `AcaoInvalida`.
- **Mão de ferro:** ninguém vê as próprias cartas; joga pela posição. **Empate nas três: dá as
  cartas de novo, ainda em mão de ferro.**

**Escada:**

| Valor da mão | Pedido seguinte | Correr do pedido dá ao outro |
|---|---|---|
| 1 | TRUCO (3) | 1 |
| 3 | SEIS | 3 |
| 6 | NOVE | 6 |
| 9 | DOZE | 9 |
| 12 | — | — |

- Pede **quem está na vez, antes de jogar a carta**. A primeira resposta da dupla desafiada vale
  (com o `seq`, a segunda é recusada).
- **Alternância:** depois de um pedido aceito, só a dupla que aceitou pode pedir o próximo
  (`podeAumentar`). Na resposta, "aumentar" devolve a pergunta.
- **Pedido inútil não existe** (decisão 8b): `pedidoInutil(placar, dupla, valorSeGanhar)` é
  verdade quando `placar[dupla] + valorSeGanhar ≥ 12`, isto é, a dupla já fecharia o jogo
  ganhando a mão sem subir. O `valorSeGanhar` muda conforme o momento:
  - **pedir na própria vez:** `mao.valor` (o valor que está valendo);
  - **responder a um pedido** (o botão de aumentar): `pedido.valor`, porque, aceitando, a mão já
    passa a valer isso. Durante um pedido aberto `mao.valor` ainda é o valor antigo e daria a
    conta errada: com 9 pontos respondendo a um TRUCO, 9 + 1 < 12 mostraria o SEIS!, mas 9 + 3 ≥
    12, então o SEIS! some.

  A leitura mais restritiva (`placar + novoValor ≥ 12`, em que quem tem 9 nunca poderia trucar)
  fica registrada numa linha da tabela de testes, para trocar com uma linha se a mesa reclamar.
- Na mão de onze e na de ferro não há pedido.

**Mão de onze e de ferro:** exatamente uma dupla com 11 → fase `decisaoOnze`: cada um da dupla
recebe a própria mão e a do parceiro (a tela mostra um conjunto de cada vez, [11]) e qualquer um
dela decide **Jogar** (vale 3) ou **Correr** (o outro leva 1); a primeira
decisão vale. As duas com 11 → mão de ferro; quem ganha a mão ganha a partida.

**Placar:** 12 tentos fecham a partida (o placar mostra no máximo 12). O mão gira a cada mão no
sentido do jogo. Sem "VIROU!" (9.1): não há `virou` nem evento de virada.

**Embaralhar:** Fisher-Yates de trás para frente, `j = floor(aleatorio() × (i + 1))`. Com 53 bits,
o viés para n ≤ 40 é menor que 4 × 10⁻¹⁵: o contrato não precisa de `ctx.inteiro(n)`. Embaralha **a
cada mão**; as cartas saem uma por vez a partir de quem está depois de quem deu; a vira é a carta
seguinte do monte.

### 7.4 Estado e ações

```ts
interface EstadoDoTruco {
  versao: 1;
  fase: 'mesa' | 'partida' | 'fim';
  lugares: (string | null)[];     // 4 lugares; id de jogador da sala; dupla = lugar % 2 (0 azul, 1 laranja)
  fila: string[];                 // "de próximo", em ordem
  placar: [number, number];       // tentos por dupla
  numeroDaMao: number;
  maoInicial: number;             // lugar do "mão" da mão atual
  mao: Mao | null;
  pedidoDeLugar: { quem: string; lugar: number; recusadoEm: number | null } | null;  // quem: qualquer espectador
  espectadoresVeemMaos: boolean;  // padrão true (decisão 10b); só o anfitrião troca
  seq: number;                    // sobe só com ações que mudam a mão ou a fase (abaixo)
  eventos: Evento[];              // os últimos 16, para os efeitos (5.1)
}

interface Mao {
  vira: Carta;
  monte: Carta[];                  // SEGREDO, nunca sai do servidor
  maos: (Carta | null)[][];        // por lugar, 3 posições fixas (null = já jogada)
  vazas: { abriu: number; jogadas: { lugar: number; carta: Carta; coberta: boolean }[];
           vencedor: 0 | 1 | 'empate' | null }[];
  vez: number;
  valor: 1 | 3 | 6 | 9 | 12;
  podeAumentar: 0 | 1 | null;      // null: qualquer dupla pode trucar na sua vez
  pedido: { valor: 3 | 6 | 9 | 12; dupla: 0 | 1; quem: number; voltaPara: number } | null;
  especial: null | 'onze' | 'ferro';
  decisaoOnze: 0 | 1 | null;       // dupla que ainda decide
  fim: { vencedor: 0 | 1 | null; tentos: number; motivo: 'vazas' | 'correu' | 'empate' } | null;
  fechouEm: number | null;         // ctx.agora do fim, para o intervalo entre mãos
}

type Evento = { seq: number; em: number } & (
  | { tipo: 'deu' } | { tipo: 'jogou'; lugar: number; carta: Carta | null }   // null = coberta
  | { tipo: 'pediu'; lugar: number; valor: 3 | 6 | 9 | 12 }
  | { tipo: 'respondeu'; lugar: number; resposta: 'aceito' | 'corro' }
  | { tipo: 'vaza'; vencedor: 0 | 1 | 'empate' } | { tipo: 'fimDaMao'; vencedor: 0 | 1 | null; tentos: number }
  | { tipo: 'onze'; dupla: 0 | 1 } | { tipo: 'decidiu'; lugar: number; jogar: boolean }
  | { tipo: 'ferro' } | { tipo: 'sentou'; lugar: number; quem: string; saiu: string | null }
  | { tipo: 'fimDaPartida'; vencedor: 0 | 1 } | { tipo: 'encerrada' }
  | { tipo: 'visaoDosEspectadores'; ver: boolean });
```

**Ações** (`lerAcao` valida a forma; `aplicar` valida o resto):

| Ação | Quem pode | Quando |
|---|---|---|
| `sentar { lugar }` | Quem não tem lugar | `mesa` (lugar vazio) **ou** `partida` com o dono do lugar fora há ≥ 15 s (7.6) |
| `levantar` | Quem tem lugar | `mesa` ou `fim` ("Dar meu lugar" e o Sair de [19]) |
| `mover { jogador, lugar \| null }` | Anfitrião | `mesa` (troca, move ou manda assistir) |
| `sortearDuplas` | Anfitrião | `mesa`, com 4 sentados |
| `entrarNaFila` / `sairDaFila` | Quem não tem lugar | Qualquer fase |
| `comecar` | Anfitrião | `mesa`, com 4 sentados, todos ● |
| `jogar { indice, coberta, seq }` | O jogador da vez | Sem pedido aberto, sem decisão de onze, sem pausa |
| `pedir { seq }` | O jogador da vez | Pedido permitido (7.3) |
| `responder { resposta: 'aceito' \| 'corro' \| 'aumentar', seq }` | A dupla desafiada (qualquer um) | Pedido aberto |
| `decidirOnze { jogar, seq }` | A dupla com 11 | `decisaoOnze` |
| `pedirLugar { lugar }` / `cederLugar` / `manterLugar` | Qualquer espectador / o dono atual | `partida` (7.6) |
| `revanche` | Anfitrião | `fim`, com a mesma condição do `comecar` (4 sentados e todos ●), contando os lugares vazios que a fila vai preencher com os primeiros **presentes** |
| `mudarMesa` | Anfitrião | `fim` → `mesa` |
| `encerrar` | Anfitrião | `partida` → `mesa`, placar zerado |
| `verMaosEspectadores { ver }` | Anfitrião | Qualquer fase; vale na próxima transmissão (que sai na hora) |
| `prazo` | Só `AUTOR_DA_SALA` | `partida` com `mao.fim` e o intervalo vencido (7.6) |

- **`seq` nas ações de jogo:** `seq` diferente do atual é recusado ("A mesa mudou"). Resolve toque
  duplo, dois parceiros respondendo juntos e ação velha depois de reconectar. **O `seq` só sobe
  com o que muda a mão ou a fase:** `jogar`, `pedir`, `responder`, `decidirOnze`, `sentar` no
  lugar de outro, `cederLugar`, o `prazo` (mão nova) e `comecar`, `revanche`, `encerrar`,
  `mudarMesa`. Fila (`entrarNaFila`, `sairDaFila`), `pedirLugar`, `manterLugar` e
  `verMaosEspectadores` **não exigem nem mudam** o `seq`: um espectador entrando na fila no instante em que alguém solta a carta não faz
  a jogada voltar com "A mesa mudou".
- **Pausa:** com algum sentado fora há ≥ 15 s (`esperando` não vazio), `jogar`, `pedir`,
  `responder` e `decidirOnze` são recusadas. `sentar`, `cederLugar`, `encerrar` e o `prazo`
  continuam valendo.
- **Anfitrião:** o primeiro da lista da sala que está ● **ou fora há menos de 15 s**
  (`anfitriao(jogadores, agora)` próprio do Truco, a partir do do Papelito); pode estar só
  assistindo. Um tropeço de rede não troca o anfitrião; 15 s fora, sim; voltando, o papel volta.
- **Fila:** quem senta sai da fila; quem toca Sair manda `sairDaFila` antes ([19]). A sala não
  avisa quem saiu, então a fila **pula quem está ○** (a visão marca essas pessoas, e a tela as
  mostra apagadas). Na `revanche`, os lugares **vazios** recebem os primeiros **presentes** da
  fila, cada um com um evento `sentou`; um sentado ○ **nunca** é trocado sozinho.

### 7.5 Visão por jogador e espectador

**Regra de ouro:** só `visao.ts` monta o que sai, e ela **constrói** a visão campo a campo (nunca
`{ ...estado }` escondendo depois, que é como um campo novo vaza sem ninguém perceber).

**Quem assiste vê as mãos** (decisão 10b, 9.1). O servidor manda as 4 mãos **só a quem não tem
lugar**, e só com `espectadoresVeemMaos` ligado e fora da mão de ferro. Quem está sentado nunca
recebe `maos`, nem a do parceiro (fora da `decisaoOnze`). A visão é montada **por quem pede, a
cada transmissão**: no instante em que alguém senta (`sentar`, `cederLugar`, a fila na revanche),
a próxima visão dele já sai só com a mão daquele lugar; quem levanta ou perde o lugar passa a
receber as 4 (se a opção estiver ligada e fora da mão de ferro).

| O quê | Eu (sentado) | Meu parceiro | Adversários | Quem assiste (opção ligada) | Quem assiste (desligada) |
|---|---|---|---|---|---|
| Minhas 3 cartas | ✅ (mão de ferro: só "3 viradas") | ❌ (só na `decisaoOnze`) | ❌ | ✅ as 4 mãos (mão de ferro: ❌) | ❌ |
| Quantas cartas cada um tem | ✅ | ✅ | ✅ | ✅ | ✅ |
| Vira, cartas abertas, placar, valor, pedido | ✅ | ✅ | ✅ | ✅ | ✅ |
| Carta coberta jogada | ✅ só a minha | "coberta" | "coberta" | ✅ a face, marcada coberta | "coberta" |
| Cartas não jogadas (quem correu, fim da mão) | Só as minhas | ❌ | ❌ | ✅ | ❌ |
| Quem está assistindo (`assistindo`) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Monte | ❌ | ❌ | ❌ | ❌ | ❌ |
| Eventos | Filtrados pela mesma regra (o `jogou` coberto leva `null`, menos para quem assiste com a opção ligada) | | | | |

```ts
interface VisaoDoTruco {
  eu: string; meuLugar: number | null; anfitriao: string | null;
  fase; placar; numeroDaMao; seq; fila: string[];
  lugares: { id: string | null; ausente: boolean }[];   // ausente: fora há ≥ 15 s; nomes vêm de sala.jogadores; dupla = lugar % 2 (revisão final: fora da visão; com 16 na sala passava 7 bytes dos 2 KB)
  mao: null | {
    vira: Carta; vez: number; valor: number; pedido; podeAumentar; especial; decisaoOnze; fim;
    vazas: { abriu: number; jogadas: { lugar: number; carta: Carta | null }[]; vencedor }[];
    minhas: (Carta | null)[] | { viradas: number };   // ferro: só quantas
    parceiro: Carta[] | null;                          // só na decisaoOnze, só para a dupla
    maos: (Carta | null)[][] | null;                   // SÓ para quem não tem lugar, com a opção ligada e fora do ferro
    restantes: number[];                               // cartas na mão por lugar
  };
  assistindo: string[];       // ids de quem está na sala sem lugar: o selo "👀 N assistindo" e os nomes
  espectadoresVeemMaos: boolean;
  esperando: number[];        // lugares com dono fora há ≥ 15 s (calculado da presença e de foraDesde)
  podeSentar: number[];       // para quem assiste
  primeiroDaFila: string | null;   // 1º de próximo presente: destaque no lugar vago e no "Sentar no lugar"
  filaFora: string[];         // quem está na fila mas ○ (aparece apagado, é pulado)
  pedidoDeLugar; eventos: Evento[];
}
```

- **Ações por posição, não por carta:** nada na visão liga um identificador a uma carta escondida
  (o cuidado da Fase 3, 3.3).
- **O risco do 2º aparelho:** um jogador pode abrir a sala num segundo celular, como espectador,
  e ver tudo. O app não tem como provar quem é quem; a proteção é a da mesa de verdade: o selo
  **"👀 N assistindo"** está sempre à vista, com os nomes ([6]), o aviso "Fulano está assistindo"
  aparece em todos, e o anfitrião pode desligar a visão das mãos (`verMaosEspectadores`).
- **Segurar para ver é só tela:** as cartas estão na visão do dono, como na mão real (e as 4 mãos
  na visão de quem assiste, que também segura para ver, [15]). Na mão de
  ferro elas **não estão** na visão de ninguém até serem jogadas: "às cegas de verdade" vale
  também contra quem abrir as ferramentas do navegador.

### 7.6 Quem cai, quem senta, quem volta

**Sem relógio de jogada** (decisão 5). O `prazo(estado)` do Truco devolve `mao.fechouEm +
INTERVALO_ENTRE_MAOS_MS` (~3 s) quando a mão acabou, e `null` no resto do tempo. No alarme, a sala
aplica `{ tipo: 'prazo' }` e as regras **dão a próxima mão** (ou fecham a partida). É idempotente:
se a fase já mudou ou o horário não chegou, `AcaoInvalida`, e a sala não insiste (`prazoTentado`
em `proximoAlarme`). **O relógio só dá as cartas.**

**A pausa é calculada, não gravada, e tem tolerância.** No iPhone, o Safari derruba o WebSocket
quando a tela bloqueia ou a pessoa troca de app: a sala recebe `webSocketClose`, transmite na
hora e todos veem a pessoa como ○. Se a pausa saísse direto do ○, quem bloqueia a tela 3 s para
ler uma mensagem faria aparecer "Esperando Duda…" e, ao voltar, o carimbo de retorno; pior, um
espectador poderia sentar no lugar de quem só bloqueou a tela. A "graça" de 60 s do
`SINAL_VALIDO_MS` não ajuda: ela só vale para conexão que some sem avisar, não para fechamento
limpo. Por isso uma **tolerância de saída** (`TOLERANCIA_DE_SAIDA_MS = 15 000`):
- **A sala** grava `foraDesde[id]` no armazenamento `kv` (não na memória: a sala hiberna) quando
  a última conexão de alguém fecha ou vence, e apaga quando ele reconecta. Ela entrega esse valor
  às regras num campo **opcional e aditivo** de `Jogador` (`foraDesde?: number`, só para quem
  está ○) e, para jogos com `presencaImporta`, arma o alarme em `foraDesde + tolerância` para
  transmitir de novo nesse instante (7.7, mudança 2).
- **As regras** (`ctx.jogadores` e `ctx.agora` em `aplicar`; `jogadores` e o novo `agora`
  opcional em `visao`, 7.7):
  - **fora** = ○ e `agora − foraDesde ≥ TOLERANCIA_DE_SAIDA_MS`;
  - `esperando` = lugares cujo dono está **fora**, recalculado a cada transmissão;
  - `aplicar` recusa as jogadas enquanto `esperando` não está vazio;
  - `sentar` no lugar de outro só quando o dono está **fora** (nunca durante a tolerância);
  - o anfitrião só muda quando o atual está **fora** ([14]).

Sem flag no estado do jogo, não há "despausar" para esquecer: D volta, a sala transmite, a pausa
some. A regra antiga dos "≥ 5 s" para o carimbo de retorno deixa de ser necessária.

**O buraco:** a sala só transmite quando algo acontece. Quem fecha a conexão avisa
(`webSocketClose`); o alarme da tolerância transmite de novo 15 s depois. Mas um celular que
**some sem avisar** só deixa de contar depois de 60 s sem ping (`SINAL_VALIDO_MS`), e **nenhuma
mensagem sai nesse momento**. Por isso a **conferência de presença** (7.7, mudança 2), que nesse
caso grava `foraDesde` com a hora em que o sinal venceu.

**Sentar no lugar de D:** `sentar { lugar }` troca o dono do lugar; **as cartas são do lugar, não
da pessoa**, então E continua de onde D parou (inclusive a decisão da mão de onze). Evento
`sentou { quem: E, saiu: D }` → carimbo "E entrou no lugar de D" em todos.

**D volta** pela aba (chave) ou digitando o nome (a sala deixa, Fase 1, 4.2). **Livre, mas
anunciado quando importa:** a sala avisa todos com `como` e quanto tempo a pessoa ficou fora
(mudança 3), e o Truco mostra:
- D ainda dona do lugar → "Olha quem voltou: D!" **só se** a pausa chegou a aparecer (ficou fora
  ≥ 15 s) **ou** se entrou pelo nome; a pausa some. Voltou antes da tolerância pela chave: nada;
- E no lugar → D vira espectadora com "Pedir o lugar de volta" (`pedirLugar { lugar }`); E vê
  "Devolver" / "Continuar jogando" (`cederLugar` → evento `sentou { quem: D, saiu: E }`;
  `manterLugar` grava `recusadoEm`, e o botão de D fica apagado por 30 s). Se E cair, D senta
  direto (depois da tolerância), como qualquer espectador.

**Quem entra pelo nome tranca a pessoa de verdade fora da identidade:** em `entrar`
(`src/core/sala/motor.ts`), quem retoma pelo nome um jogador desconectado fica com a **chave
nova**. Quando o celular de D reconectar, a chave antiga não vale mais e o nome já está
conectado: a sala recusa com `nomeEmUso`, inclusive pelo "Voltar para a sala como D" do
catálogo. O shell já responde a esse erro pedindo outro nome (`TelaDaSala`); o Truco só troca o
texto ("Alguém entrou como D. Se não foi você, avise a mesa.") e D entra como espectadora com
outro nome. Por isso o **`pedirLugar` vale para qualquer espectador**, não só para quem "voltou":
é a saída de D sem a identidade antiga. A sala não muda.

**Por que não pedir confirmação:** todos estão na mesma mesa. Se alguém digitar o nome de D para
ver as cartas dele, o carimbo aparece em todos os celulares na hora (entrar pelo nome sempre
anuncia). O aviso é a proteção.

**Sem bot, a mesa pode travar** se D sumir e ninguém assistir: o anfitrião tem `encerrar` (volta à
mesa de arrumar, placar zerado).

### 7.7 O que muda na sala compartilhada

A sala serve Mural, Papelito e agora Truco. **Toda mudança é aditiva e opcional**: um jogo que não
usa a novidade se comporta como hoje. Não pedem mudança na sala: espectadores (a sala já aceita 16
e entrega todos às regras), o jogo parar (é das regras) e o "4 jogadores" do catálogo (o manifesto
de hoje já diz isso com `min: 4, max: 4`).

| # | Mudança | Arquivos | Risco para o Papelito (e o Mural) |
|---|---|---|---|
| 1 | **Sorteio criptográfico** no lugar de `Math.random` | `src/core/sala/sorteio.ts` (novo), `worker/sala.ts` (2 linhas) | **Baixo.** Mesma assinatura `() => number` em [0, 1). O Papelito passa a embaralhar o pote com aleatório melhor |
| 2 | **Conferência de presença e tolerância de saída** (opcional por jogo) | `contrato.ts` (`RegrasOnline.presencaImporta?`, `toleranciaDeSaidaMs?`, `Jogador.foraDesde?`, `visao(…, agora?)`), `motor.ts` (`proximoAlarme`), `worker/sala.ts` (`alarm`, `aoDesconectar`, chave `foraDesde` no `kv`) | **Baixo**, desligada para quem não pede. Campos novos opcionais: o Papelito e o Mural os ignoram. O alarme passa a ter três motivos (limpeza, prazo, presença) |
| 3 | **"Fulano voltou"** | `motor.ts` (`entrar` diz como entrou), `worker/sala.ts` | **Baixo.** Vai pelo canal efêmero e **só para jogos com `presencaImporta`**; o Papelito e o Mural não recebem nada novo |
| 4 | **Mensagens efêmeras** (arremessos, emojis) com limite de taxa | `contrato.ts` (mensagens novas, `lerEfemero?`), `motor.ts` (`limiteDeTaxa`), `worker/sala.ts`, `src/net/cliente.ts`, `src/core/jogo.ts` (`Sala.enviarEfemero`, `Sala.aoEfemero`) | **Baixo.** Nada é gravado; `versao` não muda. Mexe no cliente que o Papelito usa: os testes do cliente e da sala precisam passar iguais |
| 5 | ~~`PROTOCOLO` 2 → 3~~ **não sobe** | — | **Nenhum.** Ver abaixo |

**1. Sorteio criptográfico.** `aleatorioSeguro()`: um `Uint32Array` cheio por
`crypto.getRandomValues` (de 256 em 256 números), e cada número junta 53 bits: `((a >>> 5) × 2²⁶
+ (b >>> 6)) / 2⁵³`. O Worker passa `aleatorioSeguro` onde hoje passa `Math.random` (em `agir` e
`aplicarPrazo`). O contrato e o modo um celular não mudam. Teste: sempre em [0, 1), inclusive com
`getRandomValues` trocado por um que devolve 0 e 0xFFFFFFFF.

**2. Conferência de presença e tolerância de saída.** Com `presencaImporta?: true` nas regras (e
`toleranciaDeSaidaMs?`, que no Truco é 15 000):
- **`foraDesde`:** quando a última conexão de alguém fecha (`webSocketClose`/`webSocketError`)
  ou vence (sinal com mais de `SINAL_VALIDO_MS`), a sala grava `foraDesde[id] = agora` na chave
  `foraDesde` do `kv`; ao reconectar, apaga. A lista de `Jogador` entregue às regras ganha
  `foraDesde?: number` para quem está ○ (campo opcional: quem não lê, não muda).
- **`visao(estado, para, jogadores, agora?)`:** um 4º parâmetro opcional com o relógio da sala,
  para a visão calcular "fora há ≥ tolerância". `aplicar` já tem `ctx.agora`. As regras de hoje
  ignoram o parâmetro.
- `proximoAlarme` ganha um 3º candidato: o menor entre `max(últimoPing, desde) + SINAL_VALIDO_MS`
  das conexões vivas e `foraDesde + toleranciaDeSaidaMs` de quem está ○ e ainda não passou da
  tolerância. Com ping a cada 25 s, o alarme toca ~1 vez a cada 25–60 s, **só com gente
  conectada**, mais um toque 15 s depois de cada saída.
- No `alarm`, a sala compara a lista de conectados com a última transmitida (chave `presenca` no
  armazenamento), confere se alguma tolerância venceu e **transmite se algo mudou**. O "Esperando
  D" aparece 15 s depois de D fechar o app, ou no máximo ~60 s depois de o celular de D sumir sem
  avisar.
- Sem a flag, nada disso roda, e o alarme do Papelito fica exatamente como hoje. Os testes atuais
  de `proximoAlarme` passam sem mudança.

**3. "Fulano voltou".** `entrar` passa a devolver `como: 'chave' | 'nome' | 'novo'`. Ao entrar
alguém que já existia, **só em jogos com `presencaImporta`**, a sala manda a todos uma mensagem
efêmera **da própria sala**, `{ t: 'efemero', de: 'sala', dados: { tipo: 'voltou', jogador, como,
foraMs } }`, com `foraMs` tirado do `foraDesde` (mudança 2). O Truco decide o carimbo: sempre
quando `como === 'nome'`; pela chave, só se `foraMs ≥ TOLERANCIA_DE_SAIDA_MS` (a pausa chegou a
aparecer). A reconexão depois de um tropeço ou de uma tela bloqueada não vira carimbo. É
cortesia: o estado não depende dele.

**4. Mensagens efêmeras.**

```ts
// celular → sala
| { t: 'efemero'; dados: unknown }
// sala → celulares (todos os conectados, quem mandou incluso)
| { t: 'efemero'; de: string; em: number; dados: unknown }     // de: id do jogador ou 'sala'

// RegrasOnline, opcional:
lerEfemero?(entrada: unknown, estado: Estado, autor: string, jogadores: readonly Jogador[]): unknown;
limiteDeEfemeros?: { intervaloMs: number; rajada: number; porMinuto: number };   // padrão 1500, 3, 20
```

- **No servidor:** `lerEfemero` valida (o Truco aceita `{ objeto, alvo }` com objeto do catálogo e
  alvo **sentado**, ou `{ emoji }`). Depois o limite de taxa,
  `limiteDeTaxa(historico, agora, limite)` puro no `motor.ts`, com o histórico no anexo da
  conexão (`serializeAttachment`, sobrevive à hibernação). O limite padrão do servidor (1 a cada
  1,5 s, rajada de 3, 20 por minuto) é a rede de segurança; o ritmo normal é o do celular ([16]).
  **No Truco o limite é folgado** (`LIMITE_DA_ZOEIRA`: rajada de 4, depois 1 por segundo, até 60
  por minuto; etapa 10), porque o padrão cortaria o ritmo que o próprio celular permite.
  **Não grava, não muda `versao`, não conta como atividade, não chama `aplicar`.** Toda recusa
  (jogo sem `lerEfemero`, entrada recusada, limite estourado) volta a quem mandou como erro
  `acao-invalida` (o padrão da sala); **o Truco não mostra esse aviso** (recusa silenciosa na tela,
  `avisoQueImporta`, etapa 10).
- **No celular:** o cliente trata `efemero` sem guardar em `atual` (quem reconecta não recebe os
  tomates de antes). `Sala` ganha `enviarEfemero(dados)` e `aoEfemero(ouvinte) → cancelar`.
- **Por que não uma ação das regras:** passaria por `aplicar`, gravaria o estado, subiria a
  `versao` e mandaria a visão inteira a todos a cada tomate. E a decisão 14 diz que o arremesso
  não afeta o jogo.

**5. O `PROTOCOLO` não sobe.** Subir derrubaria à toa as salas abertas de Papelito e Mural, e não
há incompatibilidade que peça isso:
- o cliente atual **ignora mensagem de tipo desconhecido** (o `switch` de receber em
  `src/net/cliente.ts` não tem `default`), então um `efemero` não quebra um celular antigo;
- o registro gravado não muda de formato (`foraDesde` e `presenca` ficam em chaves separadas do
  `kv`);
- um celular com o app antigo que entra numa sala de Truco não conhece o jogo e já cai na tela
  "Atualizando o app" (com **Recarregar**) da `TelaDaSala`.

Se uma mudança futura quebrar de verdade o formato, aí sim sobe, com um caso concreto escrito aqui.

### 7.8 Testes (Vitest, sem navegador)

| Arquivo | O que prova |
|---|---|
| `motor/cartas` | 40 cartas, sem 8, 9, 10; ciclo da vira fecha (3 → 4) |
| `motor/baralho` | Com `aleatorio` fixo, sempre o mesmo baralho; nenhuma carta repetida ou perdida; **uniformidade** (as 6 ordens de 3 cartas em 60.000 embaralhadas, cada uma a ±3% de 1/6); dar 3 por lugar, uma de cada vez, vira = a seguinte |
| `motor/forca` | As 10 viras → manilhas; zap > copas > espadas > ouros; comuns de naipes diferentes empatam; coberta perde de tudo |
| `motor/vaza` | Parceiros empatados no topo = da dupla; empate entre duplas; quem abre a seguinte (inclusive depois de empate e de parceiros empatados) |
| `motor/mao` | **A tabela da UFFS, linha por linha**; fim antecipado; coberta proibida na 1ª; mão de ferro empatada dá de novo; mão de onze: jogar vale 3, correr dá 1, sem pedido |
| `motor/escada` | Valores e quanto vale correr; alternância; `aumentar` como resposta; pedido inútil (as duas leituras numa tabela, uma marcada como a valendo), **com o valor certo em cada momento**: pedindo na vez usa `mao.valor`; respondendo usa `pedido.valor` (**9 pontos respondendo a TRUCO: o SEIS! some**; 7 a 4 com o seis aceito: o NOVE não aparece) |
| `motor/placar` | 12 fecha a partida; o mão gira |
| `regras` | Quem pode cada ação (anfitrião, vez, dupla desafiada, espectador recusado); `comecar` e `revanche` só com 4 e todos ●; **tolerância:** ○ há 14 s não pausa nem deixa sentar, ○ há 15 s pausa e deixa sentar; **pausa** recusa jogadas e aceita `sentar`; pedir (qualquer espectador)/ceder/manter lugar; **a Duda de verdade sem a identidade antiga** (entrou com outro nome) pede o lugar e recebe com `cederLugar`; fila: `sairDaFila` antes de sair, quem está ○ é pulado; **revanche** preenche só lugares vazios com o 1º **presente** da fila, nunca troca sentado ○ e fica recusada com sentado ○; **anfitrião** não muda com 14 s fora, muda com 15 s e volta quando ele reconecta; `encerrar`; `seq` velho recusado; **`verMaosEspectadores`** só do anfitrião, em qualquer fase, com evento; **`entrarNaFila`, `sairDaFila`, `pedirLugar`, `manterLugar` e `verMaosEspectadores` não mudam o `seq`** (uma jogada com o `seq` de antes de alguém entrar na fila é aceita); dois parceiros respondendo: o primeiro vale; `prazo` só da sala, só depois do intervalo, idempotente; `lerAcao` recusa lixo; uma partida inteira roteirizada do começo à revanche |
| `visao` | **Propriedade "nunca vaza":** 2.000 partidas sorteadas (semente fixa; 20.000 com `TRUCO_LONGO=1`); a cada passo, **para cada jogador sentado**, toda carta no JSON da visão ⊆ (as minhas na mão + as abertas na mesa + a vira + as do parceiro na `decisaoOnze`), e nunca há `maos`; **para um espectador com a opção ligada**, ⊆ as 4 mãos + a mesa + a vira; **com a opção desligada**, ⊆ as abertas na mesa + a vira. Na mão de ferro, ninguém vê mão nenhuma, nem o espectador. **Troca de lugar:** logo depois de `sentar`, `cederLugar` e da fila na revanche, a visão de quem sentou não tem `maos`; a de quem levantou passa a ter (com a opção ligada e fora do ferro). `assistindo` lista exatamente quem está na sala sem lugar. A visão não tem `monte` nem campo fora da lista |
| `consultas` | Botões possíveis em cada situação (coberta só na 2ª e 3ª; pedido some na onze/ferro e quando é inútil, inclusive o aumentar na resposta); posição de cada lugar na minha tela, em todos os lugares e para o espectador; `nomeCurto` (primeira palavra, até 8 caracteres contando as reticências) com nomes de 20 letras |
| `roteiro` | Um evento, uma resposta; ordem da 5.2; atraso > 600 ms tira o som; > 3 s não anima; bater comum a 60% em quem não jogou; no máximo 1 vibração por evento |
| `arremessos` | `lerEfemero` aceita só objeto/emoji do catálogo e alvo sentado |
| `anuncios` | Textos de sentou, voltou, esperando, pedido de lugar, "E está assistindo" (só com a partida andando, uma vez por pessoa) e da visão das mãos ligada/desligada; carimbo de retorno só com `como === 'nome'` ou `foraMs ≥ 15 s`; "Alguém entrou como D" |
| Sala (`motor.test.ts`, `sorteio.test.ts`) | `limiteDeTaxa`; `entrar` devolve `como`; quem retoma pelo nome troca a chave e a chave antiga recebe `nomeEmUso` (o caso da Duda de verdade); `proximoAlarme` com e sem `presencaImporta`, inclusive o alarme em `foraDesde + tolerância` (os atuais passam sem mudança); `aleatorioSeguro` em [0, 1) nos extremos |

- **Motor com 100% de cobertura**; `regras.ts` e `visao.ts` também, se não custar testes
  artificiais. O Truco soma **menos de 10 s** no `npm test`; a rodada longa só com
  `TRUCO_LONGO=1`.
- **Teste com várias abas** (como na Fase 1): 5 abas, partida inteira, fechar uma aba no meio,
  sentar no lugar, voltar pelo nome, e a aba original da pessoa recebendo "Alguém entrou como…"
  e pedindo o lugar com outro nome.

### 7.9 Desempenho

| O quê | Meta | Se estourar |
|---|---|---|
| Soltar a carta → carta começa a sair | ≤ 1 quadro | Otimista no próprio celular (5.1) |
| Ação → estado nos outros celulares | ≤ 150 ms em Wi-Fi/4G | O `ATRASO_COMUM` de 250 ms já cobre |
| Visão por mensagem | ≤ 2 KB | Feito: a visão leva só os **últimos 6 eventos** (8 davam 2.093 B com o relógio de 13 dígitos; etapa 11); o estado guarda 16 |
| `aplicar` + visões no servidor | ≤ 2 ms por ação | Já é trivial: 40 cartas |
| Animações num Android simples | 60 quadros com 3 arremessos, o carimbo e o PA do zap juntos | Menos manchas por impacto; só `transform`/`opacity`; no máximo 30 partículas no PA |
| Código do Truco | ≤ ~70 KB gzip **de JS**, cartas e manilhas incluídas (a Carta rara à parte, só para quem escolhe); o CSS conta à parte (revisão final: 67,1 KB de JS + 16,7 de CSS) | Faces montadas de peças com `<use>` |
| Alarmes da conferência de presença | ≤ 1 a cada 25 s por sala com gente | Só com `presencaImporta`; nenhum com a sala vazia |

- **Manilhas, medido em 21/12/2026:** com a CPU 4× mais lenta, nenhuma tarefa longa (≥ 50 ms)
  no PA do zap nem em copas + zap, nos dois estilos; o pior quadro (36 a 48 ms) é o da mão
  abrindo. Gzip: a base do Truco 15,1 KB, com as manilhas 25,7 KB; a Carta rara, à parte, 8,8 KB.
- **Carta memoizada:** recebe só texto (`'7c'`, `'virada'`) e estados simples; a lousa e a camada
  de arremessos ficam isoladas para não redesenhar a mão.

### 7.10 Ordem de construção

Cada etapa termina com build e testes verdes. As etapas 1 a 3 não têm tela.

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | **Motor** | Tabela da UFFS e escada testadas; 100% de cobertura no `motor/` |
| 2 | **Sala:** sorteio criptográfico, conferência de presença com `foraDesde` e tolerância, `entrar` com `como`, canal efêmero com limite (o `PROTOCOLO` não sobe) | Testes novos verdes **e os do Papelito e do Mural sem mudança**; Papelito jogado em 4 abas como antes |
| 3 | **Regras e visão:** estado, ações, lugares, fila, pausa, sentar, eventos, `prazo` entre mãos; `worker/jogos.ts` ganha o Truco | "Nunca vaza" em 20.000 partidas; partida roteirizada inteira |
| 4 | **Tela jogável mínima:** lobby, mesa, mão com segurar para ver, jogar, TRUCO de toque firme, respostas, lousa simples; `carregar` só com `?bancada` | Uma partida inteira com 4 abas e depois com 4 celulares reais |
| 5 | **Quem cai e quem senta:** tolerância de 15 s, "Esperando…", sentar no lugar, pedir/ceder o lugar, retorno anunciado, "Alguém entrou como…", anfitrião que cai, encerrar, tela acesa | Fechar o app de um jogador no meio da mão: todos veem a pausa 15 s depois (≤ 60 s se o celular sumir sem avisar); E senta e a mão continua; D volta pelo nome e o carimbo aparece em todos; bloquear a tela 5 s não muda nada para ninguém |
| 6 | **Mão de onze, mão de ferro, fim, revanche, fila de próximo, "Regras desta mesa", espectador vendo as mãos (segurar para ver) e a opção do anfitrião** | Onze e ferro forçados por baralho fixo; revanche com troca pela fila |
| 7 | **Arremessos e emojis** | Rajada de tomates em 5 celulares sem travar nem cobrir carta; o servidor corta o excesso |
| 8 | **Identidade e efeitos:** cartas próprias, Boteco, as duas mesas (feltro e madeira, com verso e lousa), selo "👀 N assistindo", manilhas (os dois estilos do PA, 2.6), carimbo, voo, vaza, giz, sons (motor extraído para `src/core/som/`), vibração, agendamento, movimento reduzido | Checklist da seção 5; 4 celulares na mesma mesa: o TRUCO soa como um só |
| 9 | **Acessibilidade, Config e primeira vez:** rótulos, `aria-live`, a Config de 4 itens (mesa, som, manilhas, "Mostrar a mão sem segurar"), `BotaoFirme` com teclado e leitor de tela, Como jogar | Uma mão jogada com TalkBack |
| 10 | **`carregar` sempre ligado, deploy** (sem subir o `PROTOCOLO`) | O Truco sai do "Em breve"; Papelito e Mural testados de novo no ar, com uma sala aberta durante o deploy |
| 11 | **Revisão de código e teste em mesa real** | Critérios abaixo |

### 7.11 Critérios de pronto

- Uma partida do começo à revanche (com troca pela fila de próximo), com 4 celulares reais na
  mesma mesa e um 5º assistindo, sem travar e sem ação "perdida".
- **Ninguém vê carta que não deveria**, conferido também pela rede (DevTools): num celular de
  adversário nunca chega `maos` nem carta alheia; num de espectador chegam as 4 mãos só com a
  opção ligada e nunca na mão de ferro; o espectador que senta deixa de receber as outras mãos
  na transmissão seguinte. Inclusive na mão de onze e na de ferro.
- O selo "👀 N assistindo" aparece em todos os celulares sempre que há alguém assistindo, com o
  número certo, e tocar mostra os nomes; "Edu está assistindo" aparece quando ele entra com a
  partida andando.
- As duas mesas (feltro e madeira) conferidas em 4 celulares reais: verso, lousa, nomes e anéis
  das duas duplas legíveis em cada uma, inclusive ao sol e no brilho mínimo.
- Desligar a internet de um jogador no meio da mão: "Esperando D" em ≤ 60 s; o espectador senta;
  o carimbo aparece em todos e a mão continua com as cartas de D.
- D volta pelo nome: o carimbo de retorno aparece em todos; se E está no lugar, D pede e recebe o
  lugar de volta.
- Bloquear a tela por 10 s e voltar (iPhone no Safari e Android) **não** pausa o jogo nem mostra
  carimbo; bloquear por 20 s pausa, e ninguém conseguiu sentar no lugar antes dos 15 s.
- Mão aberta: o leque não cobre as cartas da mesa em 360 × 780 e, em 320 × 600, a vaza aparece em
  miniatura; escolher a carta deslizando a partir das bordas não dispara o "voltar" (Android com
  gestos e iPhone no Safari).
- Todas as telas com nomes de 20 letras em 320 × 600: nenhum texto passa de 2 linhas nos botões.
- O TRUCO em 4 celulares soa junto (sem eco perceptível) e o carimbo aparece junto. O toque firme
  de 0,15 s não dispara por roçar, testado com 3 pessoas.
- 10 tomates seguidos de 3 pessoas: nenhum cobre carta nem botão, nenhum trava o toque, o servidor
  corta o excesso e o estado não muda (`versao` igual).
- Movimento reduzido respeitado; "Som: sem arremessos" silencia só os arremessos.
- Manilhas: o PA só na mão aberta do dono (completo na 1ª abertura, curto ao reabrir), sem som;
  soltar no meio não deixa nada na tela; a mão fechada é igual com ou sem manilha.
- **O Papelito e o Mural funcionam como antes.**
- `npm test` verde, motor com 100% de cobertura, Truco somando menos de 10 s nos testes.

### 7.12 Riscos técnicos

| Risco | Como evitar |
|---|---|
| **Vazar carta** por um campo novo no estado ou num evento | `visao.ts` campo a campo; teste de propriedade; ações por posição |
| **Pausa falsa** (alguém bloqueou a tela ou trocou de app) | Tolerância de saída de 15 s com `foraDesde` no `kv`; tela acesa durante a partida; o "voltei" ao reabrir desfaz na hora |
| **Pausa atrasada** (o celular de D sumiu sem avisar) | Conferência de presença; no pior caso ~60 s, e a mesa já viu D sair |
| **Alarme da sala com três motivos** | `proximoAlarme` puro e testado; presença só com a flag |
| **Mexer na sala quebra o Papelito ou o Mural** | Mudanças aditivas e opcionais; a etapa 2 só fecha com os testes e uma partida do Papelito iguais |
| **Abrir a sala num 2º aparelho, como espectador, para ver as mãos** | Selo "👀 N assistindo" sempre à vista, com os nomes, e o aviso "Fulano está assistindo"; o anfitrião desliga a visão das mãos (`verMaosEspectadores`); na mão de ferro ninguém vê |
| **Retomar pelo nome para espiar** | Carimbo de retorno a todos sempre que é pelo nome (decisão 6b); a pessoa de verdade, trancada com `nomeEmUso`, entra com outro nome e pede o lugar |
| **Eco do som em vários celulares** | Agendamento pelo relógio do servidor; atrasado demais toca sem som; bater comum a 60% |
| **Spam de arremessos** | Limite no celular e no servidor; no máximo 3 no ar; silenciar |
| **Mesa travada** sem ninguém para sentar | `encerrar` do anfitrião |
| **Corrida entre dois parceiros** respondendo ao truco | `seq`; o primeiro vale, o segundo vê "a mesa mudou" |
| **Cartas próprias pesadas** | Peças reutilizadas com `<use>`; 70 KB gzip conferidos no build |
| **Motor de som extraído quebra Papelito/Sudoku** | Só o Truco usa o motor extraído; os outros migram depois, em passo separado |

---

## 8. Revisão do design

Revisão das três frentes (regras e sala, tela e toque, identidade e protótipo), conferida contra o
estudo e o código da sala (`src/core/sala/motor.ts`, `worker/sala.ts`, `src/net/cliente.ts`).
Todos os 23 apontamentos eram reais e foram corrigidos.

| # | Apontado | Feito |
|---|---|---|
| 1 | Quem entra pelo nome "Duda" fica com a chave nova; a Duda de verdade é recusada com `nomeEmUso` e fica trancada fora | [14] e 7.6: texto "Alguém entrou como Duda", entrar com outro nome como espectadora e **`pedirLugar` para qualquer espectador**; testes em 7.8 |
| 2 | A sala não separa "saiu" de "caiu": fila, revanche e `comecar` inconsistentes | [19]: Sair manda `levantar`/`sairDaFila` antes; revanche com a condição do `comecar`, pula ○ na fila e mostra as linhas em [13]; testes |
| 3 | Mão de onze com as 6 cartas juntas desviava da decisão 8b | [11]: segurar mostra a sua mão; botão "Ver as da Bia" / "Ver as minhas" |
| 4 | "Cangou" em vez de "melou", o termo do dono | "Melou!" em todos os textos, carimbos, som `melou` e protótipo; "cangou" só como sinônimo nas Regras |
| 5 | `pedidoInutil` usava `mao.valor` durante um pedido aberto | 7.3: `mao.valor` na vez, `pedido.valor` na resposta; [8]; teste "9 respondendo a TRUCO: SEIS! some" |
| 6 | Quem dá estava "à direita do mão" | [5]: à esquerda do mão, o último a jogar |
| 7 | Protótipo: `podePedir` sem pedido inútil, roseta nas manilhas, fogo laranja | `podePedir` com placar + valor < 12; roseta tirada das cartas; fogo vermelho, mostarda e creme; LEIAME item 6 |
| 8 | Confirmação de Sentar prometia "até o fim"; fila sem efeito no lugar vago | Novo texto da confirmação; 1º de próximo em destaque no lugar vago do lobby e no "Sentar no lugar", sem impedir os outros |
| 9 | Anfitrião que cai: controles pulando e herdeiro sem saber | [14] e [19]: papel passa só depois de 15 s fora, com "Bia pode encerrar a partida."; volta quando ele reconecta |
| 10 | "VIROU!" é fala do app (decisão 19) | Tirado das telas, sons e resumo; virou a pergunta 18 da seção 9 |
| 11 | Pausa sem tolerância: tela bloqueada no iPhone parava a mesa e liberava o lugar | Tolerância de 15 s: `foraDesde` no `kv`, `Jogador.foraDesde?`, alarme, regras com "fora há ≥ 15 s"; carimbo de retorno só com pausa ou pelo nome; sai a regra dos ≥ 5 s (7.6, 7.7, [14]) |
| 12 | Leque aberto 1,3× não cabia e cobria a mesa | Leque sobreposto (passo 0,62×), até 1,1× em ≤ 360 px, teto na borda das cartas da mesa, vaza em miniatura se não couber ([6], [7], 2.6, 6); protótipo ajustado |
| 13 | Gesto da mão começando na borda dispara o "voltar" do sistema | Margens laterais de 28 px ([7], 7.1, protótipo); teste com Android de gestos e Safari |
| 14 | TalkBack nunca enche o anel; web não detecta leitor de tela | `BotaoFirme` aceita Enter, Espaço e `click` com `detail === 0`; "Modo acessível" único na Config (hoje "Mostrar a mão sem segurar", 9.1), citado no Como jogar, com aviso de fone ([8], [18], 6; protótipo) |
| 15 | Fila e pedido de lugar subiam o `seq` e recusavam jogadas | 7.4: `seq` só com ações que mudam a mão ou a fase; teste |
| 16 | "Sai da fila" e "libera o lugar" não acontecem sem rede; revanche começava parada | Mesmo conserto do 2, mais: Sair é só tentativa; sentado ○ nunca é trocado sozinho na revanche |
| 17 | Brilho mostarda colado no anel azul confunde com a laranja na deuteranopia | Brilho interno na mesa e filete de tinta de 2 px por fora do anel (2.5, 2.6); protótipo sem `#ff9a3c` |
| 18 | Nomes de 20 letras estouram os botões em 320 px | `nomeCurto` em `textos.ts`; botões com forma + nomes curtos em 2 linhas, ou só "◆ +3"; teste com 20 letras |
| 19 | Alvos menores que 44 px (marcadores, plaquinha, botão de som) | Plaquinha inteira como alvo; marcadores num alvo único de 44 px; botão de som 48 px (doc e protótipo) |
| 20 | Subir o `PROTOCOLO` derrubaria salas à toa; "voltou" ia para todos os jogos | `PROTOCOLO` não sobe (justificado em 7.7); "voltou" só para jogos com `presencaImporta` |
| 21 | Tokens e protótipo divergiam do documento; pulso com `filter`; arco pelo centro | Tokens alinhados e com a seção de origem; pulso por `opacity` de pseudo-elemento; arco puxado para a borda; LEIAME corrigido |
| 22 | 2.1 citava `Manifesto.icone` como pendente e pedia *maskable* | Texto atualizado: importar `logo-simbolo.svg` como `icone`; *maskable* não se aplica |
| 23 | 6 cartas juntas não cabem em 320 × 600 | Mesmo conserto do 3: um conjunto de cada vez, com o leque de [7] |

**Ainda a medir em aparelho:** o protótipo é uma moldura fixa de 360 × 780; o leque em 320 × 600,
a simulação de daltonismo do zap azul ao lado da carta laranja (já feita na página de
conferência em 21/12/2026, 2.5) e o feltro verde em telas
diferentes (o verde varia muito de um celular para outro; a conta de contraste é a do sRGB) ficam
para a tela real (etapas 4 e 8 de 7.10).

---

## 9. Decisões do dono

As decisões do estudo (seção 9.0, as duas rodadas) continuam valendo e não estão repetidas aqui.

**Já resolvido ao juntar as frentes** (seguindo a 9.0; não precisa decidir): só 4 jogadores, sem
mano a mano e sem melhor de 3 (saíram o seletor de modo, as quedas e a "Negra"); revanche com a
fila "de próximo"; TRUCO num **toque firme de ~0,15 s**, e o mesmo toque nos botões de resposta e
da mão de onze; botão de resposta **ACEITO** (o vocabulário da decisão 19); a mesa de madeira das
telas e do protótipo (a frente de telas ainda falava da mesa amarela; depois virou a escolha
feltro/madeira da 9.1); forma **◆** para a laranja
(uma frente usava ■); carimbo sempre em mostarda e tinta, com o nome na cor da dupla (uma frente
pintava o carimbo com a cor da dupla, o que confunde daltônicos); brilho por força no lugar do selo
de manilha (depois trocado pelo PA em dois estilos, 9.2), sem laranja no fogo do zap nem mostarda
na gema do ovo; anel de vez em giz branco;
limites dos arremessos unificados (3 s no celular, 3 no ar, até 2 s na tela, servidor como rede de
segurança); manifesto `{ min: 4, max: 4 }` sem mudança na sala; pedido inútil pela leitura do
valor que vale se ganhar (o atual na vez, o do pedido na resposta); parceiros empatados no topo:
abre quem jogou primeiro; empate de vaza é **"melou"** (o vocabulário do dono; "cangou" só como
sinônimo nas Regras); na mão de onze, a dupla vê uma mão de cada vez com o botão de trocar
(decisão 8b).

**Escolhas de gosto que restaram**

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Qual logo?** "Carimbo", "Zap" ou "Lousa" (2.1) | **1, "Carimbo"**: é o grito, não o baralho; lê em 48 px nos dois fundos; é a mesma peça do TRUCO! na partida |
| 2 | ~~**Mesa de madeira** ou a de **plástico amarela** do estudo?~~ | ✅ **Resolvida (9.1):** cada um escolhe na Config, **feltro verde** (padrão) ou **madeira**; verso e lousa acompanham (2.3) |
| 3 | **Azul × laranja** como cores fixas, com **● e ◆**? | **Sim** |
| 4 | Placar com **riscos de giz** ou **feijões**? | **Riscos de giz** (cabem na lousa e combinam com o giz da mesa) |
| 5 | ~~O copo fica **sempre** ou com interruptor "Copo na mesa"?~~ | ✅ **Resolvida (9.1):** **sem copo**, em lugar nenhum |
| 6 | Figuras: **garçom, sambista e dono do bar**? | **Sim**, 3 desenhos × 4 variações de naipe |
| 7 | Letras dos gritos **desenhadas** ou **Alfa Slab One**? | **Desenhadas**, com a Alfa Slab One como plano B |
| 8 | Tempo do toque firme: **0,15 s**, 0,25 s ou 0,4 s? (dá para comparar no protótipo) | **0,15 s**, como na decisão 11; conferir no teste de mesa se não dispara por roçar |
| 9 | ~~Carimbo de retorno: **"Olha quem voltou: Duda!"** ou **"Bem-vindo de volta, Duda"**?~~ | ✅ **Resolvida (9.1):** **"Olha quem voltou: Duda!"**, aprovado |
| 10 | ~~Espectador **arremessa** (sem ser alvo) ou só assiste?~~ | ✅ **Resolvida (9.1):** **arremessa**, sem ser alvo; e **vê a mão de todos**, com o selo "👀 N assistindo" e a opção do anfitrião ([15], 7.5) |
| 11 | Objetos e emojis: **tomate, ovo, flor, chinelo, beijo** e **rindo, susto, fogo, olhos, palmas, chorando**? | **Sim, assim**; trocar algum é barato |
| 12 | ~~Pode existir um **"Modo acessível"** (mão à vista sem segurar e gritos com toque e confirmação; desligado, com aviso), ou segurar é obrigatório para todos?~~ | ✅ **Resolvida (9.1):** existe, como **"Mostrar a mão sem segurar"** na Config ([18]) |

**Técnicas (para o plano de construção)**

| # | Pergunta | Recomendação |
|---|---|---|
| 13 | A próxima mão é dada **sozinha** ou com um toque "Dar as cartas"? | **Sozinha, ~3 s depois** (o `prazo` da sala) |
| 14 | Som no iPhone: **`playback` com "Som mesmo no silencioso"**? | **Sim**, `playback` sempre, sem o interruptor (a Config enxuta da 9.1 tirou o item; quem quer silêncio desliga o Som) |
| 15 | Extrair o motor de som e a tela acesa para `src/core/` **agora**? | **Sim, para o Truco**; Papelito e Sudoku migram depois, em passo separado |
| 16 | O som de cada carta comum em **todos** os celulares? | **Sim, a 60%** em quem não jogou |
| 17 | Mesa travada sem espectador: o anfitrião pode **encerrar a partida**? | **Sim**, com confirmação, voltando à mesa de arrumar com o placar zerado |
| 18 | ~~Quando a dupla que perdia passa à frente, aparece um **"VIROU!"**?~~ | ✅ **Resolvida (9.1):** **sem "VIROU!"**: o placar já mostra |
| 19 | **Tolerância de saída** de 15 s antes de a mesa parar (e de alguém poder sentar no lugar)? | **15 s**: cobre tela bloqueada e troca rápida de app no iPhone; ajustar no teste de mesa |

### 9.1 Respostas do dono (rodada 1 do design)

Valem sobre as tabelas acima e sobre o resto do documento. **Já aplicadas** em todas as seções
afetadas (cabeçalho, pilares, 2.2 a 2.11, mapa, telas [2] a [18], seção 5, seção 6, técnico 7.1 a
7.12) e no protótipo (sem copo; "Mesa: feltro verde / madeira"; selo "1 assistindo").

| # | Decisão |
|---|---|
| 2 | **Estilo de mesa à escolha de cada um, na Config** (preferência pessoal, só no próprio celular). Opções: **feltro verde** (a "toalha" de mesa de jogo, ideia do dono) e **madeira**; o verso das cartas e a lousa se ajustam para não sumirem na mesa escolhida; contraste das cores de dupla conferido nas duas. **Estilo de baralho fica de fora** da v1 |
| 1 | **Logo: 1, "Carimbo"** |
| 9 | Carimbo/popup de retorno: **aprovado** |
| 5 | **Sem o copo de cerveja.** Ficou bonito, mas é desnecessário: sai da mesa, do protótipo e da identidade |
| 10 | Espectador arremessa: **aprovado**. Novo: **o espectador vê a mão de todos** (ver 10b) |
| 12 | "Mostrar a mão sem segurar" **fica na Config**, separado do estilo de mesa |
| 10b | **Espectador vê as mãos (opção A).** Risco: um jogador pode abrir a sala num 2º aparelho como espectador e ver tudo. Por isso a mesa mostra **sempre** "👀 N assistindo" com os nomes (o aparelho a mais fica à vista da roda), e o anfitrião tem uma opção para desligar a visão das mãos. Técnico: o servidor manda as 4 mãos só para espectadores; jogadores continuam recebendo só a própria. Quem senta no lugar de alguém passa a receber só a mão daquele lugar |
| 18 | **Sem "VIROU!"**: o placar já mostra |
| Config | **Pouca coisa, só o que importa no meio do jogo**: estilo de mesa, mostrar a mão sem segurar, som. O resto (4 cores, vibração, lado canhoto...) só entra se ganhar o lugar; a próxima revisão corta a [18] Config a esse tamanho |

### 9.2 Respostas do dono (manilhas, 21/12/2026)

Valem sobre o resto do documento, inclusive a 9.1. O dono rejeitou o brilho parado da decisão
18 e julgou 3 protótipos de "PA!" ao abrir a mão (Naipe vivo, Escada de energia e Carta rara,
em [prototipos/truco/manilhas/](../../prototipos/truco/manilhas/)). A resposta:

> "Vamos manter 2, naipe vivo como padrão, carta rara como opção; única coisa é eu não quero o
> fogo no zap no carta rara."

| O quê | Decisão |
|---|---|
| Brilho que cresce com a força | **Sai.** No lugar, o "PA!" ao abrir a mão (2.6) |
| Estilos | **Naipe vivo** é o padrão; **Carta rara** é a opção. A Escada de energia foi descartada |
| Zap da Carta rara | **Sem fogo e sem brasa:** a carta lendária de ouro vivo, diamantes e prisma |
| Config | Ganha o 4º ajuste, **Manilhas** ([18]): preferência pessoal, só no próprio celular, como a mesa |

**O que mudou por causa disso**, já aplicado em 2.5 (regra 2), 2.6, [4], [7], [11], [15], [18], 5,
6, 7.2, 7.9 a 7.11 e no plano. O que não estava na resposta, decidido no porte seguindo as regras
de sempre:
- **Sem som no PA:** o som contaria à mesa que você tem manilha.
- **Vibração crescente** só na manilha mais forte da mão; segue o Som da Config.
- **Nada com a mão escondida:** a mão fechada é igual com ou sem manilha.
- **Só o dono da mão vê o PA.** O estado parado de cada estilo vale para movimento reduzido, para
  a carta da mesa (por dentro do contorno, com anel e filete), para o parceiro na mão de onze e
  para o espectador.
- **O fogo do Naipe vivo continua sem laranja** (vermelho, mostarda e creme, 2.5).
- **A Carta rara vem num pedaço à parte**, carregado só por quem a escolhe (o precache do app
  instalado o guarda para todos, para valer sem rede); o estado parado dela
  fica com o Truco (1,3 KB gzip), porque a mesa o usa sem esse pedaço.

Construído e verificado em 21/12/2026: `src/games/truco/manilhas/` (puro, 100% de cobertura) e
`src/games/truco/componentes/manilhas/` (a fachada); a seção "Manilhas" de
`prototipos/truco/cartas.html` mostra os dois estilos. Estado no
[plano](../fase-5-truco.md) (Status).
