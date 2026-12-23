# Letras — Design do jogo

> **O que é este documento:** como o Letras se apresenta e funciona: visual, telas com os textos exatos, som,
> acessibilidade, **modo corrida** e **filtro de palavras**. O porquê das regras está no
> [palavra-estudo.md](palavra-estudo.md), cuja **seção 12** (decisões do dono) vale sobre tudo. Os passos da
> construção, os módulos, o formato do estado, os testes e os riscos estão em [fase-6-palavra.md](../fase-6-palavra.md).
>
> **Como ler:** **(medido)** = conta feita ou tela aberta no navegador. **(modelo)** = partidas simuladas, não gente
> jogando. O resto é escolha deste design. **Nada foi testado no dedo nem no ouvido.**
>
> **Para ver** (dois cliques, sem internet): as [telas nos dois temas](../../prototipos/palavra/index.html), o
> [acerto em movimento](../../prototipos/palavra/acerto.html) (dá para jogar, ouvir e ver devagar) e as
> [três capas](../../prototipos/palavra/capas.html). As outras telas abrem uma por vez em
> `prototipos/palavra/telas/index.html?tela=ajuda&tema=escuro`. Todas vistas em 320 × 568, 360 × 640, 360 × 780 e
> 390 × 844; o movimento foi conferido quadro a quadro. Fotos em [capturas/](../../prototipos/palavra/capturas/).
>
> **Nome por fora, `palavra` por dentro:** pasta, id e chaves dos saves. Se o nome mudar outra vez, trocam-se os
> textos e a capa, e ninguém perde partida nem estatística.
>
> Status: ✅ **pronto para construir** (22/12/2026). O que foi decidido no lugar do dono, a pedido dele, está na seção 10.

## 1. O jogo em uma frase, e os 7 pilares

**Ache a palavra de 5 letras em até 6 tentativas; as letras certas se juntam numa barra.** Há a palavra do
dia (igual para todos), o jogo livre (sem limite) e a corrida em sala (as mesmas palavras; ganha quem
acertar tantas primeiro).

1. **A cor é o prêmio.** A interface é preto e branco. O azul só aparece no que você **acertou**.
2. **Quanto mais cheio, mais certo.** Peça cheia, só o anel, letra solta. Dá para ler sem ver cor.
3. **Acertar é virar uma barra.** Letras certas vizinhas se fundem; a linha inteira fundida é a palavra.
   É a única festa do jogo, e ela é forte.
4. **Toda tecla responde na hora**, no toque e não ao soltar. Nenhuma animação trava o teclado.
5. **Limpo.** Uma ação principal por tela, frases curtas, nada decorativo durante a partida.
6. **Sem punição.** Sem sequência de dias, sem anúncio, sem bronca.
7. **Sem surpresa escondida.** O que o jogo tem está à vista: nada de piada secreta, tela ou som escondido.

## 2. Identidade

### 2.1 O nome

**Letras**, escolha do dono em 22/12/2026. Antes caíram "Terno" e "Alinhado". O que se achou no mesmo dia:

- **Já existe um jogo chamado só "Letras"**, em português e do mesmo gênero: [Letras, de DECO190](https://deco190.itch.io/letras),
  grátis, no navegador, com pontos, moedas e dicas; a página se diz inspirada no Wordle.
- Na App Store do Brasil, nenhum app chamado só "Letras" entre 170 resultados (medido). Do gênero, há "Cinco
  Letras: Palavra do Dia" e "Jogo de Palavras: 5 Letras". Na Google Play a lista veio cortada.
- Fora de jogos, o app famoso com esse nome é o Letras.mus.br, de letras de música. **O INPI não foi consultado.**

**O nome fica:** é escolha do dono, palavra comum, e o LaGames é pessoal, sem fins comerciais e fora das lojas.
O cuidado é não encostar no visual de nenhum deles.

### 2.2 O que não pode aparecer

| Proibido | O que o Letras faz |
|---|---|
| Quadrados na grade; peça que gira ao revelar | Círculos que se fundem numa barra; a peça cresce no lugar |
| Verde, amarelo e cinza; verde-água, mostarda e malva | Preto, branco e **um** azul: cheio, anel, nada |
| Grade de caixas vazias | Só pontos; a linha da vez vira um trilho |
| Quadradinhos coloridos ao compartilhar | Uma frase; desenho opcional com ● ○ ◌ |
| Numerar as palavras do dia | A data por extenso |
| Lista de respostas, calendário, textos ou sons dos outros | Tudo próprio (seções 4, 5 e 9) |
| Roupa, paletó ou alfaiataria, que eram do nome antigo | Nada disso, nem na capa |

A grade de 5 × 6 e o teclado QWERTY ficam: vêm da regra e do celular, não de um jogo.

### 2.3 A capa

**O L de peças.** Cinco peças, como as cinco letras de uma palavra: quatro já se fundiram num L, e a última ainda é
um **anel**, a um passo de entrar. Branco sobre o azul `#2237FF` (6,9:1, medido). Na versão completa, o pé do L
cresce e vira a palavra: E, T, R, A já na barra, e o S ainda no anel.

- **Arquivos:** [símbolo](palavra-logos/logo-1-l-de-pecas-simbolo.svg) (vira o `logo-simbolo.svg` do jogo) e
  [completo](palavra-logos/logo-1-l-de-pecas-completo.svg). Saem de `prototipos/palavra/gerar-logos.py`, com as letras
  já em contorno: não dependem de fonte.
- **Por que esta:** a 32 px continua sendo um L e um anel, nos dois temas (visto). É a inicial do nome e a regra do
  jogo num desenho só.
- **As outras duas, guardadas:** *A barra* (um L numa barra que sai do ícone) é forte, mas não mostra que as letras se
  juntam. *As tentativas* (um anel, duas peças, três: L, ET, RAS) é a mais engenhosa com letras; sem elas, a 32 px,
  parece ícone de lista.
- A capa aparece no catálogo e na entrada do jogo, nunca durante a partida.

### 2.4 Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--fundo` | `#F6F7FB` | `#0F1118` | Fundo e barra de status |
| `--superficie` | `#FFFFFF` | `#1A1D27` | Cartões, folhas, trilho |
| `--tecla` | `#FFFFFF` | `#262A37` | Tecla ainda não usada |
| `--tinta` | `#11131C` | `#F3F4F9` | Texto, letra digitada, botão principal |
| `--sobre-tinta` | `#FFFFFF` | `#0F1118` | Texto do botão principal |
| `--suave` | `#565B6E` | `#A6ABBD` | Texto secundário |
| `--apagada` | `#6A6F82` | `#7E8498` | Letra que não está |
| `--contorno` | `#858BA0` | `#6E7488` | Borda do trilho e dos controles; barra das outras pessoas no placar |
| `--ponto` | `#858BA0` | `#666C80` | Pontos das linhas livres |
| `--fio` | `#DADDE8` | `#2B2F3D` | Linhas finas; fundo da casa em correção |
| `--certo` | `#2237FF` | `#4A62FF` | Peça cheia, barra, contador e a sua linha no placar e nas estatísticas |
| `--sobre-certo` | `#FFFFFF` | `#FFFFFF` | Letra na peça cheia |
| `--anel` | `#2237FF` | `#8295FF` | Anel (mais claro no escuro: o traço é fino) |
| `--festa` | `#FF5A3C` | `#FF7A5C` | Só as faíscas da vitória |

**Por que azul:** resiste ao daltonismo, está longe das cores do Termo e do Wordle e é bem mais vivo que o do Sudoku.

| Contraste (medido, WCAG 2.x) | Mínimo | Claro | Escuro |
|---|---|---|---|
| Texto × fundo / × tecla nova / × casa em correção | 4,5 | 17,3 / 18,5 / 13,7 | 17,2 / 13,0 / 12,1 |
| Texto do botão principal | 4,5 | 18,5 | 17,2 |
| Texto secundário × fundo / × cartão | 4,5 | 6,3 / 6,7 | 8,2 / 7,4 |
| Letra × peça cheia | 4,5 | 6,9 | 4,7 |
| Letra que não está × fundo | 4,5 | 4,7 | 5,1 |
| Peça cheia × fundo / × tecla nova | 3 | 6,4 / 6,9 | 4,0 / 3,05 |
| Anel × fundo / × tecla nova | 3 | 6,4 / 6,9 | 6,9 / 5,2 |
| Trilho × fundo / × superfície | 3 | 3,2 / 3,4 | 4,1 / 3,6 |
| Pontos × fundo | 3 | 3,2 | 3,6 |

Abaixo de 3:1, de propósito: `--fio`, a faísca no claro (2,9) e a tecla nova contra o fundo (a letra a
identifica). **Sem cor:** a dica é a forma, então nada se perde em cinza. Nos três tipos de daltonismo, peça e
anel ficam a ΔE2000 de 40 ou mais do fundo, e de 33 ou mais da tecla escura (medido); a corrida e a vitória também foram
vistas em cinza e nas três simulações. No placar escuro, a sua barra e as outras têm o mesmo cinza: quem diz qual é a sua é o
nome "Você".

### 2.5 Como o tema é escolhido, sem afetar os outros jogos

Mesmo caminho do Sudoku (`src/games/sudoku/preferencias.ts` e `sudoku.css`):

- **Config → Tema:** Igual ao celular (padrão), Claro, Escuro. Guardado em `lagames:palavra:preferencias`,
  chave só deste jogo.
- Tudo mora num contêiner `.pl` com `color-scheme` próprio e cores em `light-dark()`. `data-tema` força o
  claro ou o escuro; sem ele, segue o celular. Nenhum token vai para `:root` e toda classe começa com `pl-`:
  ao sair, não sobra nada no LaGames, no Papelito, no Sudoku nem no Truco.
- **Barra de status:** `kit.corDaBarra` com a cor do fundo. Ao sair, o LaGames devolve a sua. Se o celular
  muda de tema no meio do jogo, tela e barra acompanham.
- A entrada esmaece em 200 ms, para o claro não piscar. Na sala, cada pessoa usa o seu tema.

### 2.6 Tipografia

**Nunito** para tudo (OFL). É o mesmo arquivo que o Papelito e o Truco já usam: **nada a baixar**, e todo mundo
vê a mesma letra. As pontas redondas combinam com as peças.

| Uso | Peso | Tamanho |
|---|---|---|
| Letra digitada ou no lugar / na barra da vitória | 800 / 900 | 56% da casa |
| Letra em outro lugar / que não está | 800 / 600 | 50% / 45% da casa |
| Tecla / tecla que não está | 700 / 600 | 20 px / 16 px |
| Progresso da corrida ("3 de 10") / nome na entrada | 900 | 20 px / 44 px |
| Título de folha / de cartão / recado | 900 / 800 / 700 | 28 / 19 / 15 px |
| Código da sala (tela abaixo de 700 px de altura) | 900 | 56 px (44) |
| Texto / miúdo | 600 | 16 / 14 px (nada menor) |

Os algarismos têm a mesma largura (medido): os números do placar não tremem. Peças e ícones são CSS ou SVG, nunca texto.

## 3. A grade e o teclado

### 3.1 As três dicas

| Dica | Na grade | Na tecla | Leitor de tela |
|---|---|---|---|
| **No lugar** | Círculo **cheio**, letra branca. Certas vizinhas **se fundem** | Tecla cheia | "no lugar" |
| **Em outro lugar** | Só o **anel**, letra em tinta. Nunca se funde | Anel de 2,5 px na borda | "em outro lugar" |
| **Não está** | **Letra solta**, menor, fina e apagada | Letra solta, sem tecla desenhada | "não está" |

**A fusão, exata:** cada casa certa é um círculo do tamanho da casa. Entre duas certas entra uma **ponte**: um
retângulo da mesma altura, do centro de uma ao centro da outra (casa + vão). O resultado é uma cápsula sem
emenda. Só se funde quem é vizinho **na mesma linha**; nunca de uma linha para outra. Ao revelar, a ponte **engrossa
na vertical**, de um fio até a altura da peça: parecem duas gotas que se juntam.

### 3.2 Os outros estados

| Estado | Desenho |
|---|---|
| Linha livre | 5 pontos de 6 px |
| **Linha da vez** | O **trilho**: cápsula vazia com borda de 1,5 px. É a barra que falta preencher |
| Próxima letra | Um traço de 3 px no lugar do ponto (pisca; parado no movimento reduzido) |
| Casa tocada para corrigir | Fundo `--fio` atrás da letra; a próxima tecla troca só ela |
| Esperando o servidor (corrida) | A borda do trilho pulsa entre 100% e 50% de opacidade |
| **Linha vencedora** | Uma barra só, 3 px mais alta e 4 px mais larga de cada lado, letra 900 |
| Palavra revelada na derrota | Cápsula só com contorno de 2 px **em tinta**. Azul é só o que você achou |

### 3.3 Medidas (medido)

| | 320 × 568 | 360 × 640 | 360 × 780 | 390 × 844 |
|---|---|---|---|---|
| Casa / vão | 40 / 5 px | 48 / 6 px | 60 / 6 px | 62 / 6 px |
| Traço do anel / largura da ponte | 2,6 / 45 px | 3,1 / 54 px | 3,9 / 66 px | 4,0 / 68 px |
| Letra na peça / no anel / solta | 22,4 / 20,2 / 17,9 px | 26,9 / 24,2 / 21,5 px | 33,6 / 30,2 / 26,9 px | 34,7 / 31,2 / 27,8 px |
| Grade inteira | 220 × 265 px | 264 × 318 px | 324 × 390 px | 334 × 402 px |
| Tecla: toque (desenho) | 31 × 49,7 (27 × 43,7) | 35 × 56 (31 × 50) | 35 × 60 (31 × 54) | 38 × 60 (34 × 54) |
| APAGAR, toque | 46,5 × 49,7 px | 52,5 × 56 px | 52,5 × 60 px | 57 × 60 px |
| TENTAR | 304 × 48 px | 344 × 48 px | 344 × 48 px | 374 × 48 px |
| TENTAR na corrida / Pular | 212 × 48 / 84 × 48 px | 252 × 48 / 84 × 48 px | 252 × 48 / 84 × 48 px | 282 × 48 / 84 × 48 px |

```css
/* .pl é o contêiner de tamanho: container-type: size, já sem notch nem barra de gestos */
--vao: round(clamp(4px, 1.6cqw, 8px), 1px);   /* pixels inteiros: a emenda da barra fica lisa */
--fila: clamp(48px, 8.75cqh, 60px);              /* uma fila do teclado */
--casa: round(down, min(62px, (100cqw - 32px - 4 * var(--vao)) / 5,
        (100cqh - 44px - 28px - 3 * var(--fila) - 48px - 32px - 5 * var(--vao)) / 6), 1px);
```

A ponte passa 1 px de cada centro, para duas pontes seguidas não deixarem um risco entre elas. Navegador sem `round()` usa
a mesma conta sem arredondar (`@supports`).

De cima para baixo: topo 44, grade, recado 28, teclado, TENTAR 48. Nada rola em 320 × 568. Em tela mais baixa
que isso, a casa encolhe primeiro e o teclado por último.

### 3.4 O teclado

```
 Q  W  E  R  T  Y  U  I  O  P       10 colunas iguais, coladas no toque
  A  S  D  F  G  H  J  K  L         meia coluna para dentro
     Z  X  C  V  B  N  M  [ ⌫ ]     Z na mesma posição do teclado do celular
[            TENTAR            ]    barra própria, longe do APAGAR
```

- **A tecla vale no toque** (`pointerdown`), com vários dedos. Encolhe para 92% em 60 ms.
- Só o desenho tem espaço em volta (2 px nos lados, 3 px em cima e embaixo): entre duas teclas não há toque
  perdido. 5 px livres nas bordas da tela, por causa do gesto de voltar do Android. Segurar o APAGAR limpa a
  linha.
- A tecla guarda a **melhor** dica já vista e nunca piora. A letra que não está continua funcionando.
- **TENTAR** fica só no contorno até haver 5 letras; tocado antes, responde "Faltam 2 letras".
- **Teclado físico:** letras, Enter, Backspace e setas. Á e Ç viram a letra simples.

## 4. Telas do modo um celular

```
Catálogo → Letras → "Um celular ou vários?"
   ├─ Um celular → [1] Entrada → [2] Palavra do dia / [3] Jogo livre → [4] Acertou / [5] Não deu → [9] Compartilhar
   │                    └─ [6] Como jogar · [7] Estatísticas · [8] Config
   └─ Vários celulares → nome → código da sala → [10] em diante (seção 7)
```

- A pergunta já vem do LaGames para jogos com dois modos. **Um celular:** "Palavra do dia e jogo livre."
  **Vários celulares:** "Corrida: as mesmas palavras, ganha quem chegar primeiro."
- **Card do catálogo:** "Ache a palavra de 5 letras." · 1 a 16 jogadores · 🔤 (só se a capa não carregar).
  "Continuar partida" mostra "Palavra do dia · tentativa 3 de 6" e vai direto para ela.
- **O "voltar" do celular:** das telas internas para a entrada; de uma folha, fecha a folha; da entrada, sai do
  jogo. Nunca pergunta nada: a partida é salva a cada palpite.

### [1] Entrada

Capa a 120 px, "Letras", "Ache a palavra de 5 letras.", dois cartões e os links Como jogar · Estatísticas ·
Config.

| Cartão | Situação | Título | Linha de baixo |
|---|---|---|---|
| **Palavra do dia** | Não começou | Palavra do dia | 22 de dezembro · igual para todos |
| | No meio | Continuar a palavra do dia | Tentativa 3 de 6 |
| | Acertou | Palavra do dia: CANTO | Achou em 3 de 6. Amanhã tem outra. |
| | Não deu | Palavra do dia: CANTO | Amanhã tem outra. |
| **Jogo livre** | Não começou | Jogo livre | Quantas quiser |
| | No meio | Continuar o jogo livre | Tentativa 2 de 6 |

- O cartão preenchido (em tinta) é a palavra do dia; quando ela termina, passa a ser o Jogo livre. Tocar num
  dia feito reabre a grade, só para ver e compartilhar.
- **Ficou a de ontem pela metade:** link "Terminar a de ontem (21 de dezembro)". Começar a de hoje descarta a
  de ontem, sem contar nas estatísticas. Só a de ontem: as mais antigas somem.
- **Sem "?"** aqui: o link Como jogar já está à vista. O "?" fica na partida e no Preparar da corrida.
- **Save ilegível:** aviso no alto "Não deu para abrir a partida salva. Comece outra." e os cartões de "não começou".
  O aviso some quando a pessoa abre outra partida.

### [2] Palavra do dia e [3] Jogo livre

Topo com voltar, título e "?" (abre [6] sem perder nada). Sem relógio e sem contador.

| Momento | Recado (some em 2 s, salvo aviso) |
|---|---|
| Primeira vez | "Escreva uma palavra de 5 letras" (fica até a primeira letra) |
| TENTAR com menos de 5 | "Falta 1 letra" / "Faltam 2 letras" |
| Palavra desconhecida | "Não conheço essa. Não gastou." |
| Já tentou a mesma | "Você já tentou essa. Não gastou." |
| Modo exigente | "Use o N na 3ª casa" / "Falta usar o T" / "Faltam dois R" / "Falta mais um R" (já usou um, e são dois) |
| Última tentativa | "Última tentativa" (fica até enviar) |

- **Depois de enviar**, aparece a grafia certa: LAPIS vira LÁPIS. Havendo duas (FORCA e FORÇA), a mais comum.
- **Já se digita o próximo palpite** enquanto as dicas aparecem. Palavra recusada: as letras ficam.
- **Virou meia-noite no meio:** continua valendo para o dia em que começou. No fim, a folha diz "A de hoje já está aqui." no
  lugar de "Amanhã tem outra.", o botão principal é **Palavra de hoje**, e o compartilhar não diz "hoje".
- **Livre sem repetir** até todas as palavras saírem; aí recomeça. As já jogadas ficam na chave das estatísticas.
- **Modo exigente** (desligado): letra no lugar fica na casa; letra em outro lugar precisa aparecer, contando
  repetidas; a que não está continua permitida. Liga só na próxima palavra; desligar vale na hora.

### [4] Acertou e [5] Não deu

**Acertou:** a festa da 5.2; depois sobe a folha do resultado, que ocupa **só o lugar do teclado**: a grade fica inteira à
vista. O botão principal vem em cima e o outro embaixo; abaixo de 700 px de altura, lado a lado. Título pela tentativa: 1 "De
primeira!" · 2 "Só precisou de duas!" · 3 "Pegou rápido!" · 4 "Mandou bem!" · 5 "Chegou lá!" · 6 "Na última chance!".

- **Dia:** "Você achou em 3 de 6. Amanhã tem outra." · **Compartilhar** · **Jogar livre**
- **Livre:** "Você achou em 3 de 6." · **Compartilhar** · **Outra palavra**

**Não deu:** sem som triste, sem vermelho. A folha mostra "A palavra era" e **CANTO** na cápsula de contorno.

- **Dia:** "Desta vez não deu. Amanhã tem outra." · **Compartilhar** · **Jogar livre**
- **Livre:** "Desta vez não deu. A próxima já está aqui." · **Início** · **Outra palavra**

### [6] Como jogar

Abre sozinha na primeira vez. As três dicas e o exemplo cabem em 320 × 568 (medido); o resto rola.

> Escreva uma palavra de 5 letras e toque em TENTAR. O desenho de cada letra é a resposta:
> ● **No lugar.** Pode deixar onde está.
> ○ **Em outro lugar.** Ela existe, mas em outra casa.
> · **Não está.** Pode esquecer essa.
> Letras certas vizinhas se juntam. As 5 numa barra só: você achou. São até 6 tentativas. *(TANTO, com A N T O fundidas; CANTO)*

Abaixo, três itens que abrem ao tocar. **Letras repetidas:** "Cada letra só acende quantas vezes ela existe. Se
a palavra é BARCO e você tenta ARARA, só um A e um R acendem." **Acentos:** "Escreva sem acento e sem cedilha.
O jogo coloca depois: LAPIS vira LÁPIS." **Corrida:** "Ganha quem acertar primeiro a quantidade combinada. Errou as 6 ou
pulou: a palavra não conta, e entra outra. Pular libera depois do 1º palpite." No fim, **Entendi** e o link **Créditos** (9.4).

A mesma tela serve aos dois modos: na corrida, pelo "?" do Preparar e pelo menu, e some quando a corrida larga. Na 1ª vez, abre
por cima da primeira partida ou ao entrar na sala, menos para quem volta já correndo.

### [7] Estatísticas

Seletor **Palavra do dia | Jogo livre**. Dois números, "palavras" e "acertos", e barras "Em quantas
tentativas", de 1 a 6 e "Não deu". Barras em tinta; a do último acerto, em azul. **Vazio:** "Sua primeira
palavra aparece aqui." **Apagar:** "Apagar os números deste celular? Não dá para desfazer." · **Cancelar** ·
**Apagar**. Sem sequência, média ou ranking; a corrida não entra.

### [8] Config

| Opção | Valores (padrão primeiro) |
|---|---|
| Tema | Igual ao celular · Claro · Escuro |
| Som / Vibração (só onde o aparelho vibra) | Ligado · Desligado |
| Modo exigente: "Obriga a usar as dicas já reveladas. Vale a partir da próxima palavra." | Desligado · Ligado |
| Animações | Igual ao celular · Completas · Reduzidas |

### [9] Compartilhar

Uma folha com a frase, a chave **Com desenho** (desligada) e o botão **Mandar**, que abre o compartilhar do
celular. Sem ele, o botão é **Copiar** ("Copiado."); se copiar também falhar, o texto aparece selecionado, com
"Segure o texto para copiar." **A palavra nunca vai no texto.**

```
Dia:      Letras, 22 de dezembro: achei a palavra do dia em 3 de 6.      Com desenho, embaixo:
Não deu:  Letras, 22 de dezembro: hoje não deu.                          ○◌◌◌●
Livre:    Letras: achei a palavra em 4 de 6.                             ◌◌●●●
Última linha, sempre: lagames.lagames.workers.dev                        ●●●●●
```

No desenho, "não está" é o ◌, e não o ponto da grade: as três formas têm a mesma largura em 6 das 7 letras medidas, e as colunas se
alinham; com o ponto, não.

## 5. Movimento e som

### 5.1 Regras

1. Só `transform` e `opacity` se mexem. O brilho em volta da barra é desenhado uma vez e só muda de opacidade.
2. **Nada trava o teclado, e digitar não corta nada.** As letras entram na linha seguinte (ou na palavra seguinte, na
   corrida) enquanto as dicas ainda aparecem na de cima: uma coisa não cobre a outra. Testado com duas palavras certas
   enviadas em sequência, sem esperar: nenhuma letra perdida.
3. **Movimento reduzido** (sistema ou Config): as dicas aparecem juntas em 120 ms; sem tremida, faísca, luz,
   salto nem voo. Na vitória, a barra já aparece formada, com o brilho parado.

| Momento | O que acontece | Tempo |
|---|---|---|
| Letra entra / sai | Cresce de 70% a 100% / some | 90 / 60 ms |
| Palavra recusada | O trilho vai e volta 6 px, 3 vezes | 240 ms |
| Revelar | Da esquerda para a direita, uma a cada 85 ms, cada dica cresce no lugar em 160 ms; a ponte engrossa quando a vizinha chega. O trilho some e a linha de baixo vira o trilho novo | 0,5 s ao todo |
| Folha do resultado | Sobe 24 px e aparece | 240 ms |

### 5.2 O grande momento (dia e livre)

| Tempo | O que se vê | O que se ouve |
|---|---|---|
| 0 a 340 ms | A última ponte fecha: a linha vira **uma barra só**, engorda 16% na altura e assenta. Na largura cresce só 3%, para não sair da tela em 360 px. As outras linhas caem a 40% em 160 ms | Acorde cheio, logo depois da 5ª nota da escada |
| 0 a 410 ms | As letras pulam 9 px, em onda, uma a cada 42 ms | |
| 0 a 580 ms | Uma **faixa de luz** atravessa a barra e o **brilho azul** abre em volta | |
| 40 a 680 ms | 16 **faíscas** saltam das **4 emendas**, onde uma letra se juntou à outra, para cima e para baixo: bolinhas e anéis, em azul e coral. Passam entre as letras, não por cima | Brilho agudo curto |
| 900 ms | A folha do resultado sobe, e as outras linhas voltam a 100%: dá para rever a partida | |

A festa é a mesma na 1ª e na 6ª tentativa. O coral não aparece em nenhum outro momento.

### 5.3 O acerto na corrida (menos de 1 s)

Até 230 ms, as dicas aparecem quase juntas e a barra se fecha, enquanto as outras linhas somem; até 450 ms, salto e luz,
sem faíscas; até 700 ms, **a barra encolhe e voa para a ponta da trilha do alto**, que enche um passo; o "3 de 10" soma 1 e pulsa até 910 ms. A grade nova entra por
baixo já aos 180 ms: quem digita rápido vê a letra antes de a barra sair.

**Assim que o servidor responde, as teclas já escrevem na palavra seguinte:** ninguém espera a festa. Letras
digitadas entre o TENTAR e a resposta só ficam se a palavra continuar. No movimento reduzido, a barra aparece
pronta por 300 ms e o contador muda; a que completa a meta fica até o placar.

### 5.4 Sons

`criarMotorDeSom` de `src/core/som/`, tudo sintetizado, sessão `ambient`: toca junto com a música da pessoa e
obedece à chave de silêncio do iPhone.

| Som | Quando | Como |
|---|---|---|
| `tecla` / `apaga` | Cada toque | Clique seco de 20 ms, varia ±4% / o mesmo, mais grave |
| `recusa` | Palavra recusada | Dois toques abafados |
| `nada` / `outro` | Dica revelada | Toque surdo / nota curta sem brilho |
| `lugar` | Dica no lugar | **Escada de 5 notas** (sol, lá, dó, ré, mi), um degrau por letra certa da linha. Só a palavra inteira chega ao topo |
| `vitoria` / `acerto` | Acertou / acertou na corrida | As 5 notas juntas, 0,9 s / versão de 0,35 s |
| `naoDeu` | Fim sem acertar | Uma nota média, calma |
| `preparar`, `largada` | A contagem da corrida | Três toques e um aberto |
| `fim` | A corrida acabou, e não foi você que ganhou | Duas notas descendo |

O acerto das **outras pessoas** não toca, nem o aviso de que falta 1: numa roda de 16 viraria barulho sem parar. **Vibração** (Android):
recusa 30 ms; acerto 20, 40 e 60 ms; fim da corrida (de quem não ganhou) 80 ms.

## 6. As regras das dicas

**Uma letra só acende tantas vezes quantas aparece na secreta. As que estão no lugar contam primeiro; as outras
acendem da esquerda para a direita, enquanto houver sobra.**

```ts
type Dica = 0 | 1 | 2;                       // não está | em outro lugar | no lugar
function dicas(palpite: string, secreta: string): Dica[] {   // chaves: sem acento, ç = c
  const d: Dica[] = [0, 0, 0, 0, 0];
  const sobra: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {              // 1ª volta: no lugar; o resto da secreta vira sobra
    if (palpite[i] === secreta[i]) d[i] = 2;
    else sobra[secreta[i]] = (sobra[secreta[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) {              // 2ª volta: gasta a sobra
    if (d[i] === 0 && sobra[palpite[i]] > 0) { d[i] = 1; sobra[palpite[i]]--; }
  }
  return d;
}
```

| Palpite | Secreta | Dicas | | Palpite | Secreta | Dicas |
|---|---|---|---|---|---|---|
| ARARA | BARCO | ○○··· | | CACAU | CARTA | ●●·○· |
| NUNCA | CANTO | ··●○○ | | ERRAR | TERRA | ○○●○· |
| NINHO | VINHO | ·●●●● | | ERRAR | TREVO | ○●··· |
| MASSA | SABOR | ·●○·· | | SENTA | CANTO | ··●●○ |
| TERRA | CERTO | ○●●·· | | CAÇAR | MAÇÃS | ·●●●· |

- Duas contas escritas de formas diferentes concordaram nestes e em 1.456.849 pares de palavras reais, e o caso
  impossível (quatro no lugar e uma em outro lugar) nunca apareceu (medido). **Tudo isso vira teste.**
- **41% das sorteáveis têm letra repetida** (medido): não é caso raro.
- **A barra segue as dicas:** em ERRAR × TERRA só o terceiro R está cheio. **O teclado** usa a melhor dica da
  letra: em ERRAR × TREVO o R fica cheio, mesmo com dois R apagados na linha.
- O mesmo arquivo roda no celular e no servidor. Na corrida, só o servidor calcula.

## 7. Modo corrida

**Entra na primeira publicação.** É o modo de que o dono mais gosta, usa o mesmo motor e as mesmas listas, e a
sala do LaGames já tem o que ele pede, sem mudança nela.

**Por quantidade de palavras, e não por tempo:** mudança pedida pelo dono em 22/12/2026, depois de ver a primeira versão
("15 minutos é muito tempo"). Não há relógio em lugar nenhum da corrida.

### 7.1 As regras

> Todo mundo recebe as mesmas palavras, na mesma ordem. Cada pessoa vai no seu ritmo. Ganha quem acertar
> a quantidade combinada primeiro.

1. São 6 tentativas por palavra. **Acertou ou errou as 6, a próxima entra na hora.**
2. **Errou as 6:** a palavra fica perdida, sem outro castigo, e a resposta **não aparece**: "Essa ficou. As
   respostas vêm no fim." Outra pessoa ainda pode estar nela.
3. **Pular** libera depois do 1º palpite e pede um segundo toque ("Certeza?", 2 s). Custo: a palavra fica perdida
   e o tempo gasto não volta. "Pulou. A resposta aparece no fim."
4. **Só o acerto conta para a meta.** Errar ou pular não tira ponto nem adianta: a pessoa continua até completar **em acertos**.
5. **O acerto que completa a meta acaba a corrida na mesma hora, para todos.** O 1º lugar é de uma pessoa só. As outras
   ficam por número de acertos e, no empate, na frente quem chegou **antes** àquele número, na hora do servidor. Quem termina
   com zero divide o último lugar; o mesmo milissegundo também divide.
6. Sem modo exigente e sem dica: é igual para todo mundo.
7. **Sem limite de tempo.** Só uma corrida abandonada, 10 minutos sem ninguém dar um palpite que valha, a sala encerra
   sozinha com o placar que houver: ninguém fica preso nela.

**Por que pular não tem castigo extra (modelo):** em 10 minutos, quem joga no ritmo médio e nunca pula acerta 7,7
palavras; pulando toda palavra que começa sem nenhuma letra acesa, 7,5; com no máximo uma acesa, 6,4. "Pescar"
palavra fácil já sai caro. **Por que esse desempate:** cabe numa frase ("para passar, acerte mais uma") e dá para
acompanhar ao vivo.

### 7.2 A meta

Quem comanda escolhe: **5** (padrão), **10**, **20** ou **Outra**, qualquer número inteiro **de 1 a 50**, no − e no + ou
digitando. A revanche mantém a escolha. O servidor confere o número.

| Quanto a pessoa leva para completar (modelo) | **5** | **10** | **20** |
|---|---|---|---|
| Joga com calma / no meio / rápido | 11 / 6 / 3 min | 23 / 12 / 6 min | 46 / 25 / 12 min |

- **A corrida dura o que levar a pessoa mais rápida,** porque acaba com ela: com 5, de 3 a 6 minutos se houver
  alguém de ritmo médio ou rápido (modelo). Por isso o padrão é 5.
- **De onde vêm:** partidas simuladas com 1.207 palavras comuns e gente que às vezes esquece uma dica. Supondo 28, 17 e 9
  segundos por palpite, cada **acerto** custa 137, 74 e 36 segundos, e se perdem 10%, 5% e 3% das palavras. Um segundo modelo,
  escrito do zero, dá 101, 61 e 33. Os dois são otimistas: sabem a lista de cor. Gente de verdade deve levar mais.
- **Numa roda desigual, a pessoa mais rápida quase sempre ganha.** É a regra escolhida; quanto menor a meta, mais a sorte
  da palavra ajuda quem é mais lento.
- **O teto é 50:** é cerca de uma hora para quem joga no meio, e a mensagem do fim ainda cabe folgada (7.6).

### 7.3 A sequência

- O servidor sorteia **a meta e mais 20 palavras** com o sorteio seguro da sala (`src/core/sala/sorteio.ts`): sobra para quem
  erra ou pula no caminho.
- **Se acabar, não acaba:** quando alguém chega a 10 do fim, o servidor acrescenta mais 20, iguais para todo
  mundo. Só se o conjunto inteiro sair (umas 750 na mesma corrida) as palavras voltam a aparecer.
- Saem só do conjunto do **jogo livre**: a corrida nunca entrega uma palavra do dia.
- **Revanche sem repetir:** as palavras reveladas no fim ficam marcadas na sala; as que ninguém alcançou voltam
  ao sorteio, porque continuam secretas. A meta e umas poucas perdidas aparecem em cada corrida: com umas 750 no conjunto, são
  mais de 100 corridas de 5. Faltando, as mais antigas voltam primeiro.

### 7.4 As telas

**[10] Preparar.** Código da sala bem grande; a regra em uma frase, com o número escolhido dentro dela ("As mesmas palavras para
todos. Ganha quem acertar 10 primeiro."); os atalhos **5 · 10 · 20 · Outra** numa cápsula só (o escolhido em tinta); quem está na
sala; e a chave **Só assistir**. Em **Outra**, aparece embaixo o seletor **− 7 +**, com o número no meio, que também se digita: vazio ou
zero, volta o de antes; acima de 50, vira 50. De **2 a 16 pessoas** (o limite da sala, contando quem assiste). Quem comanda é a primeira
pessoa conectada, como no Papelito.

| Situação | Texto |
|---|---|
| Só uma pessoa correndo | "Só você por enquanto. Passe o código 4821 para a turma." · Começar apagado |
| Quem comanda, com duas ou mais correndo | **Começar com 4 pessoas**: o número mostra se falta alguém, sem rolar a lista |
| As outras pessoas | Os mesmos atalhos, sem poder mexer; fora deles, o número aparece no lugar de "Outra". "Ana escolhe quantas palavras e começa." |
| Alguém saiu / só assiste | "Duda · fora da sala", apagado / "Caio · só assiste". Nenhum dos dois impede de começar |
| Quem larga | Quem está na sala, na hora do toque, e não escolheu só assistir. Quem estava fora volta por [15] |
| Dica fixa | "Não fale a palavra em voz alta: outra pessoa ainda vai passar por ela." |

Com muita gente ou em tela baixa, **só a lista de pessoas rola**: "Só assistir" e **Começar** ficam sempre à vista.

**[11] Largada.** 4 segundos: "Preparar…", 3, 2, 1, no lugar do recado, com a grade na tela. **Já dá para
escrever**; o TENTAR libera no zero, junto em todos os celulares.

**[12] Correndo.** A tela da partida, com três trocas:

```
│ ≡        3 de 10           │  o seu progresso no centro; embaixo dele,
│          ▬▬▬─────          │  a trilha, que enche de azul a cada acerto
│        (grade 5 × 6)       │
│ (Bia 4) (Caio 4) (Você 3)  │  a fita ocupa o lugar do recado
│          teclado           │
│ [Pular]  [    TENTAR     ] │  Pular tem lugar fixo; apagado até o 1º palpite
```

- **A trilha é a ideia do jogo outra vez:** encher até virar uma barra só. A palavra certa voa para a ponta dela.
- **Das outras pessoas, só nome e número de acertos.** Nem dicas, nem em que palavra estão, nem se pularam: até
  uma grade sem letras entrega informação (estudo, 7.2).
- **A fita mostra 3 pessoas**, na ordem do placar. Se você lidera: você e as duas seguintes. Em 2º: quem lidera,
  você e a seguinte. Do 3º em diante: quem lidera, quem está logo acima de você, e você. Nomes cortados em 6
  letras (cabem em 320 px com dois algarismos, medido). Cada peça enche, em tom de fundo, rumo à meta; a de quem
  acerta pulsa.
- **Tocar na fita** abre o placar inteiro por cima da grade; tocar de novo, ou a próxima tecla, fecha. Recados tomam o lugar da fita
  por 1,5 s.
- **A uma palavra do fim:** quando alguém chega lá, o recado diz uma vez, sem som: "Falta 1 palavra para Bia." ou "Falta 1
  palavra para você." Se chegaram juntas, vale o aviso da outra pessoa: o seu progresso já está no alto. Com meta 1, não há aviso.
- **Menu ≡** (e o "voltar" do celular): Como jogar · Som · Tema · Sair da corrida · **Encerrar agora** (só quem
  comanda: "Encerrar a corrida para todo mundo? O placar fica como está."). A corrida não para.

**[13] O fim.** No instante em que alguém completa a meta, o teclado apaga e o recado diz por quê: "Bia acertou 10!", ou "Você
acertou 10!" enquanto a sua última barra voa. Encerrada antes: "Corrida encerrada." O que se escrevia fica no trilho. 1,1 s depois, o
placar. **[14] Placar:**

> **Bia ganhou!** · 10 palavras em 8:12
> 1 Bia 10 · 2 Você 7 *(chegou a 7 antes)* · 3 Caio 7 · 4 Duda 2 *(entrou aos 2:10)*

- **Com muita gente, só o placar rola,** já aberto na sua linha: "Ver as palavras" e os botões ficam sempre à vista. Abaixo de
  700 px de altura, os dois botões ficam lado a lado. Visto com 8 pessoas em 320 × 568 e 360 × 640.
- **Cada pessoa tem uma trilha** embaixo do nome, que enche até a meta: a sua em azul, as outras em `--contorno`.
  Com zero, fica vazia. A diferença se vê antes de ler os números, que continuam à direita.
- **Só ganha quem completa a meta:** "Você ganhou!" vem com a festa da 5.2. Encerrada antes: "Bia ficou na frente!" · "7 de 10
  palavras em 4:12", sem festa. Outros títulos de corrida encerrada: "Bia e Caio dividem o 1º lugar!" · "Ninguém acertou desta vez."
  Parada por 10 minutos: "Parou em 7 de 10 palavras: 10 minutos sem palpite." Em 320 px, os longos quebram em duas linhas.
- **Ver as 12 palavras:** na ordem, até a mais longe que alguém chegou, com quem acertou e em quantas: "CANTO · Bia
  3 · Você 4". Sem ninguém: "ninguém".
- **Outra corrida** (mesma meta, larga na hora) e **Mudar a meta** (volta a [10]) são de quem comanda; as outras
  pessoas leem "Ana começa a próxima." e têm a chave **Só assistir**. Cada corrida vale por si: não há placar
  acumulado.

**[15] Chegou atrasado.** "A corrida já começou. Quem está na frente tem **4 de 10**. Você começa da primeira palavra." ·
**Entrar agora** · **Só assistir**. Dá para entrar a qualquer hora.

**[16] Assistindo.** "Ganha quem acertar 10 primeiro." e o placar inteiro, **sem dica nem palavra**: quem assiste está na mesma roda e
poderia soprar. A frase vira "Falta 1 palavra para Bia." quando é o caso. **Entrar agora** continua ali.

### 7.5 Quem cai, quem volta, e o fim no meio de um palpite

| Caso | O que acontece |
|---|---|
| **Caiu a internet** | A corrida **não para**. O aviso "Reconectando…" do LaGames cobre o progresso; o recado diz: "Sem internet. A corrida continua." As letras ficam no trilho; TENTAR e Pular apagam |
| **Voltou**, ou fechou o app e tocou em "Voltar para a sala 4821" | Mesma palavra, mesmos palpites e dicas: tudo estava no servidor. Só as letras não enviadas se perdem |
| **Enviou e caiu antes da resposta** | O palpite leva o número da corrida, da palavra e da tentativa: repetido, o servidor recusa. Nunca vale dois. Na volta, o estado diz se ele contou; se não, as letras continuam no trilho |
| **Resposta demora** | 3 s sem resposta: o jogo chama `conferirConexao()` |
| **Não voltou** | Fica no placar com o que fez |
| **Quem comanda caiu** | A corrida segue; os botões passam para a próxima pessoa conectada, em até 1 minuto mesmo que o celular tenha sumido sem avisar (7.6). Ninguém fica preso em "Ana começa a próxima." |
| **Dois acertos finais quase juntos** | Vale o que o servidor aceitou antes. O outro não conta: a pessoa lê "Bia acertou 10!", a palavra dela fica no trilho e nenhum erro aparece |
| **Letras escritas, sem TENTAR, no fim** | Não contam |
| **A corrida acabou enquanto eu estava fora** | Na volta, o fim e o placar |
| **Todo mundo saiu** | 10 minutos depois do último palpite, a sala encerra sozinha; o placar espera quem voltar |

**Limites aceitos.** Quem digita o nome de alguém desconectado retoma o lugar dessa pessoa (regra da sala): aqui
isso só mostraria a grade dela, sem nenhuma resposta. E uma segunda aba com outro nome poderia "gastar" palavras
para a primeira: entre amigos, na mesma roda, não vale complicar.

### 7.6 No servidor

A sala do LaGames já tem tudo: `aplicar` confere no servidor, `visao` monta o que cada pessoa pode ver, `prazo` encerra
a corrida abandonada, `agora` acerta a largada e o sorteio é seguro. O ponto a ponto, com os arquivos, está no
[plano](../fase-6-palavra.md) (2.4 e 3), junto com o formato do estado e das ações.

**Liga `presencaImporta`**, como o Truco, sem tolerância. Sem isso, um celular que some sem avisar só apareceria como "fora da
sala" no próximo movimento, e na sala de espera ou no placar pode não haver movimento: todo mundo esperaria por alguém que
já foi. Com isso, a sala confere sozinha a cada minuto. **Não usa** mensagens efêmeras: o aviso "voltou", que vem junto, é
ignorado. **O `PROTOCOLO` não sobe:** um app antigo não conhece o jogo, e a
`TelaDaSala` já pede para atualizar. Mudou uma ação ou a visão depois de publicado, aí sobe.

O que as regras precisam cumprir:

- `comecaEm = agora + 4 s`; `prazo` = o último palpite que valeu (antes do primeiro, a largada) + 10 minutos, só na fase
  `corrida`. Se o alarme atrasar e alguém ainda jogar, o palpite vale e a conta recomeça.
- **O acerto da meta e o fim são o mesmo passo:** a sala trata uma mensagem por vez, então o 1º lugar nunca se divide.
- **A visão** é montada campo a campo: os meus palpites com dicas e a grafia certa, a meta e `{ id, certas,
  lugar }` de cada pessoa. A grafia da resposta só sai para quem acertou, ou na fase `fim`.
- **O que o jogo mostra quando o servidor recusa** vem no `aviso` da sala, com o texto pronto da tabela [2]. A
  recusa de um palpite repetido ou atrasado tem texto fixo, exportado pelas regras, e a tela a ignora.
- **Palavra desconhecida:** o celular confere antes na lista dele. Se não achar, **ainda pergunta ao servidor**: um
  app desatualizado poderia não conhecer uma resposta nova, e recusar a palavra certa seria o pior erro.
- **Tamanho (medido, nomes de 20 letras):** cada mensagem tem 1,2 KB com 4 pessoas e 2,3 KB com 16; no pior fim (16 pessoas com
  49 acertos de 50), 24 KB, e o estado gravado, 41 KB. Com meta 10 e 16 pessoas, 6 e 10 KB.

## 8. Acessibilidade

- **Nunca só cor** (3.1). Teclas com toque de 31 × 48 px ou mais; tudo fora do teclado, 44 px ou mais, menos a
  fita (28 px; o placar também abre pelo menu).
- **Leitor de tela:** um anúncio por palpite: "Tentativa 1 de 6, TEMPO. O no lugar. T em outro lugar. E, M e P não
  estão." Vitória: "Acertou: CANTO, em 3 de 6." Tecla: "R, no lugar". Linha da vez: "C, A, N, faltam 2". Letra repetida com dicas
  diferentes diz qual é: "1º A e 1º R em outro lugar. 2º A, 2º R e 3º A não estão." Cada recado também é falado; "Última
  tentativa", junto com a resposta da 5ª.
- **A grade** é uma lista de 6 linhas, cada uma com o texto do palpite e das dicas; as peças são só desenho.
- **Na corrida**, só o que é seu (com o progresso: "Acertou: LIVRO, em 3 de 6. 4 de 10."), a largada, mais "Falta 1 palavra para
  Bia.", quem completou a meta e o placar no fim ("Bia ganhou! 10 palavras em 8:12. Você ficou em 2º lugar, com 7."). No Preparar,
  a frase da meta é falada a cada mudança, para todo mundo.
- **O foco** vai para o título da tela que abre, ou para a folha, e volta para o botão que a abriu. A folha que troca de assunto
  ("Encerrar agora") recebe o foco de novo, com a pergunta como nome. O placar aberto pela fita, fechado por uma tecla, não devolve
  o foco: o Enter seguinte é do TENTAR. O fundo escuro das folhas fecha no dedo e fica fora do Tab.
- **Letra do celular maior** (até 130%): os textos crescem e as telas rolam; grade e teclado já ocupam o máximo. A folha do
  resultado cresce só até a grade continuar inteira à vista.
- **Alto contraste do sistema:** as cores dele no lugar das nossas, com as mesmas formas: peça cheia, anel, letra solta. Quem só
  pede mais contraste recebe os cinzas mais escuros. Nos dois, a trilha vazia é só um contorno.
- **Tela acesa** só na corrida (`src/core/telaAcesa.ts`). **Foco** visível: anel de 3 px em tinta.
- **Meta:** terminar uma palavra do dia só ouvindo, no TalkBack e no VoiceOver.

## 9. As palavras

O filtro mora em [`ferramentas/palavra/`](../../ferramentas/palavra/) e **já rodou** em 22/12/2026: **umas 18 mil aceitas e
1.256 sorteáveis**, 41% delas com letra repetida ([relatório](../../ferramentas/palavra/relatorio.md)). **Se esta seção e o
script discordarem, vale o script.**

### 9.1 De onde vêm

| Fonte (baixada em 22/12/2026, fora do repositório) | Para quê | Vai para o app? |
|---|---|---|
| **VERO 3.2**, de Raimundo Santos Moura (LGPL 3 e MPL) | O que existe; verbetes; nomes próprios (raiz com maiúscula) | Sim, a lista derivada |
| **Wikidata** (CC0) | 2ª fonte de verbete e classe | Só confere |
| **FrequencyWords pt_br** (CC BY-SA 4.0) | O que é comum | Só confere: nem números nem ordem são publicados |

O dono autorizou baixar. As licenças foram lidas nos arquivos: o VERO diz "LGPL 3 **e** MPL", sem a versão da MPL.
Vale o caminho cauteloso do estudo (6.2): cumprir as duas, com a lista em arquivo próprio, aviso, crédito e o
script publicado. O MorphoBr, previsto no estudo, **não foi preciso**. O script guarda o endereço e a impressão
digital de cada arquivo e para se um deles mudar.

### 9.2 Os critérios

Chave = a palavra sem acento e com ç = c. Cada palavra cai no **primeiro** critério que não cumpre, e é ali que o
relatório a conta. O dono não revisa nada: isto substitui a revisão dele.

**Aceitas** (o palpite existe?): o VERO expandido, raízes mais regras, com 5 letras. Sai o que é (A1) nome próprio
ou sigla; (A2) tem hífen, apóstrofo, ponto, número ou letra de fora; (A3) é pedaço de verbo que só existe antes do
hífen (CANTÁ-LO); (A4) está marcado no próprio VERO como proibido ou incorreto; (A5) é insulto contra grupos
(`bloqueadas.txt`); (A6) tem a mesma chave de uma grafia mais comum. Palavrão comum continua valendo como palpite.
Depois **entram** palavras do dia a dia que o VERO não tem (`acrescentadas.txt`). O script para se o total sair de
6.000 a 25.000: seria sinal de erro, não de língua.

**Sorteáveis** (pode ser resposta?): das aceitas, cai quem…

| | | | |
|---|---|---|---|
| **S1** | é plural de outra palavra: GATOS (ficam LÁPIS e TÊNIS) | **S7** | é tema que não entra: ofensa, sexo, violência, morte, doença, droga (`evitar.txt`) |
| **S2** | é verbo conjugado sem verbete próprio: SENTE (fica CANTO) | **S8** | tem outra grafia conhecida que só muda no acento: SÁBIA/SABIÁ |
| **S3** | é feminino, diminutivo ou derivada sem verbete próprio: LINDA | **S9** | é pouco usada no Brasil: menos de 0,3 vez por milhão de palavras de legenda |
| **S4** | é palavra de ligação, pronome ou contração: MINHA (`funcionais.txt`) | **S10** | foi retirada na conferência (`excecoes.txt`, com o motivo) |
| **S5** | também é nome próprio: PORTO (VERO ou `nomes.txt`) | **S11** | sobra numa família de mais de 6 que só mudam uma letra na mesma casa: _ENTE |
| **S6** | tem cara de estrangeira: k, w, y, sh, th, consoante dobrada, final raro: PIZZA | | |

**Alvo: 800 a 1.600 sorteáveis.** Fora da faixa, mexe-se no S9, nunca no S5, S7 ou S8: perder PORTO é barato;
sortear uma palavra ruim, não. **Palavras-canário** (`canarios.txt`) têm destino conhecido: CANTO e LÁPIS precisam
passar; GATOS, LINDA e PIZZA, cair. Com uma fora do lugar, o script para e não grava nada.

### 9.3 O relatório e a conferência do Claude

O script escreve o relatório: quantas caíram e sobraram em cada critério, amostras **em ordem alfabética**, o que passou
e os números usados. O Claude lê só o que passou, em lotes:

1. **Uma pergunta por palavra:** "quase toda pessoa adulta no Brasil conhece, e ninguém estranha nem se ofende?"
   Dúvida é Não, com motivo: obscura, sensível, nome, estrangeira, forma, grafia, regional, dúbia.
2. **Mais de uma leitura, em ordens diferentes** (alfabética, de novo, e por terminação). Quem sai numa não volta. Foram
   três na primeira rodada e mais uma na revisão final: de umas 1.600 lidas, 354 saíram.
3. **Conserta o filtro antes da palavra:** muitos Não pelo mesmo motivo pedem critério melhor e outra rodada. Olha
   também as mais comuns que caíram.

**Testes no `npm test`:** toda sorteável é aceita; nenhuma chave repetida; nenhuma em `evitar.txt`; dia e livre sem
palavra em comum; no mínimo 400 em cada conjunto. Palavra ruim que escapar sai no deploy seguinte; no calendário do
dia, é trocada **no mesmo lugar** da ordem.

### 9.4 Créditos e licença

A tela Como jogar → Créditos mostra o texto pronto de [CREDITOS.md](../../ferramentas/palavra/CREDITOS.md) (VERO, licenças,
FrequencyWords e Wikidata), com o link para a pasta no repositório (o endereço vem do git, no build: não fica escrito no
código), e "**Letra:** Nunito (OFL)". As listas moram em
arquivos só delas, com o aviso no topo; as licenças completas estão no fim do CREDITOS.md.

**As licenças vão dentro do app**, porque é o que a LGPL pede (4 b) e porque o build apaga os comentários das listas. O link
**Ler as licenças** abre o CREDITOS.md inteiro, carregado só ao tocar e guardado para uso sem internet. Um arquivo solto em
`public/` não serviria: com o app instalado, o endereço dele abriria o LaGames.

**A permissão do dono:** o CREDITOS.md tem um parágrafo "Permissão" que deixa qualquer pessoa trocar as listas e montar o app de
novo. É uma permissão sobre o código **dele**, e ele a deu em 22/12/2026, ao responder que não se importa que usem o código. Vale só
para isso: o resto do código não muda de licença. Está no [plano](../fase-6-palavra.md), seção 8.

### 9.5 O que muda por o repositório ser público

| Público, no repositório | Fora dele |
|---|---|
| Script, critérios, canários, listas de apoio, relatório | Arquivos baixados; números e ordem de frequência |
| Aceitas; sorteáveis em **ordem alfabética**, sem dizer qual é do dia e qual é do livre | **`calendario.txt`**: quais são do dia, e em que ordem |

- **`calendario.txt`** é criado uma vez, com sorteio seguro, **sem aparecer na tela nem no relatório**. Fica no
  `.gitignore`; a cópia é a do OneDrive. **Nunca** se reordena; palavra nova só entra no fim. Começa com 500
  palavras (mais de um ano); as outras, umas 750, são do livre e da corrida. Ao acabar, recomeça. O repositório guarda
  só um código que confere os dias já passados.
- Um passo automático gera `palavras/dia.ts` a partir dele, também fora do git. Sem o arquivo, usa um **calendário de
  exemplo**, e **o deploy é recusado**: senão a palavra do dia mudaria para todos.
- **Cuidado com os outros chats:** quem trabalha numa cópia do projeto (`.claude/worktrees/`) não tem o arquivo. O
  passo o procura na pasta principal do repositório, então o deploy de outro jogo não quebra nem troca a palavra.
- **Limite honesto:** o jogo funciona sem internet, então as respostas estão no app publicado (como números, para
  ninguém ler a de amanhã sem querer). Quem procurar, acha, e só estraga o próprio jogo. **Na corrida isso não
  vale:** a sequência é sorteada no servidor e só aparece no fim.

## 10. Decisões tomadas aqui

O dono pediu para não ser consultado; cada uma pode ser trocada.

| # | Decisão | Alternativa deixada de lado |
|---|---|---|
| 1 | **Uma cor só**, azul, e só no que está certo | Duas cores de dica: mais perto do gênero, menos limpo |
| 2 | **Círculos que viram barra** | Blocos de canto redondo: perto demais dos quadrados |
| 3 | **Capa: o L de peças**, a última ainda anel | A barra e As tentativas (2.3), prontas em `palavra-logos/` |
| 4 | **Nome fica, com o homônimo registrado** | Trocar por causa de um jogo do itch.io |
| 5 | **Corrida até N acertos** (regra do dono): 5, 10, 20 ou de 1 a 50, com 5 de padrão | 10 de padrão: o dobro do tempo, e o dono achou a versão por minutos comprida |
| 6 | **A meta e mais 20 palavras**, e outras 20 quando preciso | Lista curta que acaba, ou infinita sem conferência |
| 7 | **Pular sem castigo extra**, depois do 1º palpite | Perder segundos: travaria o teclado |
| 8 | **Desempate por quem chegou antes**, do 2º lugar em diante | Menos palpites: difícil de acompanhar ao vivo |
| 9 | **Errou, a resposta fica para o fim** | Mostrar na hora: outra pessoa pode estar nela |
| 10 | **Das outras pessoas, só nome e acertos**, até para quem assiste | Mostrar grades ou em que palavra estão |
| 11 | **Quem atrasa pode entrar** a qualquer hora, da 1ª palavra | Só assistir |
| 12 | **Quem comanda pode só assistir** e a corrida não tem placar acumulado | Vitórias somadas na sala |
| 13 | **Calendário fora do repositório**, com trava no deploy | Calendário embaralhado dentro dele |
| 14 | **Faíscas que saltam das emendas** | Faíscas em volta da barra toda: vistas na tela, sujavam as letras de cima |
| 15 | **Digitar não interrompe a revelação** | Pular para o fim a cada toque: cortava a festa de quem digita rápido |
| 16 | **Placar com trilhas até a meta**, a sua em azul | Só números |
| 17 | **A sala confere a presença sozinha** (7.6) | Não conferir: a turma podia ficar esperando quem já saiu |
| 18 | **"Começar com 4 pessoas"** | Só "Começar": com 8 na lista, não se vê quem falta |
| 19 | **Dúvida é Não, de novo:** mais 14 palavras fora do sorteio (TROVA, SOLDO, OXALÁ, PATIM…) | Deixar passar o que metade das pessoas perguntaria o que é |
| 20 | **Encerrada antes da meta, ninguém "ganhou":** quem tem mais "ficou na frente", sem festa | Festa para quem liderava |
| 21 | **O fim fica 1,1 s na grade** antes do placar, com o motivo no recado | Placar na hora: cortava o voo da última barra e pegava os outros no meio de uma letra |
| 22 | **"Falta 1 palavra" é só um recado**, uma vez por pessoa, sem som | Som ou faixa fixa: com 16 pessoas, não pararia |

**Depois da primeira publicação:** um escolhe a palavra, duas palavras, dica paga com tentativa, corrida solo.
