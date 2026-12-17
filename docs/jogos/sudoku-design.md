# Sudoku — Design do jogo

> **Como o Sudoku se apresenta** no modo um celular (1 jogador, offline): identidade, todas as
> telas passo a passo, efeitos, sons e a arquitetura técnica. O **porquê** das escolhas de jogo
> (geração, níveis, técnicas, funcionalidades, facilitadores) está no
> [sudoku-estudo.md](sudoku-estudo.md), aprovado pelo dono. Este documento parte do estudo, não
> o repete e **não muda nenhuma decisão dele**. Onde algo pede um ajuste ou ainda está aberto,
> está na seção 12 como **decisão do dono**.
>
> Base: o estudo; o protótipo do motor em [prototipos/sudoku/](../../prototipos/sudoku/)
> (gerador, prova de solução única, avaliador por técnicas, benchmarks); a amostra visual
> [caderno-amostra.html](../../prototipos/sudoku/caderno-amostra.html) com os tokens prontos em
> [caderno-tokens.css](../../prototipos/sudoku/caderno-tokens.css); e 5 frentes de design
> (identidade, telas, sons e efeitos, logo, técnica), cruzadas entre si na seção 11.
> Status: ✅ aprovado pelo dono. Decisões da seção 12: o nível do puzzle do dia é **aleatório**;
> todas as outras seguem a recomendação. Plano de construção: [../fase-4-sudoku.md](../fase-4-sudoku.md).

---

## 1. Os 8 pilares

O Papelito é uma festa; o Sudoku é uma escrivaninha. Os pilares seguem a mesma lógica dos do
Papelito, com o clima oposto. Se uma tela nova surgir, ela responde a eles.

1. **O tabuleiro é o centro.** Tudo o mais recua: faixa do topo pequena, ferramentas
   discretas, a cor do nível nunca entra no tabuleiro. Nada passa por cima dos números nem das
   anotações.
2. **Calmo por padrão.** Sem pressa nem punição. Cronômetro discreto (dá para esconder), sem
   música, nenhum vermelho gritando: o vermelho existe só para conflito e erro.
3. **Ver sem procurar.** Os destaques fazem a varredura braçal (a cruz, os números iguais, o
   foco do número). A atenção vai para pensar, não para caçar números com os olhos.
4. **Cada toque responde na hora, em voz baixa.** Destaque imediato, número entra em 120 ms,
   som de lápis. Nenhuma animação trava o toque.
5. **A ajuda ensina, não resolve.** Dica em degraus; ajudas fortes ficam registradas no
   resultado, sem punição; a dificuldade é medida "no papel".
6. **Feito para o polegar.** Teclas grandes embaixo, sempre no mesmo lugar. Uma tecla esgotada
   apaga, mas nunca some.
7. **Nunca só cor.** Cada estado importante tem também uma forma: borda, anel, triângulo,
   risco, tracejado, listras ou peso da letra.
8. **Fechar no alto, com um sino.** Uma só celebração de verdade, no fim: a folha concluída e
   o "retrato" da partida.

**Uma distância de leitura só.** Ao contrário do Papelito, não há tela de SALA: todas as telas
são de **MÃO** (30 a 40 cm). A ação principal fica sempre embaixo, no alcance do polegar.

---

## 2. Identidade visual — direção "Caderno"

Papel e tinta no claro; lousa e giz no escuro. O LaGames continua neutro; o Sudoku é um
caderno aberto sobre a mesa. Para ver os estados lado a lado nos dois temas, abra
[caderno-amostra.html](../../prototipos/sudoku/caderno-amostra.html) no navegador.

### 2.1 Logo

Três propostas, todas em SVG puro (letras e números desenhados com traços, sem fonte nem link
externo), na paleta Caderno. Arquivos em [sudoku-logos/](sudoku-logos/), cada uma com o
**símbolo** (ícone) e a versão **completa** (símbolo + nome).

| Proposta | Ideia | Em 48 px | Prós | Contras |
|---|---|---|---|---|
| **1. "Casa azul"** ([símbolo](sudoku-logos/logo-1-casa-azul-simbolo.svg), [completo](sudoku-logos/logo-1-casa-azul-completo.svg)) | Uma caixa 3×3 em tinta sobre folha creme com quadriculado leve: três números impressos (5, 1, 3), uma casa com anotações a lápis e a casa do canto selecionada, com um **9 à caneta azul**. No nome, o "o" é o **anel azul de caneta** | O mais legível: caixa, números e quadrado azul. Ainda se entende em 32 px | Usa a linguagem do próprio tabuleiro (tinta = dado, azul = "foi você", cinza = anotação, borda = seleção): o logo já ensina o jogo. Funciona no catálogo escuro e no tema claro | O mais literal: grade com números é o caminho comum dos apps de Sudoku. Em 48 px as anotações viram textura |
| **2. "Caderno"** ([símbolo](sudoku-logos/logo-2-caderno-simbolo.svg), [completo](sudoku-logos/logo-2-caderno-completo.svg)) | Página de caderno de espiral, levemente torta, sobre fundo azul de caneta; grade 9×9 traçada à mão, alguns números, um lápis na diagonal. Nome com letras inclinadas e sublinhado azul | Lê-se "caderno com grade", sem precisão; os números somem | O mais caloroso e com mais personalidade; o quadrado azul se destaca no catálogo | Muitos detalhes; precisa de versão simplificada para 32 px. Põe azul no fundo, quando o azul é reservado para o que o jogador escreve |
| **3. "Anotação"** ([símbolo](sudoku-logos/logo-3-anotacao-simbolo.svg), [completo](sudoku-logos/logo-3-anotacao-completo.svg)) | Zoom numa única casa, a giz sobre a lousa: anotações 1, 3, 8 e o **7 escolhido**, aceso como no estado "mesmo número". Nome em maiúsculas espaçadas, com o O azul | Um quadrado branco com um ponto azul: simples | O mais diferente e o mais "concentração"; ótimo no escuro | Menos óbvio para quem não joga; todo escuro, quando o tema principal é papel claro; contrasta menos no catálogo escuro |

**Recomendação (escolhida pelo dono, 12.1): Proposta 1, "Casa azul".** É a que junta legibilidade em 48 px (e 32), calma
e coerência com o tabuleiro. Para ficar menos genérica, trazer duas ideias das outras: o
**tremor de mão** nas linhas grossas (da 2) e a **versão lousa** como variante do tema escuro
(da 3: tinta vira giz `#ECEDF2`, caneta vira `#8DB8FF`, papel vira `#1E2027`).

**Falta antes de virar ícone do app:**
- a variante escura (lousa) da proposta escolhida;
- o ícone *maskable* do Android: na proposta 1, os cantos da caixa saem da zona segura
  circular; reduzir a caixa ~15% nessa versão;
- a versão monocromática para o ícone temático do Android;
- se o dono quiser o desenho exato da Atkinson Hyperlegible Next no nome, converter as letras
  em contornos (a licença OFL-1.1 permite) e embutir como *paths*;
- tirar o fundo de visualização (`<rect id="fundo">`) dos arquivos "completo" ao usar dentro
  do jogo;
- ligar o ícone ao card do catálogo (hoje o `manifest.ts` usa um emoji). O `Manifesto` de
  `src/core/jogo.ts` **não tem campo de ícone**: é uma mudança pequena no shell, que serviria
  também ao logo do Papelito.

**Conferido nos arquivos:** os 6 SVGs são XML válido, têm `<title>`, não usam `<text>` nem
link externo, e foram rasterizados em 48, 32 e 24 px sobre o fundo do catálogo. A 1 continua
lendo-se como "caixa com números e canto azul" em 32 px; na 2 os números somem já em 48 px; a
3 quase desaparece no catálogo escuro (escuro sobre escuro).

O script que gerou os SVGs e as prévias ficaram na pasta temporária da sessão: se o logo for
ajustado, copiar o script para `prototipos/sudoku/` antes.

**Onde o logo aparece:** card do catálogo (ícone), abertura e "Como jogar". **Nunca durante a
partida**, onde o tabuleiro é o centro.

### 2.2 O conceito: um caderno com 6 materiais

Cada coisa no tabuleiro é um material de escrivaninha. É isso que deixa a identidade fácil de
entender sem explicação.

| Material | Claro (papel) | Escuro (lousa) | O que é no jogo |
|---|---|---|---|
| Papel | creme | grafite (nunca preto puro) | célula, página |
| Impresso | tinta quase preta, peso 700 | giz branco | pista (o número que já vem) |
| Caneta azul | azul de caneta, peso 500 | giz azul | número do jogador, seleção |
| Lápis | grafite cinza, pequeno | giz cinza | anotações |
| Marca-texto | amarelo | giz amarelo | dica, ondas de recompensa |
| Caneta vermelha (a "da professora") | vermelho | giz rosa | conflito e erro |

A **régua** forma as linhas grossas das caixas, em tinta (ou giz). Cada nível tem a sua
**capa de caderno**, que aparece só na faixa do topo, na pausa e no cartão final.

### 2.3 Cores

**Superfícies e tintas:**

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--papel` | `#F3EEE2` | `#15171C` | Fundo do jogo (no escuro, quase a mesma luminância do shell `#14121F`: 1,03:1, a entrada não ofusca) |
| `--pontos` | `#DDD5C3` | `#1D2026` | Pontilhado do papel: ponto de 1 px a cada 20 px, sutil de propósito |
| `--superficie` | `#FFFDF7` | `#1E2027` | Cartões, folhas, aba Config |
| `--borda` | `#DDD5C4` | `#30333C` | Borda de cartões e teclas |
| `--tinta` | `#1F1D24` | `#ECEDF2` | Pista e texto principal |
| `--tinta-suave` | `#615B6B` | `#A3A7B3` | Texto secundário (só sobre papel, superfície ou célula) |
| `--caneta` | `#2457B0` | `#8DB8FF` | Número do jogador, borda da seleção, anel dos iguais |
| `--lapis` | `#5C5866` | `#ADB1BD` | Anotações |
| `--erro` | `#B3261E` | `#FF9E96` | Conflito e erro |
| `--dica` | `#7A5200` | `#E8C060` | Contorno e texto da dica |
| `--linha-fina` | `#B9B1A0` | `#4A4E5A` | Linhas entre células (1 px) |
| `--linha-caixa` | `#2B2A33` | `#A9ADBA` | Linhas entre caixas e borda externa (3 px) |

**Capas dos níveis.** O nível aparece **sempre com nome e pontinhos**, nunca só pela cor (na
simulação de tritanopia, Fácil e Médio ficam parecidos; o nome resolve).

| Nível | Capa (fundo) | Nome sobre o papel (claro / escuro) | Marca |
|---|---|---|---|
| Fácil | sálvia `#2F6B4F` | `#2F6B4F` / `#7FCB9F` | ●○○○○ |
| Médio | azul-petróleo `#1D5F7A` | `#1D5F7A` / `#7CC3E0` | ●●○○○ |
| Difícil | ocre queimado `#8A5A0B` | `#8A5A0B` / `#E7B25A` | ●●●○○ |
| Especialista | vinho `#8E2846` | `#8E2846` / `#F08AA5` | ●●●●○ |
| Mestre | índigo `#3A3582` | `#3A3582` / `#ADA8F5` | ●●●●● |

Sobre as capas, o texto é sempre papel `#FFFDF7` (5,8 a 10,3:1).

### 2.4 Estados da célula

Cada célula tem **uma camada de fundo** (vale a de maior prioridade), **uma cor de número** e
**marcas que se somam**. É a tabela de 6 estados do estudo (6.1), detalhada com a dica e o
foco do número.

| # | Estado (fundo) | Claro | Escuro | Forma, além da cor |
|---|---|---|---|---|
| 1 | Selecionada | `#C9DBF6` | `#2E4466` | **Borda interna de 3 px** em `--caneta` |
| 2 | Conflito | `#FBE4E1` | `#3A2224` | **Triângulo** vermelho no canto de cima à direita (28% da célula) |
| 3 | Dica, célula-alvo (degrau 3) | `#FFF0A3` | `#4A3F17` | Marca-texto; as células do "porquê" ganham **contorno pontilhado** ocre |
| 4 | Mesmo número | `#DFE9F8` | `#26334A` | **Peso 800** (pista) / 700 (jogador) + **anel fino** de 1,5 px em `--caneta` |
| 5 | Foco do número: onde ele NÃO pode ir | `#E2DCCD` | `#141519` | **Listras diagonais** (1 px a cada 6 px) |
| 6 | Linha e coluna (a cruz) | `#EFE9DB` | `#272A33` | Só o tom |
| 7 | Caixa | `#F6F1E6` | `#23262E` | Só o tom |
| — | Normal | `#FFFDF7` | `#1E2027` | — |
| — | Anotação acesa | bolinha `#C3D5F2` | `#36507C` | Peso 800 + bolinha atrás do número |

- **Cor do número:** pista em `--tinta` (700); jogador em `--caneta` (500); número em conflito,
  ou errado com "Mostrar erros: Na hora", em `--erro`. O estudo pede **os dois números do
  conflito em vermelho**; a frente de identidade propõe manter a pista em tinta (decisão 12.4).
- **Marcas que se somam:** o triângulo de conflito aparece mesmo com a célula selecionada; o
  erro é um **risco diagonal** de 2 px em `--erro`, por trás do número; a dica degrau 1 é um
  **contorno tracejado** de 3 px na unidade; a dica degrau 3, o contorno pontilhado nas células
  do porquê.
- **Conflito × erro:** mesmo vermelho, formas diferentes (fundo rosado + triângulo × risco),
  como manda o estudo 6.4.
- **Foco do número** (tecla segurada): as células possíveis ficam limpas, as que têm aquela
  anotação acendem, e a cruz e a caixa somem enquanto o foco durar.

### 2.5 Contraste e daltonismo (calculados)

Contrastes pela fórmula WCAG 2.x, por script, e conferidos na tela da amostra.

- **Todo texto passa de 4,5:1 em todo fundo de estado.** Os piores casos: erro sobre a
  selecionada no claro (4,65) e lápis sobre a selecionada no escuro (4,59). Pista sobre célula:
  16,4:1 (claro) / 13,9:1 (escuro).
- **Regra de uso:** `--tinta-suave` nunca vai sobre os fundos de estado (daria 4,09 no escuro).
  Sobre a bolinha só vai a anotação acesa.
- **Elementos que não são texto (≥ 3:1):** linha da caixa 7,3 a 13,9; borda da seleção ≥ 4,9;
  anel dos iguais ≥ 5,6; triângulo ≥ 4,6; risco de erro ≥ 4,6 (é o mesmo vermelho do triângulo
  e também pode cair na casa selecionada: 4,65 no claro); contorno da dica ≥ 4,9.
- **Três itens ficam abaixo de 3:1 de propósito:**
  - **as linhas finas, a ~2:1.** Quem define a estrutura são as linhas das caixas. Uma linha
    fina a 3:1 ficaria quase tão forte quanto a da caixa e apagaria a hierarquia; é a escolha
    de todos os apps de referência (decisão 12.5);
  - **os tons de fundo e as listras**, porque cada estado importante tem a sua forma;
  - **a tecla esgotada a 35%**: controle desativado fica fora da exigência.
- **Daltonismo** (simulação Machado 2009, ΔE2000): pista × jogador se distinguem em todos os
  tipos (ΔE ≥ 21) e ainda há a diferença de peso. O fundo rosado do conflito quase some na
  protanopia e na deuteranopia (ΔE 4,2 a 4,6): **por isso o triângulo é obrigatório.** Os
  fundos "igual" e "selecionada" quase não se distinguem entre si: quem diferencia é a borda de
  3 px.

### 2.6 A grade

- **Sem célula torta.** O fundo do tabuleiro é a cor da linha da caixa. As 9 caixas ficam
  separadas por um vão de 3 px, e as células de cada caixa por um vão de 1 px sobre a cor da
  linha fina. Assim as 81 células têm o mesmo tamanho e a borda externa (3 px) é igual às
  linhas internas das caixas.
- **Cantos:** raio de 10 px por fora, como um cartão sobre o papel.
- **Textura:** nenhuma dentro do tabuleiro (legibilidade primeiro). A página em volta é um
  **papel pontilhado** feito só com CSS (`radial-gradient`); no escuro ele quase some.
- **Sem sombra pesada:** o tabuleiro se destaca pela borda de tinta.

### 2.7 Tipografia

| Uso | Fonte | Peso | Tamanho |
|---|---|---|---|
| Pista | **Atkinson Hyperlegible Next** | 700 (800 quando "igual") | 60% da célula |
| Número do jogador | idem | 500 (700 quando "igual") | 60% da célula |
| Anotação | idem | 500 (800 quando acesa) | 28% da célula, **mínimo 10 px** |
| Teclas | idem | 600 | 26 px (14 px com o lápis ligado) |
| Cronômetro | idem, `tabular-nums` (obrigatório: os algarismos padrão da fonte são proporcionais; ela tem `tnum`, conferido no arquivo) | 600 | 17 px, em `--tinta-suave` |
| Interface (menus, Config, dica) | idem | 400–700 | tamanho do sistema (rem) |
| "Resolvido!" do cartão final | Shantell Sans (já está no projeto) | 600 | 32–40 px, em `--caneta` |

**Tamanhos por largura de tela.** O tabuleiro tem a largura da tela menos 16 px, com teto de
540 px, e também se limita pela altura em telas baixas:
`min(100vw − 16px, 540px, 100dvh − 260px)`. A célula mede `(tabuleiro − 18 px) ÷ 9`.

| Largura | Célula | Número (Números maiores) | Anotação (Números maiores) | Tecla |
|---|---|---|---|---|
| 360 px | 36 px | 21,7 (25,3) | 10,1 (11,6) | 35 × 58 |
| 390 px | 40 px | 23,7 (27,7) | 11,1 (12,7) | 38 × 58 |
| 430 px | 44 px | 26,4 (30,8) | 12,3 (14,1) | 42 × 58 |
| tablet / PC | 58 px | 34,8 (40,6) | 16,2 (18,6) | 56 × 64 |

- **Uma família só no jogo** (Atkinson Next nos números e na interface): mais coerente e uma
  fonte a menos. A Nunito fica de reserva, se a Atkinson decepcionar no aparelho. Pacote
  `@fontsource-variable/atkinson-hyperlegible-next` (OFL-1.1), só o subset latin.
- **"Números maiores"** só troca dois fatores: número de 0,6 para 0,7 da célula, anotação de
  0,28 para 0,32.
- **Descartado:** números do jogador em letra de mão. Seria charmoso, mas 1/7 e 4/9 escritos à
  mão confundem. A letra de mão aparece só no "Resolvido!".

### 2.8 Ícones e ferramentas

Ícones originais: SVG 24×24, traço de 2 px, pontas arredondadas, `currentColor`, estilo "traço
de caneta". **O rótulo de texto fica sempre visível** embaixo (o público inclui quem nunca
jogou).

| Ferramenta | Desenho | Estado especial |
|---|---|---|
| Desfazer | seta curva para a esquerda | apagada quando não há o que desfazer |
| Apagar | **borracha** inclinada (é um caderno, não ⌫) | desativada numa pista e numa casa vazia sem anotações |
| Lápis | lápis inclinado | **ligado:** botão preenchido em `--tinta`, ícone em papel, rótulo "Lápis ligado" e as teclas mudam de forma |
| Dica | lâmpada | durante uma dica, um selo pequeno "1/3", "2/3", "3/3" |
| Pausa (topo) | ‖ | — |
| Refazer (aparece só depois de desfazer) | seta espelhada | — |

A fileira tem 4 colunas iguais (Desfazer, Apagar, Lápis, Dica), 52 px de altura, vão de 8 px,
sem fundo. Só o lápis ligado ganha preenchimento.

**Símbolos desenhados, nunca caracteres.** A Atkinson Hyperlegible Next não tem ●, ○, ✓, ✕,
‖, ★ nem ✎ (conferido no arquivo da fonte). Escritos como texto, eles cairiam na fonte do
sistema e mudariam de cara entre celulares (alguns viram emoji). Por isso os pontos do nível,
o ✓ do calendário e do "Feito", o ✕ das faixas e os ícones são SVG ou CSS. Nos desenhos deste
documento eles aparecem como caracteres só para ilustrar. A exceção é o `resumo` do card do
catálogo, que é texto puro e usa a fonte do shell.

### 2.9 O teclado

- **9 teclas numa fileira**, 58 px de altura (64 no tablet), vão de 4 px.
- **A tecla parece um bloquinho de papel:** fundo de papel, borda, raio de 10 px e uma
  "espessura" de 2 px embaixo. Ao apertar, afunda 1 px e a espessura some (só `transform`).
- **Esgotada** (os 9 no tabuleiro): **35% de opacidade e bloqueada.** Nunca some e não mostra
  contador (decisão do dono). **Sem ✓**: um ✓ pode ser lido como "esses 9 estão certos", e com
  "Só conflitos" eles podem estar sem conflito e mesmo assim errados (decisão 12.6).
- **Lápis ligado:** cada tecla mostra o seu número pequeno (14 px), **na posição exata que ele
  ocupa na anotação** (1 em cima à esquerda, 9 embaixo à direita), em `--lapis`. É impossível
  esquecer que o lápis está ligado.
- **Travada (segurar = pincel + foco do número):** preenchida em `--caneta`, número em papel,
  "afundada" enquanto o pincel estiver ativo.
- **Foco do teclado físico:** anel de 2 px em `--caneta`, afastado 2 px.

### 2.10 Abrir o caderno: a relação com o shell

- **O jogo toma a tela inteira**, como o `.pp` do Papelito: um contêiner `.sd` com
  `color-scheme` próprio. O LaGames continua sem conhecer o tema do jogo.
- **No tema claro, entrar troca o fundo escuro do shell pelo papel creme.** Para não piscar
  (16:1 entre os dois), a troca é um esmaecimento de 200 ms, a "página abrindo". No escuro a
  troca é quase invisível.
- **Barra de status do celular:** o `<meta name="theme-color">` do app é `#14121F`. Com o papel
  claro, a barra ficaria escura sobre a página creme. O jogo precisa trocar a cor enquanto
  está aberto e devolvê-la ao sair (decisão 12.18).

### 2.11 Tokens

Prontos em [caderno-tokens.css](../../prototipos/sudoku/caderno-tokens.css), que vira o começo
de `src/games/sudoku/sudoku.css`.

- **Cada cor escrita uma vez** com `light-dark()`; o tema vem de `color-scheme`
  (`data-tema="claro"`, `"escuro"`, ou ausente para seguir o celular). Exige iOS 17.5+ e Chrome
  123+ (decisão 12.19).
- **Nível:** uma classe `.sd-nivel-*` troca `--capa` e `--nivel`.
- **Números maiores:** a classe `.sd-numeros-maiores` troca os dois fatores.
- **Receitas que já funcionaram na amostra:** véu com `repeating-linear-gradient`; triângulo
  com `clip-path`; risco com `linear-gradient(to top right, …)`; seleção com
  `box-shadow: inset 0 0 0 3px`; grades internas sempre com `repeat(n, minmax(0, 1fr))` (com
  `1fr` puro as anotações estouravam a célula).
- **Movimento:** os tempos da seção 5 substituem os do arquivo de tokens (que tinha valores
  provisórios; ver seção 11).

---

## 3. Mapa das telas

```
Catálogo LaGames ──(card "Continuar partida", tela 18)──┐
   └─ Sudoku ──→ [1] Abertura ◀─────────────────────────┘
                   │
                   ├─ Continuar ───────────────────────────────────────┐
                   ├─ Novo jogo ─→ [3] Nível ─→ [4] Preparando ────────┤
                   │                  └─(1ª partida)─→ [2] Como jogar ─┤
                   ├─ Puzzle do dia [17] ─→ [4] ───────────────────────┤
                   ├─ Estatísticas [16]                                │
                   ├─ Config [13]                                      │
                   └─ Como jogar [2]                                   ▼
                                                               [5] PARTIDA
                                    ┌──────────────────────────────┤
                                    │  [6] Lápis (anotações)        │
                                    │  [7] Foco do número / pincel  │
                                    │  [8] Ajuda: dica em 3 degraus,│
                                    │      verificar, preencher     │
                                    │  [9] Conflitos e erros        │
                                    │  [10] Grade cheia com erro    │
                                    └──────────────────────────────┤
                                                                   │
            ‖ ou "voltar" ───→ [11] Pausa ──→ [13] Config · [2] Como jogar
                                    └──→ [12] Confirmações (Recomeçar / Desistir)
                                                                   ▼
                            [14] Vitória ──(Próximo)──→ [4]    [15] Desistência / solução
                                    └──────────── Início ──→ [1] ◀────┘

   Depois da v1: [19] Celular deitado e tablet (mesmas telas, outro arranjo)
```

---

## 4. Passo a passo, tela por tela

**Regras que valem para todas as telas:**

1. **O tabuleiro é sagrado.** Durante a partida nada passa por cima dele: folhas, avisos e
   diálogos usam a área das ferramentas e do teclado. Duas exceções, de propósito: a **pausa**,
   que cobre o tabuleiro, e a **folha concluída**, que se pula com um toque.
2. **Nada trava o toque.** A única animação que segura a tela é a do fim, e um toque a pula.
3. **As teclas 1 a 9 nunca mudam de lugar.**
4. **Tudo salva sozinho** a cada jogada, ao pausar e quando o app sai da tela. Não existe botão
   "Salvar".
5. **Celebração nunca revela o que o modo de erros esconde** (seção 5.2).
6. **"Voltar" em camadas:** fecha primeiro o que está por cima (diálogo, folha de ajuda,
   pincel); só depois abre a pausa. A tabela completa está na seção 10.

Para cada tela: **objetivo**, **layout**, **interação**, **efeitos** e o "voltar" do celular.

### [1] Abertura
- **Objetivo:** com um toque, voltar ao que o jogador estava fazendo.

```
┌─────────────────────────────────────┐
│ ←                                   │  sai para o catálogo
│        ┌──┬──┬──┐                   │
│        │ 5│  │ 1│    Sudoku         │  logo (proposta escolhida)
│        ├──┼──┼──┤                   │
│        └──┴──┴──┘                   │
│ ┌─────────────────────────────────┐ │
│ │ Continuar                       │ │  PRINCIPAL (só com partida salva)
│ │ ●● Médio · 07:42 · 41 de 81     │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ Novo jogo                       │ │  vira o principal quando não há save
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ Puzzle do dia · qui, 17 dez     │ │  cartão do dia (estados em [17])
│ │ ●●● Difícil · ainda não feito   │ │
│ └─────────────────────────────────┘ │
│   Estatísticas · Config · Como jogar│  links no rodapé
└─────────────────────────────────────┘
```

- **Continuar** só aparece com partida salva. A linha mostra nível, tempo e casas preenchidas
  ("41 de 81": o andamento do tabuleiro, não a contagem de quantos faltam de cada número). Leva
  direto a [5] e o tempo volta a correr. Com uma partida normal e uma do dia ao mesmo tempo
  ([18]), leva à **mais recente**; a do dia também continua pelo cartão do dia.
- **Novo jogo** → [3]. **Puzzle do dia** → [17]. Rodapé: Estatísticas [16], Config [13], Como
  jogar [2]. **←** chama `kit.sair()` (a partida, se houver, já está salva).
- **Primeira vez:** sem Continuar; Novo jogo é o principal e, em [3], o Fácil traz "Comece por
  aqui".
- **Por baixo:** ao abrir, o Web Worker começa a preparar **um puzzle de reserva por nível**,
  para que [4] quase nunca apareça.
- **Save inválido:** descartado, com a linha "Não deu para continuar a partida anterior.", que
  some no primeiro toque (mesmo texto do Papelito).
- **Efeitos:** a grade do logo se desenha a lápis (~300 ms) e o número é "escrito"; o som
  `folhaNova` só se o áudio já estiver destravado (como no Papelito). Com movimento reduzido, só
  esmaece.
- **Voltar do celular:** sai para o catálogo (padrão do LaGames, sem captura).

### [2] Como jogar (3 cartões)
- **Quando aparece:** sozinho, **uma vez**, na primeira partida, depois de escolher o nível (os
  cartões cobrem o tempo de preparo); e quando o jogador pede, na abertura e na pausa. Vale
  também se a primeira partida for o **puzzle do dia** (o jogador novo pode tocar no cartão do
  dia antes de "Novo jogo"): os cartões aparecem antes do tabuleiro do dia.
- **Layout:** um cartão por vez, como uma folha de caderno, com um mini-tabuleiro em cima e 2
  linhas de texto. Três pontinhos mostram a página. **Próximo** (principal) e **Pular**.
- **Os cartões** (o mini-tabuleiro anima o gesto):
  1. **A regra é uma só.** Acende uma linha, uma coluna e uma caixa. "Cada linha, coluna e
     caixa tem os números de 1 a 9, sem repetir. Alguns já vêm escritos."
  2. **Dois jeitos de jogar.** O dedo toca uma casa e depois um número; depois segura um número
     e as casas possíveis ficam limpas. "Toque numa casa e depois no número. Ou segure um
     número para ver onde ele pode ir e pintar várias casas."
  3. **Anote e peça ajuda.** "O lápis escreve possibilidades pequenininhas. Travou? A dica
     mostra onde olhar e explica o porquê. Não existe limite de erros."
- No último cartão o botão vira **Jogar**; se o puzzle ainda não chegou, mostra "Preparando…"
  e vira Jogar quando chegar.
- **Dicas na hora certa** (cada uma **uma vez na vida** do aparelho, na linha de recado de [5],
  nunca sobre o tabuleiro; some no próximo toque):
  - depois da 5ª jogada, se o jogador nunca segurou uma tecla: "Segure um número para ver onde
    ele pode ir.";
  - na primeira anotação: "As anotações somem sozinhas quando você coloca o número.";
  - quando um número se esgota pela primeira vez: "Os 9 já estão no tabuleiro: a tecla
    descansa. Para mudar um de lugar, apague um deles."
- **Voltar do celular:** o mesmo que Pular.

### [3] Escolha do nível
- **Objetivo:** escolher com um toque, sabendo o que cada nível pede.
- **Layout:** 5 cartões empilhados. Cada um tem uma tira na cor da capa, **pontos de 1 a 5**, o
  nome, "o que pede" (até 2 linhas) e o tempo.

```
┌─────────────────────────────────────┐
│ ←  Novo jogo                        │
│ ┌─────────────────────────────────┐ │
│ │▌● Fácil          costuma 5–10 min │
│ │▌Achar o único lugar de cada      │ │
│ │▌número. Bom para aquecer.        │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │▌●● Médio         seu tempo: 11 min│
│ │▌Às vezes um número fica preso    │ │
│ │▌numa linha da caixa e sai do resto│
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │▌●●● Difícil     costuma 15–30 min │
│ │▌Pares e trios: duas casas que só │ │
│ │▌aceitam os mesmos dois números.  │ │
│ └─────────────────────────────────┘ │
│   ●●●● Especialista …               │
│   ●●●●● Mestre …                    │
└─────────────────────────────────────┘
```

- **"O que pede"** (texto nosso, para leigo):
  - **Fácil:** "Achar o único lugar de cada número. Bom para aquecer."
  - **Médio:** "Às vezes um número fica preso numa linha dentro da caixa, e isso tira ele do
    resto da linha."
  - **Difícil:** "Pares e trios: duas casas que só aceitam os mesmos dois números. Anotar ajuda
    muito."
  - **Especialista:** "Padrões que cruzam a grade, como o X-Wing. Anotar passa a ser quase
    obrigatório."
  - **Mestre:** "Cadeias de possibilidades e colorir candidatos. Para quem gosta de pensar
    fundo."
- **Tempo:** depois do primeiro resolvido no nível, **"seu tempo: 11 min"** (a média do
  jogador); antes, "costuma levar X–Y min". Esses números são **chute a calibrar jogando**:
  Fácil 5–10, Médio 10–20, Difícil 15–30, Especialista 25–45, Mestre 30–60.
- **Selos:** "último" no último nível jogado; "Comece por aqui" no Fácil na primeira vez.
  **Todos os níveis sempre abertos**, sem desbloqueio.
- **Toque num cartão = começar** (não há botão "Começar" separado). Com uma **partida normal
  salva**, pede confirmação [12]. A partida do dia nunca é descartada por aqui ([18]).
- **Voltar do celular:** volta para [1].

### [4] Preparando (gerando o puzzle)
- **Caso normal:** a reserva está pronta e **esta tela não aparece**. O tabuleiro se desenha
  (~250 ms, com o som `folhaNova`) e a partida começa. Logo depois o Worker repõe a reserva.
- **Reserva vazia:**
  - nos primeiros **300 ms** nada muda na tela (evita um piscar);
  - depois, uma grade vazia se desenha a lápis, devagar e em loop calmo, no lugar do
    tabuleiro: "Preparando um puzzle **Difícil**…", com **Cancelar** (volta a [3]);
  - **depois de ~6 s:** "Está demorando mais que o normal neste celular." e o botão **Escolher
    outro nível**. A geração continua por baixo.
- **Puzzle do dia:** "Preparando o puzzle do dia…". **Sem limite de tempo** (um limite mudaria o
  resultado entre celulares): a linha de demora aparece igual, mas a geração nunca é cortada e
  **não há "Escolher outro nível"** (o nível do dia é o sorteado para a data, igual em todos os
  celulares). O botão é **Voltar**: a geração
  continua por baixo e, quando termina, o cartão do dia em [1] fica pronto para tocar.
- **Erro** (Worker falhou e o plano B também): "Não deu para criar o puzzle." com **Tentar de
  novo** e **Voltar**. Nunca uma rodinha girando para sempre.
- **Voltar do celular:** cancela e volta para [3] (no puzzle do dia, volta para [1]).

### [5] A partida
- **Objetivo:** jogar sem pensar na interface.
- **Layout em pé** (o tabuleiro tem a largura total; o desenho está comprimido):

```
┌─────────────────────────────────────┐
│  ●● Médio          07:42         ‖  │  faixa do topo (48 px)
│ ┏━━━━━━━━━┳━━━━━━━━━┳━━━━━━━━━┓      │
│ ┃ ·  ·  9 ┃ ·  ·  8 ┃ ·  ·  3 ┃      │
│ ┃ ·  4  · ┃ 2  ·  · ┃ ·  ·  · ┃      │
│ ┃ 5  ·  3 ┃ ·  9  1 ┃ 6  4  · ┃      │  TABULEIRO 9×9
│ ┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫      │  (células de 36–44 px)
│ ┃ ·  ·  6 ┃ ·  ·  9 ┃ ·  ·  · ┃      │
│ ┃ ·  3  4 ┃ ·  ·  · ┃ 1  5  · ┃      │
│ ┃ ·  ·  · ┃ 1  ·  · ┃ 9  ·  · ┃      │
│ ┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫      │
│ ┃ ·  6  8 ┃ 4  2  · ┃ 3  ·  9 ┃      │
│ ┃ ·  ·  · ┃ ·  ·  6 ┃ ·  2  · ┃      │
│ ┃ 4  ·  · ┃ 9  ·  · ┃ 8  ·  · ┃      │
│ ┗━━━━━━━━━┻━━━━━━━━━┻━━━━━━━━━┛      │
│                                     │  respiro (some primeiro em tela baixa)
│                                     │  linha de recado, 40 px (nunca some)
│  ⟲ Desfazer  Apagar  ✎ Lápis  Dica  │  ferramentas, 52 px, rótulos visíveis
│ ┌───┬───┬───┬───┬───┬───┬───┬───┬───┐│
│ │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │ 9 ││  teclas de 58 px de altura
│ └───┴───┴───┴───┴───┴───┴───┴───┴───┘│
└─────────────────────────────────────┘
```

*(O puzzle do desenho é um Médio real, gerado pelo protótipo com a semente 2026.)*

- **Faixa do topo:**
  - **Nível:** pontos + nome, na cor do nível (o único lugar da cor durante a partida). No
    puzzle do dia: "Do dia · ●●● Difícil".
  - **Tempo:** `tabular-nums`. Com "Mostrar o cronômetro" desligado, some daqui, mas continua
    contando por baixo para as estatísticas.
  - **‖:** abre a pausa [11]. É um botão só, que faz o papel de menu e de pausa (o "≡" do
    layout do estudo foi fundido nele).
- **Linha de recado** (40 px, entre o tabuleiro e as ferramentas): **um lugar só** para tudo o
  que é curto e passageiro: a faixa do pincel ([7]), "Apague o número para anotar.", "Esse
  número veio impresso", os balões de primeira vez de [2] e o botão **Refazer** (à esquerda, em
  cima do Desfazer). Um recado por vez (pincel > aviso > balão; o Refazer convive com eles).
  O espaço é **reservado sempre**, mesmo vazio, para que ferramentas e teclado nunca pulem quando
  um recado aparece; em tela baixa é o respiro que some, não ela (os 260 px da fórmula de 2.7
  já a incluem). Nada disso cobre o tabuleiro, as ferramentas ou o teclado.
- **Começo:** nenhuma casa selecionada; o cronômetro começa em 00:00 quando o tabuleiro aparece.

**Selecionar e destacar** (exemplo: o jogador tocou o 9 da linha 1, coluna 3):

```
┏━━━━━━━━━┳━━━━━━━━━┳━━━━━━━━━┓
┃ ░  ░ [9]┃ ░  ░  8 ┃ ░  ░  3 ┃   [9]  selecionada: azul claro + borda de 3 px
┃ ▒  4  ░ ┃ 2  ·  · ┃ ·  ·  · ┃   (9)  mesmo número: peso 800 + anel fino
┃ 5  ▒  3 ┃ · (9) 1 ┃ 6  4  · ┃    ░   linha e coluna: tom leve
┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫    ▒   caixa: tom mais leve
┃ ·  ·  6 ┃ ·  · (9)┃ ·  ·  · ┃   (as casas com número também ganham o tom;
┃ ·  3  4 ┃ ·  ·  · ┃ 1  5  · ┃    o desenho marca só as vazias)
┃ ·  ·  ░ ┃ 1  ·  · ┃(9) ·  · ┃
┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫
┃ ·  6  8 ┃ 4  2  · ┃ 3  · (9)┃
┃ ·  ·  ░ ┃ ·  ·  6 ┃ ·  2  · ┃
┃ 4  ·  ░ ┃(9) ·  · ┃ 8  ·  · ┃
┗━━━━━━━━━┻━━━━━━━━━┻━━━━━━━━━┛
```

**O que cada toque faz:**

| Toque | Faz |
|---|---|
| **Casa** | Seleciona (no `pointerdown`). Borda na hora; fundos em 80 ms; sem som. Casa vazia: só cruz e caixa. Casa com número: também os iguais e as anotações iguais |
| **Tecla**, com casa vazia ou com número do jogador selecionada | Coloca o número: som `lapis`, leve escala (120 ms), 8 ms de vibração no Android. **Limpeza automática:** as anotações da casa somem e aquele número sai das anotações das 20 vizinhas. Tudo conta como **uma** jogada |
| **Tecla igual** ao número da casa | Apaga o número. **Proteção contra toque repetido:** a mesma tecla na mesma casa em menos de 250 ms é ignorada (um dedo que "quica" não apaga o número que acabou de pôr) |
| **Outra tecla**, numa casa com número do jogador | Troca o número |
| **Tecla**, com uma **pista** selecionada | Nada (som `bloqueado`). Na primeira vez: "Esse número veio impresso" |
| **Tecla**, **sem casa selecionada** | Liga o pincel daquele número, como segurar ([7]) (decisão 12.9) |
| **Tecla esgotada** | Nada (som `bloqueado`; na primeira vez, a dica de [2]). **Uma tecla apagada nunca muda o tabuleiro**, nem para tirar o próprio número de uma casa (para isso existe o Apagar): assim "apagada" quer dizer sempre "não faz nada". Segurar liga o foco só para olhar |
| **Apagar** | Tira o número; se não há número, tira as anotações; com o lápis ligado, só as anotações. Desativado em pista e em casa vazia sem anotações |
| **⟲ Desfazer** | Ilimitado. Desfaz uma jogada inteira (um número com as anotações que ele limpou, um "preencher anotações", um "aplicar dica"). A seleção pula para a casa que mudou, que ganha um clarão de caneta |
| **Refazer** | Um botão que aparece **na linha de recado, em cima do Desfazer, só logo depois de desfazer** e some na próxima jogada, como o "Voltar" do Papelito depois de um Pular (decisão 12.10). Não divide nem encolhe a coluna do Desfazer: quem toca Desfazer várias vezes seguidas continua acertando o mesmo lugar |
| **✎ Lápis** | Liga ou desliga o modo anotação ([6]) |
| **Dica** | Abre a folha de ajuda ([8]) |

- **Teclado físico:** setas movem; 1–9 coloca; Espaço alterna o lápis; Shift segurado anota;
  Backspace apaga; Ctrl+Z desfaz; Ctrl+Y refaz; Esc abre a pausa.
- **Recompensas durante o jogo** (S2, sem travar nada; regras na seção 5.2):
  - **Linha, coluna ou caixa completa:** onda de marca-texto saindo da casa jogada e uma nota
    de sino que sobe um degrau conforme a folha avança.
  - **Número completo:** os 9 iguais pulsam uma vez, cada número com a sua nota; a tecla apaga.
- **Tabuleiro cheio e sem conflito:** é sempre a solução (solução única). Vai direto a [14].
- **App sai da tela** (ligação, bolso): pausa sozinho, com o tabuleiro coberto **na hora**
  (é uma tentativa de o seletor de apps não mostrar o tabuleiro: a foto do seletor pode ser
  tirada antes de a tela redesenhar, então não é garantido). Ao voltar, o jogador encontra [11].
- **Tela acesa:** durante a partida o app pede para a tela não apagar (Screen Wake Lock, como
  no Papelito), porque se pensa muito tempo sem tocar. Na pausa, pode apagar (decisão 12.12).
- **Leitor de tela:** grade ARIA; a célula é anunciada como "Linha 3, coluna 5, caixa 2: 9,
  dado"; uma região `aria-live` anuncia "Linha 4 completa", "Todos os 7 colocados", "Sudoku
  resolvido em 7 minutos e 42 segundos".
- **Voltar do celular:** fecha a camada de cima (diálogo → folha de ajuda → faixa de [10] →
  pincel). Sem nada aberto, abre a pausa [11].

### [6] Modo lápis (anotações)
- **Liga e desliga** pelo ✎ ou pelo Espaço. O estado fica entre casas e sobrevive à pausa e ao
  save.
- **Inconfundível:** o botão fica preenchido ("Lápis ligado") e **as teclas mudam de cara**:

```
Lápis desligado:
┌───┬───┬───┬───┬───┬───┬───┬───┬───┐
│ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │ 9 │
└───┴───┴───┴───┴───┴───┴───┴───┴───┘
Lápis ligado (cada tecla mostra onde a anotação vai ficar na casa):
┌───┬───┬───┬───┬───┬───┬───┬───┬───┐
│1  │ 2 │  3│   │   │   │   │   │   │
│   │   │   │4  │ 5 │  6│   │   │   │
│   │   │   │   │   │   │7  │ 8 │  9│
└───┴───┴───┴───┴───┴───┴───┴───┴───┘
```

- **Tecla, numa casa vazia:** liga ou desliga aquela anotação (som `nota`, sem vibração).
- **Tecla, numa casa com número:** nada; aparece a linha "Apague o número para anotar."
- **Anotação livre:** pode anotar qualquer número, mesmo um que "não cabe". **Anotações nunca
  são julgadas:** não ficam vermelhas e não contam como conflito.
- **Tecla esgotada:** também bloqueada para anotar (a anotação de um número que já tem os 9 não
  serve para nada).
- **Na casa:** grade 3×3 de posição fixa (1–3 em cima, 4–6 no meio, 7–9 embaixo). Com uma casa
  selecionada, as anotações iguais ao número dela acendem (peso 800 + bolinha).
- **Apagar com o lápis ligado:** tira só as anotações.
- **Voltar do celular:** não desliga o lápis (é um modo, não uma camada).

### [7] Foco do número e pincel
- **Liga** segurando uma tecla por **~400 ms** (a tecla começa a encher de baixo aos 150 ms,
  para toques rápidos não piscarem, e completa aos 400 ms, com o som `pincel` e 12 ms de
  vibração), ou tocando uma tecla sem casa selecionada.
- **O que aparece** (foco no 9, no mesmo puzzle):

```
┏━━━━━━━━━┳━━━━━━━━━┳━━━━━━━━━┓
┃ ▓  ▓ (9)┃ ▓  ▓  8 ┃ ▓  ▓  3 ┃   (9) os iguais: peso 800 + anel
┃ ▓  4  ▓ ┃ 2  ▓  ▓ ┃ ▓  ·  ▓ ┃    ▓  véu: aqui o 9 não pode ir
┃ 5  ▓  3 ┃ ▓ (9) 1 ┃ 6  4  ▓ ┃    ·  limpa: o 9 ainda pode ir aqui
┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫
┃ ▓  ▓  6 ┃ ▓  ▓ (9)┃ ▓  ▓  ▓ ┃   Na caixa de cima à direita e na do meio
┃ ·  3  4 ┃ ▓  ▓  ▓ ┃ 1  5  ▓ ┃   à esquerda sobrou UM lugar. O foco faz a
┃ ▓  ▓  ▓ ┃ 1  ▓  ▓ ┃(9) ▓  ▓ ┃   varredura que os olhos fariam, sem dar
┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫   a resposta.
┃ ▓  6  8 ┃ 4  2  ▓ ┃ 3  ▓ (9)┃
┃ ·  ·  ▓ ┃ ▓  ▓  6 ┃ ▓  2  ▓ ┃
┃ 4  ▓  ▓ ┃(9) ▓  ▓ ┃ 8  ▓  ▓ ┃
┗━━━━━━━━━┻━━━━━━━━━┻━━━━━━━━━┛
```

- **O véu segue só a regra:** cobre as casas ocupadas e as que já veem um 9 na linha, na coluna
  ou na caixa. **Nunca olha a solução.**
- As anotações de 9 nas casas limpas acendem. A tecla fica travada (preenchida em caneta).
  Na linha de recado, uma faixa: "**Pincel: 9** · toque nas casas  ✕". As ferramentas
  continuam à vista e funcionando (o Lápis troca entre pintar números e pintar anotações sem
  sair do pincel). A cruz e a caixa da seleção ficam desligadas enquanto o pincel durar.
- **E a casa que estava selecionada?** Segurar a tecla **não** põe o número nela: segurar é só
  para ligar o pincel. Durante o pincel a seleção não aparece; ao desligar, ela fica na última
  casa pintada (ou volta à que estava, se nenhuma foi pintada).

| Toque, com o pincel ligado | Faz |
|---|---|
| Casa vazia (limpa ou com véu) | Coloca o 9, ou a anotação de 9 com o lápis ligado. Com véu, pode pôr mesmo assim; o conflito aparece conforme o modo de erros |
| Casa com 9 do jogador | Apaga |
| Casa com outro número do jogador | Troca para 9 |
| Pista | Nada |
| Outra tecla (toque curto) | Troca o pincel para aquele número |
| A mesma tecla, ou o ✕ da faixa | Desliga o pincel |

- **O número esgota durante o pincel:** os 9 pulsam (se a regra de 5.2 deixar) e a faixa diz
  "Os 9 estão no tabuleiro". O pincel **continua ligado** só para olhar; ele não desliga
  sozinho (os jogadores reclamam quando o modo muda sem pedirem; estudo, seção 5). Com o número
  esgotado, **tocar nas casas não faz nada** (som `bloqueado`), nem apagar um 9: a mesma regra
  da tecla apagada em [5].
- **Desliga sozinho** ao abrir a pausa ou a folha de ajuda.
- **Voltar do celular:** desliga o pincel.

### [8] Ajuda: dica em 3 degraus, "Verificar agora" e "Preencher anotações"
- **Abre** pela Dica. Uma **folha** sobe no lugar das ferramentas e do teclado. **O tabuleiro
  fica inteiro à vista.**
- **Antes da primeira ajuda da partida, a folha abre "fechada":** nada é marcado no tabuleiro e
  ela mostra só três botões grandes e separados (≥ 48 px, nunca dois links na mesma linha):
  **Mostrar uma dica**, **Verificar agora** e **Preencher anotações**, com uma linha discreta
  "Usar uma ajuda tira esta partida do melhor tempo." Motivo: o botão Dica fica colado no Lápis
  e logo acima do teclado; sem esse passo, um toque sem querer gastaria o recorde de uma partida
  inteira. **Fechar sem escolher não conta nada.** Depois que a partida já tem alguma ajuda (ou
  se ela já veio "com ajudas"), a Dica abre direto no degrau 1, como no desenho abaixo, e a
  linha de aviso some.

```
│ ┗━━━━━━━━━┻━━━━━━━━━┻━━━━━━━━━┛      │
│ ┌─────────────────────────────────┐ │
│ │ Dica · 1 de 3                 ✕ │ │
│ │                                 │ │
│ │ Olhe a caixa marcada.           │ │  o tabuleiro ganha um contorno
│ │                                 │ │  tracejado na caixa
│ │        [ Mais uma pista ]       │ │
│ │ ─────────────────────────────── │ │
│ │ [Verificar agora]   [Preencher anot.]│ │  dois botões, com vão entre eles
│ └─────────────────────────────────┘ │
```

**Os 3 degraus** (exemplo: o 9 na caixa de cima à direita):

1. **Onde olhar.** Contorno **tracejado** (desenhado a lápis em 300 ms, depois parado) na
   unidade onde há um próximo passo. "Olhe a caixa marcada." Botão **Mais uma pista**.
2. **Qual raciocínio**, em português: "Nesta caixa, o 9 só cabe em um lugar." Embaixo, menor,
   o nome da técnica: "Único escondido". Botão **Mostrar**.
3. **Mostrar.** A casa-alvo ganha o marca-texto (★). As casas que "bloqueiam" ganham contorno
   pontilhado (‹9›), com traços finos atravessando a caixa; as outras casas da caixa levam um x.

```
┏━━━━━━━━━┳━━━━━━━━━┳━━━━━━━━━┓
┃ ·  · ‹9›┃ ·  ·  8 ┃ x  x  3 ┃   "O 9 da linha 1, o da linha 3 e os das
┃ ·  4  · ┃ 2  ·  · ┃ x  ★  x ┃    colunas 7 e 9 tiram o 9 das outras
┃ 5  ·  3 ┃ · ‹9› 1 ┃ 6  4  x ┃    casas da caixa. Sobra esta."
┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫
┃ ·  ·  6 ┃ ·  ·  9 ┃ ·  ·  · ┃       [ Aplicar ]     Fechar
┃ ·  3  4 ┃ ·  ·  · ┃ 1  5  · ┃
┃ ·  ·  · ┃ 1  ·  · ┃‹9› ·  · ┃
┣━━━━━━━━━╋━━━━━━━━━╋━━━━━━━━━┫
┃ ·  6  8 ┃ 4  2  · ┃ 3  · ‹9›┃
┃ ...                          ┃
```

- **Aplicar** coloca o número: uma jogada, que pode ser desfeita. **Fechar** deixa o jogador
  colocar sozinho.

**Regras da dica:**
- **Ao fechar** (✕, Fechar, voltar do celular ou tocar no tabuleiro), o destaque daquele degrau
  **fica no tabuleiro** até a próxima jogada. Tocar no tabuleiro fecha a folha e já seleciona a
  casa tocada.
- **Reabrir sem jogada nova** volta ao mesmo degrau; não recomeça nem conta outra dica.
- **A dica sempre termina numa casa a preencher.** Do Médio para cima, muitas técnicas só
  eliminam candidatos, e quem não anota não sabe o que fazer com "o 4 sai daqui". O degrau 2
  explica a eliminação ("Nesta caixa, o 4 está preso na linha 5. Então o 4 sai do resto da
  linha 5."); o degrau 3 mostra a eliminação e a consequência ("Por isso, nesta outra caixa, o 4
  só cabe aqui."). **Aplicar** coloca o número e, se o jogador tiver anotações, também risca as
  que a técnica eliminou.
- **Número errado escondido vem antes de tudo** (o avaliador conhece a solução):
  1. "Tem um número errado no tabuleiro." (sem dizer onde)
  2. "Está nesta caixa." (contorno tracejado)
  3. O número ganha o risco de erro. Botões **Apagar ele** e **Voltar até antes dele**, que
     volta ao último momento em que **todos** os números do jogador batiam com a solução (no
     mínimo, até antes da jogada que colocou este) e avisa o tamanho ("desfaz 6 jogadas"). É o
     "voltar ao último ponto resolvível" do estudo. Fica registrado como **uma jogada nova**:
     um Desfazer devolve tudo de uma vez (7.4).
- **Anotação que esconde o número certo:** se o jogador tirou das anotações o número que vai
  na casa da dica, a dica avisa primeiro: "Sua anotação nesta casa não tem o 4, mas ele ainda
  pode ir aqui." Botão **Corrigir anotação** (decisão 12.14).
- **Conta como ajuda** a partir do degrau 1 (abrir a folha "fechada" não conta). O resultado
  mostra "N dicas", contando os **passos** que tiveram dica, não os degraus.
- **Rede de segurança:** se as técnicas não acharem passo num tabuleiro parcial (pode acontecer;
  ver seção 7.12), a dica revela uma casa com texto honesto: "Aqui vai o 7: esta parte pede uma
  técnica que ainda não sei explicar." (decisão 12.14).

**"Verificar agora"** (no pé da folha, como botão de ≥ 48 px, separado do "Preencher
anotações" por um vão: os dois contam como ajuda e não podem ser tocados um pelo outro):
- Marca com o **risco diagonal** todos os números do jogador que não batem com a solução. As
  marcas ficam até cada número ser trocado ou apagado.
- Resposta: "**2 números errados, marcados.**" (som `aviso`) ou "**Tudo certo até aqui.**"
  (som `tudoCerto`). Não olha anotações.
- **Conta como ajuda** (decisão 12.8: até o "tudo certo" dá informação).

**"Preencher anotações"** (o outro botão):
- Escreve em cada casa vazia todos os números que **a regra** ainda permite ali.
- **Onde o jogador já anotou, fica só o que estava nas duas listas:** nunca volta um número que
  ele tirou de propósito.
- Uma jogada só, que pode ser desfeita. **Conta como ajuda.**
- **Voltar do celular:** fecha a folha.

### [9] Conflitos e "Mostrar erros" nos 3 modos
- **Conflito:** o mesmo número duas vezes numa unidade. Números em vermelho, **triângulo no
  canto** e fundo rosado; som `conflito` ("tum" grave), vibração em toque duplo `[12, 50, 12]`.
- **Erro:** um número diferente do da solução. **Risco diagonal fino** na casa.

| Situação | **Nunca** | **Só conflitos** (padrão) | **Na hora** |
|---|---|---|---|
| Colocou um número repetido na unidade | Nada: nem marca, nem som (entra com o `lapis` normal) | Os dois marcados + `conflito` | Conflito + risco no(s) errado(s) + `conflito` |
| Colocou um número errado sem repetição | Nada | Nada | Risco + `conflito` |
| Linha, coluna ou caixa encheu | **Sem celebração** (5.2) | Onda + sino só se a unidade não tiver repetição | Onda + sino só se os 9 estiverem certos |
| Os 9 de um número foram colocados | **Sem pulso**; a tecla apaga | Pulso se nenhum dos 9 estiver em conflito | Pulso se os 9 estiverem certos |
| Tecla esgota (bloqueio) | Sempre: o bloqueio olha só o tabuleiro | Idem | Idem |
| Grade cheia com erro | [10] (aí os conflitos aparecem) | [10] | [10] |
| Melhor tempo | Vale | Vale | **Não vale** ("com ajudas") |

- **As marcas de conflito somem** assim que um dos números do par muda ou é apagado.
- **Trocar de modo no meio da partida** (Config, pela pausa) vale ao voltar para o tabuleiro:
  indo para **Só conflitos**, os conflitos que já existem aparecem; indo para **Na hora**, os
  números errados ganham o risco e **a partida passa a ser "com ajudas"** daí em diante, mesmo
  que o jogador volte atrás depois. **A marca só entra se "Na hora" ainda estiver escolhido ao
  sair da Config:** quem toca em "Na hora" só para ler a frase e volta para "Só conflitos" não
  perde o recorde.
- **Leitor de tela:** "Conflito: dois 7 na linha 4."

### [10] Grade cheia com erro
- **Quando:** as 81 casas cheias sem ser a solução. Como a solução é única, uma grade cheia e
  errada **sempre** tem pelo menos uma repetição.
- **Layout:** uma faixa no lugar do teclado; o tabuleiro continua livre. Som `aviso` (um
  "hum-hum" pensativo, nunca buzina) e vibração `[12, 50, 12]`.

| Modo | Texto da faixa | O que acontece |
|---|---|---|
| Nunca | "**Tem algo errado.** Marquei as repetições." | Os conflitos aparecem agora (150 ms) |
| Só conflitos | "**Quase!** Ainda há repetições marcadas." | Já estavam à vista |
| Na hora | "**Quase!** Corrija os números marcados." | Já estavam à vista |

- **Botões:** **Pedir dica** (abre [8] já no modo "número errado"; a faixa avisa embaixo, em
  letra menor, que a dica conta como ajuda, então aqui não há o passo da folha "fechada") e
  **Ok** (fecha a faixa e devolve o teclado). **Tocar numa casa** também fecha a faixa e já
  seleciona a casa: quem já viu a repetição corrige direto, sem precisar achar o Ok.
- **No modo Nunca,** os conflitos revelados **ficam visíveis até serem resolvidos**; repetições
  novas continuam escondidas.
- **Voltar do celular:** o mesmo que Ok.

### [11] Pausa
- **Abre** pelo ‖, pelo "voltar" do celular (sem camada aberta), pelo Esc ou **sozinha** quando
  o app sai da tela. Ao voltar, nada recomeça sozinho.
- **A capa do caderno**, na cor do nível, cobre o tabuleiro inteiro: "o segredo é sagrado" do
  Papelito, versão Sudoku. Ferramentas e teclado somem. O tempo para.

```
┌─────────────────────────────────────┐
│  ●● Médio        07:42 · pausado     │
│ ┌─────────────────────────────────┐ │
│ │█████████████████████████████████│ │
│ │██          ●●  Médio          ██│ │  capa na cor do nível
│ │██                             ██│ │  (texto em papel, 5,8 a 10,3:1)
│ │██      [   Continuar   ]      ██│ │  PRINCIPAL, no centro
│ │█████████████████████████████████│ │
│ └─────────────────────────────────┘ │
│   Config                            │
│   Como jogar                        │
│   Recomeçar este puzzle             │
│   Desistir                          │
│   Sair (a partida fica salva)       │
└─────────────────────────────────────┘
```

- **Continuar:** a capa sobe (200 ms) e o tempo volta a correr no toque.
- **Config** → [13] e volta para a pausa. **Como jogar** → [2] e volta para a pausa.
- **Recomeçar este puzzle:** confirmação [12]. Volta às pistas, apaga anotações e histórico,
  tempo a 00:00. **A marca "com ajudas" continua** (o puzzle já foi ajudado).
- **Desistir:** confirmação [12] e depois [15].
- **Sair (a partida fica salva):** `kit.sair()`; o card "Continuar partida" aparece no catálogo.
- **Armazenamento cheio ou bloqueado:** o jogo continua sem salvar, e a pausa mostra uma linha
  discreta, "Não está salvando neste aparelho".
- **Voltar do celular com a pausa aberta:** sai do jogo, com a partida salva, igual ao Papelito
  (o Chrome só recoloca a captura depois de um toque).

### [12] Confirmações
Diálogos pequenos que sobem na área do teclado. O botão **seguro** é o padrão e fica na
posição do polegar; o destrutivo fica à esquerda, em `--erro`.

| De onde | Texto | Botões |
|---|---|---|
| Pausa → Recomeçar | "Recomeçar este puzzle? Seus números e anotações somem e o tempo volta a zero." | Recomeçar · **Cancelar** |
| Pausa → Desistir | "Desistir deste puzzle? Ele não vai contar como resolvido." | Desistir · **Continuar jogando** |
| [3] com partida normal salva | "Começar um Difícil novo? A partida Médio (07:42) será descartada." | Começar · **Cancelar** |
| [17] com o do dia anterior pela metade | "Começar o puzzle de hoje? O de ontem, pela metade, será descartado." | Começar · **Cancelar** |
| [16] → Apagar estatísticas | "Apagar todas as estatísticas? Não dá para desfazer." | Apagar · **Cancelar** |

- **Voltar do celular:** o mesmo que o botão seguro.

### [13] Config (a aba enxuta do estudo 6.10)
- **Abre** da abertura [1] e da pausa [11]. **Cada mudança vale na hora** e fica guardada como
  preferência do aparelho, numa chave própria fora do save.

```
┌─────────────────────────────────────┐
│ ←  Config                           │
│  ┌──────────────┐                   │
│  │ 5 │ 3 │ ·    │  prévia ao vivo:  │
│  │ · │[7]│ 7◣   │  um pedaço de     │
│  │ 7 │ · │ 2    │  tabuleiro reage  │
│  └──────────────┘  às escolhas      │
│ DESTAQUES                           │
│  Linha, coluna e caixa       [●  ]  │
│  Números iguais em negrito   [●  ]  │
│ ERROS                               │
│  Mostrar erros                      │
│  [ Nunca | Só conflitos | Na hora ] │
│  Repetições numa linha, coluna ou   │  ← frase muda com a escolha
│  caixa ficam marcadas.              │
│ JOGO                                │
│  Mostrar o cronômetro        [●  ]  │
│ APARÊNCIA                           │
│  Tema [ Claro | Escuro | Igual ao celular ] │
│  Números maiores             [  ○]  │
│ SOM E EFEITOS                       │
│  Som                         [●  ]  │
│  Vibração                    [●  ]  │  só onde o aparelho vibra
│  Animações [ Completas | Reduzidas | Igual ao celular ] │
│                                     │
│  Voltar ao padrão                   │
└─────────────────────────────────────┘
```

- **A prévia** é um pedaço 3×3 com uma casa selecionada, iguais acesos e um par em conflito;
  mostra o efeito de cada chave e troca de tema junto.
- **A frase de "Mostrar erros":**
  - **Nunca:** "Nada é marcado. Se a grade encher com erro, o jogo mostra onde."
  - **Só conflitos:** "Repetições numa linha, coluna ou caixa ficam marcadas."
  - **Na hora:** "Todo número errado é marcado ao ser colocado. Com essa opção, o melhor tempo
    não vale."
  - Aberta da pausa, com "Na hora": mais uma linha, "Ao voltar para o jogo, esta partida passa
    a contar como 'com ajudas'." (a marca só entra ao sair da Config, ver [9]).
- **O que não aparece aqui** (comportamento fixo, decisão do dono): limpeza de anotações,
  bloqueio do número esgotado, foco ao segurar, os dois jeitos de jogar, confirmações,
  destaques que não dependem só de cor. **Nenhuma chave morta nem explicação dessas regras**: o
  "Como jogar" cuida disso.
- **Sem "som mesmo no silencioso":** o Sudoku respeita a chave de silêncio do iPhone e toca
  junto com a música do usuário (seção 5.6; decisão 12.15).
- **Voltar ao padrão:** um toque, sem confirmação.
- **Voltar do celular:** volta de onde veio ([1] ou [11]).

### [14] Vitória
1. **A folha concluída** (S3, linha do tempo na seção 5.4): o último número entra; uma onda de
   marca-texto sai da casa jogada e atravessa a folha; ao passar, o azul de caneta vira tinta
   ("passada a limpo"); o sino toca; um **visto de professor** é desenhado no canto, na cor do
   nível; o topo diz "Folha concluída". ~1,6 s, **um toque pula**. Sem confete, sem música.
2. **O cartão** sobe no lugar das ferramentas e do teclado: uma folha de papel com uma fita na
   cor da capa. O tabuleiro resolvido fica à vista em cima.

```
│ ┗━━━━━━━━━┻━━━━━━━━━┻━━━━━━━━━┛  ✓   │  tabuleiro resolvido, todo em tinta; o visto
│ ┌─────────────────────────────────┐ │
│ │ Resolvido!          ●●● Difícil │ │  "Resolvido!" à mão, em caneta azul
│ │             12:47               │ │  tempo grande
│ │   Melhor tempo no Difícil!      │ │  ou "Seu melhor: 11:02"
│ │   Sem ajudas                    │ │  ou "Com ajudas: 2 dicas, verificar"
│ │   Ordem das caixas  ┌─┬─┬─┐     │ │  o "retrato" da partida:
│ │                     │4│1│7│     │ │  cada caixa com o número da
│ │                     │2│9│5│     │ │  ordem em que foi completada
│ │                     │8│3│6│     │ │
│ │   Este puzzle pedia: par nu.    │ │  técnica mais difícil
│ │     [   Próximo Difícil   ]     │ │  PRINCIPAL
│ │    Mudar nível        Início    │ │
│ └─────────────────────────────────┘ │
```

- **Melhor tempo:** só partidas **sem ajudas** contam. Partida com ajudas mais rápida que o
  recorde não comemora: "Seu melhor (sem ajudas): 11:02". Primeira vez no nível: "**Primeiro
  Difícil resolvido!**". Novo recorde toca o som `recorde`.
- **"Com ajudas"** lista o que foi usado (dicas, verificar, preencher anotações, "Na hora"), sem
  tom de punição.
- **O tempo aparece mesmo com o cronômetro escondido:** esconder era para não ter pressa durante
  o jogo; no fim, o tempo é o resultado (decisão 12.13).
- **"Este puzzle pedia"** mostra a técnica mais difícil, que o avaliador já tem: semente da área
  "Aprender" depois da v1.
- **Botões:** **Próximo [nível]** (usa a reserva; quase sempre instantâneo), **Mudar nível**
  ([3]), **Início** ([1]). Os botões ignoram toques nos primeiros 300 ms, para um toque dado no
  tabuleiro não virar "Próximo".
- **Puzzle do dia:** "**Puzzle do dia feito!**" com a data; o principal vira **Jogar um puzzle
  normal** ([3]); embaixo, "O próximo sai amanhã." **Sem sequência de dias.**
- **Por baixo:** no instante da última jogada (t = 0 da folha concluída, não quando o cartão
  aparece), as estatísticas são gravadas e o espaço daquela partida sai do save. Se o app for
  fechado no meio da celebração, a vitória já contou; ao reabrir, a abertura mostra o cartão do
  dia como "Feito" ou, na partida livre, simplesmente não há mais o que continuar.
- **Voltar do celular:** vai para [1].

### [15] Desistência e solução
- **Depois da confirmação**, o tabuleiro fica como estava: números certos do jogador em azul,
  **os errados com o risco**, casas vazias vazias. Sem onda, sem visto, sem som.
- O cartão diz: "**Tudo bem. Esse fica para outra vez.**"
- **Botões:**
  - **Mostrar a solução** (escolha do jogador): as casas vazias e as erradas ganham o número
    certo em grafite, cinza e menor (diferente da tinta das pistas e do azul do jogador), num
    esmaecimento de 300 ms. Depois disso o botão some, e o "Tentar de novo" também.
  - **Tentar de novo:** o mesmo puzzle do zero (como Recomeçar). Só se a solução não foi vista.
  - **Novo jogo** ([3]) e **Início** ([1]).
- **Estatísticas:** não entra como resolvida. Nada de "derrota" em lugar nenhum.
- **Puzzle do dia:** o cartão do dia fica "ficou para outra vez".
- **Voltar do celular:** vai para [1].

### [16] Estatísticas por nível

```
┌─────────────────────────────────────┐
│ ←  Estatísticas                     │
│  23 resolvidos · 15 sem ajudas      │
│ ┌─────────────────────────────────┐ │
│ │▌● Fácil                         │ │
│ │▌9 resolvidos · 7 sem ajudas     │ │
│ │▌Melhor 4:51 · Média 7:20        │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │▌●●●● Especialista               │ │
│ │▌Ainda não resolvido             │ │  estado vazio do nível
│ └─────────────────────────────────┘ │
│  PUZZLE DO DIA                      │
│   seg ter qua qui sex sáb dom       │
│    ✓   ✓   ·   ✓   ·   ✓   ○        │  ○ = hoje, ainda aberto
│   12 feitos no total                │
│  Apagar estatísticas                │
└─────────────────────────────────────┘
```

- **Por nível:** resolvidos; sem ajudas; **melhor tempo** (só sem ajudas); **média** (de todos).
- **O que não existe:** taxa de vitória, contagem de desistências, sequência de dias. Nada aqui
  pune.
- **A semana do puzzle do dia** é só um calendário (feito ✓ ou não ·): sem "dias seguidos" nem
  aviso de perder sequência.
- **Estado vazio geral:** "Nenhum puzzle resolvido ainda. Seus tempos vão aparecer aqui." com
  **Novo jogo**.
- **Apagar estatísticas:** no pé, em texto discreto, passando por [12].
- **Voltar do celular:** vai para [1].

### [17] Puzzle do dia
- **Onde mora:** é o cartão da abertura [1]. A data é a **local** do celular. O puzzle é o mesmo
  em todos os celulares com a mesma versão do gerador.

| Estado | O cartão mostra | Toque leva para |
|---|---|---|
| Não feito | "qui, 17 dez · ●●● Difícil · ainda não feito" | [4] "Preparando o puzzle do dia…" e [5] |
| Em andamento | "Em andamento · 03:10" + **Continuar** | [5], direto |
| Feito | "**Feito ✓** em 8:31 · sem ajudas" | O cartão de resultado do dia, só para ver, com "O próximo sai amanhã." |
| Desistiu | "Ficou para outra vez" | [15] do dia (Tentar de novo, se não viu a solução). O espaço do dia já saiu do save: o puzzle é **refeito pela semente** (mesmo resultado; vem do estoque ou passa por [4]) |

- **Na partida**, a faixa do topo diz "Do dia · ●●● Difícil". O resto é igual a [5].
- **Começar o do dia não descarta a partida normal**, e vice-versa: são dois espaços no mesmo
  save ([18]).
- **Virada da meia-noite:** o puzzle em andamento continua sendo o do dia em que começou e conta
  para aquela data. Na abertura, o cartão passa ao dia novo; se o de ontem ficou pela metade,
  aparece "O de ontem ficou pela metade · Continuar", e começar o de hoje pede confirmação [12].
- **Nível do dia: aleatório** (✅ decisão do dono, 12.2). Sorteado pela semente da data entre os
  5 níveis, então é o **mesmo em todos os celulares** naquele dia. O cartão da abertura mostra o
  nível sorteado antes de começar ("Hoje: Difícil").

### [18] Continuar partida (card no catálogo e o que é salvo)
- **Card no catálogo:** o LaGames mostra a linha que o jogo escreve ao salvar: "Sudoku · ●●
  Médio · 07:42" ou "Sudoku · Do dia · 03:10". O toque abre o Sudoku em [1], com **Continuar**
  como principal: dois toques até jogar.
- **O que é salvo** (`kit.save`, um save por jogo, com **dois espaços** dentro: `livre` e
  `diario`): puzzle e solução, números e anotações, histórico de desfazer (o Desfazer continua
  funcionando depois de reabrir), tempo, nível (e data, no diário), ordem em que as caixas foram
  completadas, marcas de ajuda e, num campo à parte, o estado da tela (lápis ligado, degrau da
  dica aberta).
- **Quando salva:** a cada jogada, ao pausar e quando o app sai da tela. Se o app foi fechado à
  força, o tempo volta ao último salvo: o tempo fechado não conta.
- **No fim** (vitória ou desistência), só o espaço daquela partida é apagado. Se o outro
  continua ocupado, o card passa a falar dele; sem nenhum, o save é apagado e o card some.
- **Save inválido:** descartado com o aviso de [1]. Nunca trava o app.

### [19] Celular deitado e tablet (depois da v1)

```
┌───────────────────────────────────────────────────────────┐
│ ●● Médio   07:42   ‖  │                                    │
│ ┏━━━━━━━━━━━━━━━━━━━┓  │   ⟲ Desfazer      Apagar           │
│ ┃                   ┃  │   ✎ Lápis         Dica             │
│ ┃    TABULEIRO      ┃  │   ┌─────┬─────┬─────┐              │
│ ┃   (altura toda)   ┃  │   │  1  │  2  │  3  │              │
│ ┃                   ┃  │   │  4  │  5  │  6  │              │
│ ┃                   ┃  │   │  7  │  8  │  9  │              │
│ ┗━━━━━━━━━━━━━━━━━━━┛  │   └─────┴─────┴─────┘              │
└───────────────────────────────────────────────────────────┘
```

- **Deitado:** tabuleiro à esquerda na altura toda; à direita, ferramentas e um **teclado
  3×3** que repete a posição das anotações. Folha de ajuda, faixas e cartões usam a coluna da
  direita; a pausa cobre tudo.
- **Tablet em pé:** o mesmo layout do celular, tabuleiro limitado a 540 px e centralizado.
- O foco da v1 é o celular em pé.
- **E na v1, se o celular deitar?** O app instalado já fica em pé (`orientation: 'portrait'`
  no manifest), mas no navegador o celular pode deitar, e aí a fórmula de 2.7 daria um
  tabuleiro de ~100 px. Regra da v1: se a altura não comporta um tabuleiro de pelo menos
  ~300 px, a partida **pausa** e a capa mostra "Vire o celular em pé para jogar" (sem
  Continuar até virar). Tablet deitado, com altura sobrando, joga no layout em pé, centralizado.

---

## 5. Sistema de efeitos

**Quatro níveis.** Cada efeito pertence a um; não se mistura. Quanto mais frequente, mais curto
e mais baixo.

| Nível | Quando | Por partida | Som | Imagem |
|---|---|---|---|---|
| **S0** | Selecionar, segurar tecla enchendo | Centenas | Nenhum | Borda na hora; fundos em 80 ms |
| **S1** | Colocar, anotar, apagar, desfazer, lápis, bloqueado, conflito, foco ligado | Dezenas | ≤ 150 ms | ≤ 180 ms |
| **S2** | Unidade completa, número completo, dica, verificar, preencher, folha nova | ~30 | Sino baixo, ≤ 0,7 s | ≤ 500 ms |
| **S3** | Sudoku resolvido (e grade cheia com erro) | 1 | O único com cauda longa | ~1,6 s, pulável |

**Regras para qualquer efeito novo:**
1. **Resposta no mesmo quadro.** O estado muda no toque; o número já aparece legível no
   primeiro quadro (opacidade ≥ 0,55); o som sai com 10 ms de folga.
2. **Nada bloqueia o toque.** Nenhum `await` de animação, nenhum `pointer-events: none` no
   tabuleiro ou no teclado durante ondas e pulsos. Só o fim trava, e um toque pula.
3. **Nada passa por cima de números ou anotações.** A luz das ondas fica numa camada abaixo do
   texto. O algarismo só se mexe ao entrar, no pulso do número completo e na tinta final.
4. **Nada em loop, nada treme.** Sem pulsos contínuos, piscas, "formigas marchando" no tracejado
   da dica, tremor, partículas, confete ou flash de tela inteira. No máximo 3 clarões por
   segundo.
5. **Um toque, uma recompensa.** Prioridade: vitória > erro > recompensa > ação.
6. **Interrompível.** Mexer de novo numa célula termina na hora a animação anterior dela.
7. **Recompensa nunca mente nem entrega** (5.2).
8. **Silêncio é o padrão da interface.** Menus, Config, pausa, troca de nível e seleção não têm
   som. Som só para o que acontece **na folha**.

### 5.1 Um toque, uma resposta

Uma jogada pode completar de uma vez uma linha, uma coluna, uma caixa e os 9 de um número.
Ordem (tempos a partir do toque):

| t (ms) | Som | Imagem | Vibração |
|---|---|---|---|
| 0 | `lapis` | Número entra; anotações vizinhas somem (180 ms) | **uma só** no toque, a mais forte |
| 40 | `unidade`: até 3 notas, a cada 70 ms (40, 110, 180) | Ondas das unidades começam juntas | — |
| 40 + 70 × unidades + 30 | `digito` | Pulso dos 9 + tecla apagando | — |

- Os 40 ms entre o lápis e o sino separam causa e efeito sem parecer atraso. No pior caso, a
  última nota começa em ~280 ms e a imagem acaba em ~560 ms. O próximo toque nunca espera.
- **Se a jogada resolve o Sudoku:** sem unidade nem dígito, direto para o fim (5.4).
- **Se a jogada cria conflito** (ou erro, com "Na hora"): só toca `conflito`, mesmo que outra
  unidade cruzada tenha ficado completa. Evita o confuso "errou, parabéns".

### 5.2 Quando é verdade celebrar

| Modo | Unidade completa celebra quando… | Número completo celebra quando… | Conflito tem som e marca? |
|---|---|---|---|
| **Só conflitos** (padrão) | Tem 9 números e nenhuma repetição | Há 9 no tabuleiro, nenhum em conflito | Sim |
| **Na hora** | Como acima **e** nenhuma célula marcada como erro | Como acima e nenhum marcado como erro | Sim, também para erro sem conflito |
| **Nunca** | **Não celebra** | **Não celebra** (a tecla esgotada ainda apaga e bloqueia: isso conta números, não diz se estão certos) | Não |

- **Por que "Nunca" não celebra no meio:** se uma linha cheia com dois 5 não acendesse, a falta
  da onda denunciaria o conflito, que é justamente o que a pessoa pediu para não saber. A
  alternativa (celebrar sempre que enche, "completa" e não "certa") está na decisão 12.7. O
  final continua igual nos três modos.
- **Desfazer ou apagar** uma unidade completa não toca nada; ela só deixa de contar para a
  escada (5.6). Completá-la de novo celebra de novo.

### 5.3 Animações

**Camadas de uma célula, de baixo para cima:**
1. fundo da célula; 2. tom de estado (cruz, caixa, igual, conflito); 3. **`.sd-luz`**, a camada
das ondas, do clarão do desfazer e do pulso reduzido (`pointer-events: none`); 4. anotações;
5. número; 6. marcas (triângulo, risco, contorno da dica); 7. borda da seleção, sempre por cima.

- **A célula selecionada não recebe a luz da onda:** no escuro, a luz sobre o azul da seleção
  deixaria o número do jogador com 3,4:1.
- **Luz:** claro `rgba(255, 213, 79, 0.42)` (marca-texto); escuro `rgba(236, 237, 242, 0.14)`
  (pó de giz). No pico, todos os números continuam ≥ 4,7:1 nos fundos em que a onda de fato cai
  (normal, cruz, caixa e véu; o pior é o número do jogador sobre a cruz no escuro, 4,74). Sobre
  o fundo "igual" no escuro cairia a 4,2, mas isso não acontece: numa unidade completa sem
  conflito, o único "igual" é a casa jogada, que já fica fora da luz; na onda final, os iguais
  esmaecem antes de a luz chegar.
- **Curvas:** entradas com `cubic-bezier(0.2, 0.7, 0.3, 1)`; ondas com opacidade 0 → 1 (aos 30%)
  → 0. **Nenhuma animação de jogo quica:** o Sudoku assenta.

**A onda da unidade completa:** cada célula acende com atraso proporcional à distância até a
casa jogada (linha e coluna: 25 ms por casa; caixa: 60 ms por anel), em 300 ms cada. Total de
400 a 500 ms. Várias unidades no mesmo toque viram uma onda só (cada célula com o menor
atraso). Tocar outra célula durante a onda funciona na hora.

| Animação | Completa | Reduzida |
|---|---|---|
| Número entra | `scale(1.12) → 1` + opacidade 0,55 → 1, 120 ms ("tinta assentando") | Só opacidade, 120 ms |
| Anotações das vizinhas apagadas | Opacidade → 0 + `scale → 0.6`, 180 ms, juntas (o jogador **vê** quais saíram) | Só opacidade |
| Apagar número | Opacidade → 0 + `scale → 0.92`, 100 ms | Só opacidade |
| Clarão do desfazer | Luz em caneta 18% → 0, 280 ms; a seleção vai para a casa afetada | Igual |
| Triângulo de conflito | `scale(0.4) → 1` a partir do canto, 140 ms. **Nunca treme** | Esmaecimento, 100 ms |
| Risco de erro | SVG desenhado como caneta riscando, 160 ms | Esmaecimento, 100 ms |
| Contorno da dica | Tracejado desenhado em 300 ms, depois **parado** | Esmaecimento, 150 ms |
| Pulso do número completo | Os 9: `scale 1 → 1.14 → 1`, 320 ms, 30 ms de atraso por distância; a tecla começa a apagar em +150 ms (250 ms) | Clarão do fundo "igual", 150 ms |
| Teclas no modo lápis | Cada algarismo desliza para a posição da anotação e encolhe para 0,5, 140 ms | Troca cruzada, 100 ms |
| Segurar tecla | Enche de baixo a partir de 150 ms, completa em 400 ms; soltou antes, recua em 100 ms e vale como toque | Escurece por opacidade |
| Véu do foco | Opacidade, 120 ms | Igual |
| Preencher anotações | Linha por linha, ~300 ms | Tudo junto, 150 ms |
| Faixas ("Tudo certo até aqui", "Tem algo errado") | `translateY(-8px) → 0` + opacidade, 150 ms | Só opacidade |
| Capa da pausa | Entra em 150 ms pelo botão; **0 ms ao sair do app**; sai em 200 ms | Igual |
| Folha nova | Esmaecimento de 180 ms; ao recomeçar, os números do jogador somem em 200 ms antes | Igual |

### 5.4 A celebração final: "Folha concluída"

**A ideia:** a última jogada acende a folha a partir da casa onde foi feita. Quando a luz passa,
**o azul de caneta vira tinta** (no escuro, giz): a folha fica de uma cor só, "passada a limpo",
e já não importa o que era pista e o que foi o jogador. Depois, um **visto de professor** é
desenhado no canto e o cartão sobe como o rodapé da página.

| t (ms) | Imagem | Som | Vibração |
|---|---|---|---|
| 0 | Último número entra. O tabuleiro trava (só aceita o toque de pular). Cruz, caixa e iguais esmaecem em 200 ms | `lapis` | — |
| 120 | **Onda final** a partir da casa jogada: 420 ms por célula, 55 ms de atraso por distância (até 440 ms) | Arpejo: Ré5 (120), Fá♯5 (240), Lá5 (360), Ré6 (480) | — |
| pico de cada célula | O número passa de caneta para tinta (250 ms) | — | — |
| 620 | — | **O sino:** Ré6 + Ré6 levemente desafinado (a cauda "respira") + Ré5 + Lá5, cauda de ~2,8 s | `[20, 60, 40]` |
| ~1000 | O **visto** é desenhado no canto de cima à direita, fora das células, na **cor do nível** (380 ms) | O risco do visto: duas pernas de caneta | — |
| 1100 | O topo troca "Médio · 07:42" por **"Folha concluída"** (200 ms) | — | — |
| 1500 | O **cartão** sobe (260 ms); o "retrato" das 9 caixas aparece em ordem (60 ms cada) | `recorde`, se houver (+1700) | — |
| 1760 | Fim. Os botões ignoram toques nos primeiros 300 ms | A cauda do sino acaba sozinha (~3,3 s) | — |

- **Pular:** qualquer toque entre 0 e 1500 ms leva ao estado final (tudo em tinta, visto,
  cartão, com a mesma proteção de 300 ms). **O som não é cortado:** o sino termina sozinho.
- **Movimento reduzido (~1 s):** a folha inteira acende junta (150 ms sobe, 300 ms desce) e os
  números passam a tinta juntos; visto e "Folha concluída" esmaecem em 500 ms; cartão em 800 ms.
  Sons, cores e vibração iguais.
- **Puzzle do dia:** a mesma celebração; o cartão diz "Folha do dia 17/12".

### 5.5 Movimento reduzido

Vale com `prefers-reduced-motion: reduce` **ou** "Animações: Reduzidas" (padrão: igual ao
celular), com a mesma função `movimentoReduzido()` do Papelito. **Nada escala, desliza ou se
espalha: tudo esmaece** (100 a 300 ms). **Ficam:** sons, cores, vibração e o desenho final.

### 5.6 Catálogo de sons

Todos **originais**, sintetizados no celular (0 KB, offline), sobre o motor do Papelito
(contexto único destravado no toque, troca do contexto emperrado depois de ligação, suspensão
ao sair da tela, "som é enfeite: nada lança erro para o jogo").

**O que muda em relação ao Papelito:**

| Item | Papelito | Sudoku | Por quê |
|---|---|---|---|
| Sessão de áudio no iPhone | `playback` (toca no silencioso e **pausa a música**) | **`ambient`** | Muita gente joga Sudoku ouvindo música ou podcast: `ambient` **mistura** com o outro app e **obedece à chave de silêncio** (decisão 12.15) |
| "Som mesmo no silencioso" | Existe, ligado | Não existe | Config enxuta |
| Volume do mestre | 0,9 | **0,7** | Ambiente calmo, muitas vezes com fone |
| Compressor | limiar −20 dB, razão 4 | limiar −18 dB, joelho 12, razão 3, ataque 3 ms, soltura 250 ms | Só segura picos; não "levanta" os sons baixos |
| Cronômetro agendado | Sim | Não | Não há tique |

**Uma escala só:** todas as notas são da **pentatônica maior de Ré** (Ré, Mi, Fá♯, Lá, Si), de
Ré5 (587 Hz) a Ré7 (2349 Hz), a faixa que o alto-falante do celular toca bem. Qualquer
combinação soa bem, então sinos que se sobrepõem nunca brigam.

- **A escada da folha:** cada unidade completa toca um degrau de
  `ESCADA = [Ré5, Mi5, Fá♯5, Lá5, Si5, Ré6, Mi6, Fá♯6, Lá6, Si6]`, conforme quantas das 27
  unidades já estão completas (`degrau = min(9, floor((u − 1) × 10 / 26))`). A resolução em Ré
  fica para o sino final: a folha "pede" o fim. Apagar faz a escada descer sozinha.
- **Cada número tem a sua voz:** 1 → Ré5, 2 → Mi5, 3 → Fá♯5, 4 → Lá5, 5 → Si5, 6 → Ré6,
  7 → Mi6, 8 → Fá♯6, 9 → Lá6.

**Blocos novos** (além dos do Papelito):
- **`sininho`:** seno com parciais suaves (oitava a 12%, 3ª harmônica a 5%) e um "tim" metálico
  curtinho no golpe. Mais puro que o `sino` do Papelito: taça ou sino de mesa, não festa.
- **`risco`:** ruído passa-banda varrendo, o grafite no papel.
- **`tum`:** seno que desce um pouco + triângulo filtrado (os harmônicos que o celular toca) +
  um "nó de dedo". Sem dente-de-serra: mais escuro e macio que o `baque` do Papelito.

**As vozes.** "Rel." é o volume percebido, com a vitória = 100. Frequências com `variar ±4%`
nos sons repetidos.

| Som | Receita | Duração | Rel. |
|---|---|---|---|
| **`lapis`** (colocar) | `risco` 3000→2000 Hz + "toc" de madeira (triângulo 820→680 Hz) + brilho de 2450 Hz | ~60 ms | **40** (referência) |
| **`nota`** (anotar; `sai` = tirar) | Ruído bp 4200 Hz + seno 2600→2300 Hz; tirar: × 0,8 na altura e × 0,75 no volume | ~20 ms | 20 (15) |
| **`borracha`** (apagar) | Dois "esfregões" de ruído, ida e volta; só anotações: um esfregão | ~105 ms | 25 |
| **`desfazer` / `refazer`** | Folha voltando (ruído descendo) + tique; refazer é o espelho | ~100 ms | 20 |
| **`conflito`** | `risco` + `tum` em 220 Hz. Toca **no lugar** do `lapis`, nunca somado | ~150 ms | 45 |
| **`bloqueado`** | "Tuc" abafado (triângulo 330→290 Hz, filtrado); no máximo 1 a cada 200 ms | ~50 ms | 15 |
| **`lapiseira`** (lápis liga / desliga) | Liga: dois cliques de lapiseira; desliga: um | ~40 ms | 15 |
| **`pincel`** (foco ligado) | Sopro macio + `sininho` bem baixo na nota do número | ~250 ms | 15 |
| **`unidade`** | `sininho` no degrau da escada; 2 ou 3 unidades: degraus anteriores antes, a cada 70 ms | 0,7 s | 60 |
| **`digito`** | `sininho` na nota do número + a oitava 40 ms depois (o "acorde curto de 2 notas" do estudo) | 0,65 s | 50 |
| **`dica`** | Degrau 1: Lá5, entrada macia; degrau 2: + Ré6; degrau 3: + Fá♯6. A pergunta vai se "abrindo" | 0,5–0,7 s | 30 |
| **`aviso`** (há algo errado) | Dois `tum` descendo (196 e 165 Hz): um "hum-hum" pensativo | ~300 ms | 35 |
| **`tudoCerto`** | Lá5 e Ré6, uma quarta subindo | 0,57 s | 35 |
| **`preencher`** | 8 `nota` rápidas sobre uma "cama" de ruído: rabiscar depressa | ~300 ms | 25 |
| **`folhaNova`** | Folha deslizando + a folha assentando. Toca quando o tabuleiro aparece | ~300 ms | 30 |
| **`vitoria`** | Arpejo + sino + visto (5.4) | ~3,3 s (cauda) | **100** |
| **`recorde`** | Si6 e Ré7 | 0,9 s | 30 |

Os números exatos (picos, filtros, ataques) vão no plano de construção; **nenhum som foi ouvido
ainda**: o ajuste final é de ouvido, em celular real, com alto-falante e fone.

**Anti-cansaço:**
- `variar ±4%` e ruído sorteado em `lapis`, `nota`, `borracha`, `desfazer` e `bloqueado`. Sinos
  não variam: são notas da escala.
- **Rajada:** o mesmo som pedido há menos de 60 ms (teclado físico, pincel pintando depressa,
  Ctrl+Z segurado) toca com 60% do volume.
- **Teto de vozes:** com mais de ~60 fontes tocando, sons S1 novos são descartados; S2 e S3
  nunca.

### 5.7 Vibração (só Android; no iPhone a web não vibra)

| Evento | Padrão | Por quê |
|---|---|---|
| Colocar número | `8` ms | Confirma no dedo sem olhar. Testar em Android barato; se soar como "zumbido", subir para 10 |
| Foco do número ligado | `12` ms | **A mais útil do jogo:** diz que o toque longo "pegou" sem tirar o olho do tabuleiro |
| Conflito / erro "Na hora" | `[12, 50, 12]` | Toque duplo: dá para distinguir de "colocou" só pelo dedo (o estudo previa 10 ms simples) |
| Unidade completa | `15` ms | — |
| Número completo | `15` ms; junto com unidade, `[15, 70, 15]` | — |
| Grade cheia com erro | `[12, 50, 12]` | Mesmo do conflito |
| Sudoku resolvido | `[20, 60, 40]`, junto com o sino | Estudo 7.2 |
| Anotar, apagar, desfazer, lápis, dica, bloqueado, seleção | nenhuma | Frequentes ou de interface: vibrar cansaria |

- **No máximo uma vibração por toque** (a mais forte do roteiro) e 60 ms entre vibrações.
- A opção "Vibração" **só aparece onde existe `navigator.vibrate`**.
- Todo evento que vibra também tem som e imagem.

---

## 6. Legibilidade e acessibilidade

| Elemento | Tamanho |
|---|---|
| Célula | 36 a 44 px no celular (58 no tablet). Passa o mínimo da WCAG (24 px); abaixo de 44 pt / 48 dp, por isso as teclas são os alvos grandes |
| Número | 60% da célula (70% com "Números maiores") |
| Anotação | 28% da célula, mínimo 10 px (32% com "Números maiores") |
| Teclas | 35 a 42 px de largura × 58 px de altura no celular |
| Ferramentas | 52 px de altura, rótulo sempre visível |

- **Contraste:** todo texto ≥ 4,5:1 em todo fundo de estado, nos dois temas (2.5).
- **Nunca só cor:** selecionada = borda; igual = peso + anel; conflito = triângulo; erro =
  risco; pista × jogador = peso; dica = tracejado; foco = listras; lápis = teclas mudam de
  forma; nível = nome + pontos. Daltonismo simulado (2.5).
- **Leitor de tela:** grade ARIA (`role="grid"`, uma célula no Tab, setas movem), rótulo por
  célula e região `aria-live` para S2 e S3. **Meta mínima: resolver um Fácil inteiro com
  TalkBack.**
- **Tamanho de fonte do sistema** na interface (rem); o tabuleiro escala pela largura e tem a
  opção "Números maiores".
- **Movimento reduzido** respeitado (5.5). Nada pulsa acima de 2 Hz, nada pisca mais de 3 vezes
  por segundo.
- **Só toque:** sem toque duplo, sem deslizar, sem sacudir. O segurar tem alternativa (tocar
  uma tecla sem casa selecionada).

---

## 7. Como fica bom no celular de verdade (técnico)

### 7.1 Em resumo

| Tema | Decisão |
|---|---|
| **Motor** | Pasta `motor/` pura (sem DOM nem React): o mesmo código roda no Worker (gerar) e na tela (dicas, conflitos). **Um único "cérebro" de técnicas** que descreve cada passo, usado pelo avaliador e pelas dicas |
| **Partida** | Mesmo formato do Papelito: regras puras em `regras.ts` (formato `RegrasOnline`) rodando em `criarPartidaLocal`, save a cada jogada |
| **Geração** | Web Worker criado ao abrir o jogo; estoque de **1 puzzle de reserva por nível** (decisão 2 do estudo) mais o do dia, no `localStorage`; se o Worker falhar, a mesma busca roda na tela em pedaços pequenos, com o mesmo resultado |
| **Puzzle do dia** | Data local + versão do algoritmo, por hash, como semente. Um teste "foto" trava os puzzles de algumas datas |
| **Save** | `kit.save`, um save com duas partidas dentro (livre e diário). Preferências e estatísticas em chaves próprias |
| **Som** | Motor do Papelito copiado no mínimo (contexto único, destravar, suspender); sessão `ambient` no iPhone (decisão 12.16 sobre extrair para o core) |
| **Tela acesa** | Screen Wake Lock durante a partida, solto na pausa |
| **Cronômetro** | Calculado por relógio; pausa ao sair da tela; o save guarda o tempo acumulado |
| **Animações** | Só `transform` e `opacity` (mais a cor da tinta final e `stroke-dashoffset` de SVGs pequenos). Web Animations para o que tem atraso por célula; CSS para o simples. Sem `will-change` permanente |
| **Toques** | Célula seleciona no `pointerdown`; tecla age ao soltar (só aí se sabe se foi toque ou segurar). Tabuleiro e teclado com `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none` e pointer capture, como o SEGURE do Papelito |
| **"Voltar" do celular** | `kit.aoVoltar` em todas as telas do jogo menos a abertura (decisão 12.17); o que ele faz em cada tela está na seção 10 |
| **Barra de status** | O jogo troca o `theme-color` no tema claro e devolve ao sair (decisão 12.18) |
| **Fonte** | Atkinson Hyperlegible Next variável, subset latin, no cache offline; Nunito de reserva |
| **Offline** | O arquivo do Worker (`.js`) e a fonte (`woff2`) entram no cache do service worker pelo `globPatterns` que já existe no `vite.config.ts` (`**/*.{js,…,woff2}`): conferir no build que `dist/sw.js` lista `gerador.worker-*.js` e o `woff2` da Atkinson |
| **Fonte, como carregar** | Igual ao `fontes.ts` do Papelito: `import … from '@fontsource-variable/atkinson-hyperlegible-next/files/…-latin-wght-normal.woff2?url'` e `FontFace`. Importar o CSS do pacote traria todos os subsets para o cache |

### 7.2 Os módulos de `src/games/sudoku/`

```
src/games/sudoku/
  manifest.ts              (já existe) ganha carregar: () => import('./jogo')
  jogo.tsx                 liga tudo: kit, save, partida local, pausa, "voltar", fábrica

  motor/                   PURO: sem DOM e sem React; roda no Worker e na tela
    geometria.ts           índices, 27 unidades, 20 vizinhos, máscaras, texto de 81 ↔ grade
    aleatorio.ts           mulberry32, embaralhar, hash32(texto) para as sementes
    solucoes.ts            contarSolucoes(grade, limite=2), resolver(grade)
    tecnicas.ts            cada técnica: buscar(estado) → Passo | null (não muda nada)
    avaliador.ts           avaliar(pistas) → { nivel, teto, passos, pontos, folga }; aplicarPasso()
    niveis.ts              os 5 níveis: técnicas permitidas e exigidas, alvo de pistas; ALGORITMO = 1
    gerador.ts             gerarGrade, tirarPistas (simetria, alvo), criarBusca(nivel, semente)
    dicas.ts               proximaDica(valores, solucao) → Dica
    diario.ts              dataLocal(Date), sementeDoDia(data), nivelDoDia(data)
    *.test.ts

  regras.ts (+ .test)      estado da partida, ações, lerSave (formato RegrasOnline)
  consultas.ts (+ .test)   derivados puros: conflitos, esgotados, estado visual de cada célula,
                           foco do número, o que uma jogada completou, resumoDoSave
  roteiro.ts (+ .test)     roteiro do toque: sons, vibração e animações de uma jogada (5.1, 5.2)
  textos.ts                as frases das dicas em português (a partir do Passo)
  fabrica.ts               lado da tela: conversa com o Worker, estoque, plano B
  gerador.worker.ts        casca fina: recebe o pedido, chama o motor, devolve o resultado
  estatisticas.ts (+test)  por nível e por dia
  preferencias.ts          a aba Config, fora do save
  som.ts                   as vozes da seção 5.6, vibrar(), sessão 'ambient', rajada e teto
  fontes.ts                Atkinson Hyperlegible Next
  sudoku.css               tokens do Caderno (prefixo sd-)
  componentes/             Tabuleiro, Celula (memo), Teclado, Ferramentas, Cronometro
  telas/                   Abertura, Partida, Pausa, Resultado, Config, Estatisticas, ComoJogar, Bancada
```

- `motor/` não importa nada de fora dele; o Worker importa só do `motor/`.
- **Typed arrays só dentro do motor** (velocidade). Na fronteira com o estado e o save viram
  texto de 81 caracteres ou listas comuns, porque JSON não guarda typed arrays.

### 7.3 O motor

**O que muda em relação ao protótipo** ([prototipos/sudoku/](../../prototipos/sudoku/)):

| Protótipo | Motor final | Por quê |
|---|---|---|
| Cada técnica mexe direto no estado | `buscar(S) → Passo \| null` e `aplicarPasso` separado | As dicas precisam do *o quê* e do *porquê* sem aplicar |
| Técnicas na ordem da nota SE | **Ordem por nível** (todas as do Fácil, depois as do Médio…) | Estudo 4.4: evita subir de nível à toa |
| Sem "último que falta" | Técnica própria (nível 1) | A frase de dica mais simples de todas |
| XY-Chain até 13 células | **No máximo 6** | Estudo: custa só ~4% dos Mestre |
| Gera num laço fechado | `criarBusca(nivel, semente)` → `{ tentar() }` | O Worker roda em laço; a tela, uma tentativa por vez, **com o mesmo resultado** |

**O Passo** (o que o avaliador e as dicas compartilham):

```ts
interface Passo {
  tecnica: IdDaTecnica;          // 'ultimoQueFalta' | 'unicoEscondido' | ... | 'xyChain'
  nivel: 1 | 2 | 3 | 4 | 5;
  colocar?: { celula: number; digito: number };
  eliminar?: { celula: number; mascara: number }[];
  unidades: number[];            // degrau 1: "olhe aqui" (0–26)
  base: number[];                // degrau 3: as células que provam o passo
  digitos: number;               // máscara dos números envolvidos (para o texto)
}
```

**Níveis** (`niveis.ts`): Fácil resolve só com únicos e **não é mínimo** (alvo de ~38 pistas,
faixa 36–40); Médio a Mestre têm teto 2 a 5, exigem ao menos uma técnica do nível e são mínimos
por pares; o que o avaliador não fecha é descartado. O critério "pouca folga" do Médio fica
**desligado na v1** (o limite ainda não tem número; calibrar jogando). A constante
`ALGORITMO = 1` cobre gerador + avaliador + critérios: qualquer mudança que altere o puzzle de
uma semente obriga a subir o número. **Entra no `ALGORITMO`, sem exceção:** o PRNG e o
`hash32`; o jeito de embaralhar; a ordem das técnicas (entre níveis **e dentro de cada nível**);
o tamanho máximo das cadeias; os critérios de cada nível (teto, técnica exigida, alvo de
pistas, folga); o teto de tentativas e o que acontece ao atingi-lo (7.6); e o sorteio do nível
do puzzle do dia (decisão 12.2: aleatório pela semente da data).

**Dicas** (`dicas.ts`):
1. **Primeiro o erro:** algum valor colocado difere da solução? A dica é esse erro.
2. **Depois o próximo passo:** os candidatos vêm **dos números do tabuleiro, ignorando as
   anotações do jogador** (podem estar incompletas). As técnicas rodam por nível até aparecer
   uma **colocação**; a técnica mais difícil desse trecho é a do degrau 2.
3. **Aplicar** coloca o número e risca, nas anotações do jogador, o que o trecho eliminou. Uma
   jogada só no desfazer.
4. **Plano B honesto** (`revelar`) se nada achar passo num tabuleiro parcial.

### 7.4 Estado da partida e ações

**Cada célula é um inteiro:** bits 0–3 = valor (0 = vazia); bits 4–12 = as 9 anotações. Se é
pista vem do texto `pistas`, não da célula.

```ts
interface EstadoDoSudoku {
  v: 1;
  algoritmo: number;                 // versão do gerador que fez ESTE puzzle
  id: string;                        // 'd:2026-12-17' ou 'l:<semente>:<iniciadaEm>'
  origem: 'livre' | 'diario';
  nivel: 1 | 2 | 3 | 4 | 5;
  semente: number;
  pistas: string;                    // 81 caracteres, '.' = vazia
  solucao: string;
  celulas: number[];                 // 81 inteiros
  desfazer: number[][];              // cada jogada: trincas [celula, antes, depois, ...]
  refazer: number[][];
  tempo: { acumulado: number; desde: number | null };   // desde = null → pausado
  ajudas: { dicas: number; preencheu: boolean; errosNaHora: boolean; verificou: number };
  caixas: number[];                  // ordem em que as caixas foram completadas
  marcados: number[];                // casas com o risco de "Verificar agora" ou da dica de erro
  revelados: number[];               // conflitos mostrados por [10] no modo "Nunca"
  fim: null | { tipo: 'resolvida' | 'desistiu'; em: number; tempo: number; viuSolucao?: true };
}
```

- **O desfazer guarda só o que mudou** (trincas). Como a célula inteira (valor + anotações)
  vai na trinca, isso já inclui as anotações da própria casa e as apagadas nos vizinhos: um
  único desfazer devolve tudo. **Toda ação que muda células é uma jogada**, inclusive `anotar`
  e cada toque do pincel. A **primeira trinca é sempre a casa tocada**: é para ela que a
  seleção pula no desfazer (em `preencherAnotacoes`, que não tem casa tocada, a seleção não
  muda). Uma jogada nova **esvazia o `refazer`**.
- **Invariantes que `lerSave` confere:** célula com valor tem as anotações zeradas; pista
  nunca muda; `solucao` completa e coerente com `pistas`; cada trinca aponta para 0–80.
- **`caixas` não entra nas trincas:** depois de cada jogada (desfazer incluso), uma caixa que
  deixou de estar completa sai da lista e uma que completou entra no fim. **`marcados` e
  `revelados`**: a casa sai da lista quando o seu número muda; o desfazer não devolve a marca.
- **Fora das regras** (estado da tela): seleção, lápis, pincel, degrau da dica. Lápis e degrau
  vão no save num campo à parte, mas não entram no desfazer.

| Ação | Faz |
|---|---|
| `numero {celula, digito}` | Coloca; se é o mesmo, apaga. **Apaga a anotação daquele número nos 20 vizinhos.** Recusa em pista e com o número esgotado (os 9 no tabuleiro), **inclusive para apagar**: "tecla apagada nunca muda o tabuleiro" ([5], [7]); para tirar um dos 9 existe o `apagar` |
| `anotar {celula, digito}` | Liga ou desliga, só em célula sem número. Anotação livre. Recusa **ligar** a anotação de um número esgotado; desligar sempre pode |
| `apagar {celula, alvo}` | Número ou anotações (estudo 6.7) |
| `desfazer` / `refazer` | Aplica o "antes" (ou o "depois") de cada trinca |
| `preencherAnotacoes` | Uma jogada; marca `ajudas.preencheu` |
| `usarDica` / `aplicarDica {celula, digito, eliminar}` | Conta a dica. Ao aplicar, a ação traz o passo e **as regras só conferem, sem recalcular** (barato): a casa está vazia, `digito` é o da `solucao` e nenhuma eliminação tira o número certo de uma casa. Recalcular a dica dentro de `aplicar` deixaria a jogada pesada e impediria levar a dica para o Worker (7.9) |
| `verificar` | Conta a verificação e põe em `marcados` as casas do jogador que não batem com a solução |
| `voltarAoCerto` | Volta ao último ponto em que todos os valores batiam com a solução: percorre o histórico para trás **sem tirar nada dele** e grava a diferença como **uma jogada nova** (um Desfazer devolve tudo). Se o histórico acabar antes (trava de tamanho, 7.5), os números errados que sobraram são apagados na mesma jogada |
| `mostrarSolucao` | Só com `fim.tipo = desistiu`: marca `viuSolucao` (some o "Tentar de novo" de [15]) |
| `pausar` / `continuar` | Acumula o tempo pelo relógio injetado (`ctx.agora`) |
| `marcarAjuda {errosNaHora}` | Ao começar a partida com "Na hora" e ao fechar a Config com "Na hora" escolhido (não a cada toque na opção) |
| `recomecar` | Volta às pistas, zera tempo e histórico (as ajudas continuam) |
| `desistir` | `fim = desistiu` |

**Vitória:** depois de qualquer jogada, grade cheia e sem conflito ⇒ `fim = resolvida` (com
solução única, é obrigatoriamente a solução). O teste prova a equivalência.

**Encaixe no contrato `RegrasOnline`:** `inicial()` não recebe parâmetros e não tem como saber o
puzzle. No Sudoku ela devolve um estado vazio que nunca é jogado: toda partida nasce de
`novaPartida(puzzle, origem, agora)` e entra em `criarPartidaLocal` pelo `retomar`, como um
save. `visao` devolve o próprio estado (não há segredo entre jogadores).

### 7.5 Save, preferências e estatísticas

- **Save** (`kit.save`): o LaGames guarda **um** save por jogo (`lagames:save:sudoku`), então
  as duas partidas vão dentro dele:

  ```ts
  interface SaveDoSudoku {
    v: 1;                                   // formato do save; outro número → descartar
    ativa: 'livre' | 'diario';              // a mais recente (o "Continuar" e o resumo)
    livre?: { estado: EstadoDoSudoku; tela: TelaSalva };
    diario?: { estado: EstadoDoSudoku; tela: TelaSalva };
  }
  interface TelaSalva { lapis: boolean; dicas: { degrau: 1 | 2 | 3; chave: string }[] }  // os passos que já tiveram dica (chaveDaDica), os 30 mais recentes
  ```

  - **Versões:** `v` é o formato do save; `estado.v`, o do estado; `estado.algoritmo`, o do
    gerador. Um `algoritmo` antigo **não** invalida a partida (pistas e solução estão no
    save, e as dicas rodam em qualquer puzzle válido). Um `v` desconhecido descarta, com o
    aviso de [1]. Se só um dos espaços for inválido, **descarta só ele**.
  - **Só um relógio corre:** ao trocar de partida, a outra recebe `pausar` antes. Ao reabrir
    o app com o tempo correndo, aplica `pausar` na `ativa` com o `salvoEm` do último save (o
    truque do Papelito); o tempo entre o último save e o fechamento se perde.
  - **Quando grava:** depois de cada ação aceita, **fora do toque** (no quadro seguinte,
    agrupando rajadas do pincel), e na hora em `visibilitychange: hidden`. O `localStorage` é
    síncrono: gravar dentro do `pointerdown` atrasaria o número aparecer.
  - **Tamanho:** ~10–20 KB por partida de 300 jogadas (cada jogada guarda a casa e os
    vizinhos que perderam anotação; um "preencher anotações" chega a ~1,5 KB). O desfazer é
    ilimitado na prática, com uma **trava de 2.000 jogadas** (as mais antigas saem): acima
    disso o save passaria de ~100 KB e o "≤ 5 ms" de 7.9 deixaria de valer.
  - **O ✕ do card no catálogo** ("Apagar a partida salva") apaga o save inteiro, ou seja, as
    duas partidas. É o comportamento do shell; aceitável, porque pede confirmação.
- **Preferências** (`lagames:sudoku:preferencias`): exatamente a tabela 6.10 do estudo, mais
  `veterano` (já viu o "Como jogar"), `ultimoNivel` e a lista dos avisos de primeira vez que
  já apareceram (os balões de [2], "Esse número veio impresso" etc.), para cada um aparecer uma
  vez só.
- **Estatísticas** (`lagames:sudoku:estatisticas`): por nível (resolvidas, sem ajuda, soma do
  tempo, melhor só sem ajudas) e por dia (os últimos ~400). **O registro do dia guarda o
  desfecho**, porque o cartão do dia depende dele: `feito` (tempo, ajudas, ordem das caixas,
  para o cartão "só para ver") ou `outraVez` (desistiu; e se viu a solução, que tira o "Tentar
  de novo"). Desistências **não** entram nas contas por nível nem aparecem em [16]. **Registro idempotente pelo `id` da
  partida:** StrictMode, recarregamento ou reabrir o cartão nunca contam a mesma vitória duas
  vezes.

### 7.6 Geração: Worker, estoque e plano B

```
 tela (fabrica.ts)                         gerador.worker.ts
 pedir(nivel) ──► estoque tem? ──sim──► entrega na hora, pede reposição ─┐
                      │ não                                                ▼
            postMessage {id, nivel, semente} ──────────────────► criarBusca(...).tentar() em laço
            [4] só aparece depois de 300 ms                        devolve {id, pistas, solucao, metricas, ms}
                      │ Worker não existe / deu erro / não respondeu ao "pronto?"
                      ▼
            plano B: a mesma busca NA TELA, uma tentativa por vez (MessageChannel ou setTimeout entre elas)
```

- **Criar o Worker no Vite:** `new Worker(new URL('./gerador.worker.ts', import.meta.url), {
  type: 'module' })`, escrito assim, literal, para o Vite achar. No build ele vira um arquivo
  próprio (`assets/gerador.worker-<hash>.js`, formato padrão `iife`, sem imports), que o
  `globPatterns` atual já põe no cache offline. Funciona igual dentro do pedaço `jogo` que só é
  baixado ao abrir o Sudoku.
- **Conversa com o Worker:** cada pedido tem um `id` (as respostas podem chegar fora de
  ordem). A fábrica manda **um pedido de reposição por vez**: assim um pedido urgente (o
  jogador escolheu um nível sem reserva) espera no máximo um puzzle na fila, ~0,5 s no pior
  caso (o pior medido no PC, ~80 ms, vezes 5 para o celular). O Worker roda cada pedido até o fim, sem interrupção: **Cancelar** em [4] só
  ignora a resposta, que vai para o estoque.
- **Quando desistir do Worker:** um erro (`error` ou `messageerror`; um arquivo que sumiu
  depois de um deploy chega assim, não como exceção) ou nenhuma resposta a um "pronto?"
  mandado ao criar, em 3 s. **Demora sozinha não é falha:** a busca no Worker continua (a
  linha "Está demorando" de [4] cobre isso), porque passar para a tela, que é mais lenta e
  trava o toque, só pioraria. Ao cair no plano B, o Worker é encerrado (`terminate`) para não
  haver duas buscas.
- **Teto de tentativas** (faz parte do `ALGORITMO`): cada busca tenta no máximo **2.000**
  sorteios (o pior caso medido foi 135). Se chegar ao teto, **continua com a mesma sequência
  de sorteios no nível de baixo**. É determinístico (todo celular chega ao teto no mesmo
  ponto), então vale também para o puzzle do dia; na prática nunca acontece. [4] "Não deu para
  criar o puzzle" fica só para o Worker e o plano B falharem por erro.
- **Plano B na tela:** uma tentativa leva ~1 a 5 ms no celular (estimado), então cabe entre
  dois quadros. `setTimeout(0)` encadeado espera no mínimo 4 ms a cada vez; com `MessageChannel`
  não espera. O motor já está na tela por causa das dicas: o plano B não custa código a mais.
- **Estoque** (`lagames:sudoku:estoque`, ~2 KB): a fábrica pede ao Worker os níveis que faltam,
  um puzzle por vez, começando pelo último nível jogado; **o puzzle de hoje também entra**,
  guardado com a data (o de ontem é jogado fora). Estoque de outro `algoritmo` é jogado fora.
  Ao ler, cada puzzle é conferido como um save (`pistas` coerentes com `solucao`; recontar as
  soluções custa < 2 ms).
- **Semente da partida livre:** `crypto.getRandomValues`, guardada no estado.
- **Ciclo de vida:** o Worker nasce ao abrir o jogo e morre ao sair. Motivo: depois de um
  deploy, o service worker novo apaga os arquivos antigos, e uma partida aberta na versão velha
  não conseguiria criar um Worker novo.
- **Sem banco embutido** (decisão do dono), a não ser que a medição no celular real decepcione
  (plano B do estudo 3.4).

### 7.7 Puzzle do dia

- **Data local** com `getFullYear / getMonth / getDate`. Nunca `toISOString` (UTC trocaria o dia
  às 21h no Brasil).
- **Semente:** `hash32('sudoku-diario:' + ALGORITMO + ':' + data)`, com `data` sempre no
  formato `AAAA-MM-DD` com zeros (`2026-01-05`). O `hash32` fica fixado no código (por exemplo
  FNV-1a de 32 bits sobre os códigos dos caracteres, só ASCII) e trocar o hash é trocar o
  `ALGORITMO`.
- **Nível do dia (aleatório, decisão do dono):** o primeiro sorteio do PRNG do dia escolhe o
  nível entre os 5 (chances iguais); só depois vem o resto da geração. Assim o nível não depende
  do dia da semana, nem de fuso, nem de horário de verão.
- **O mesmo puzzle em todo celular:** todo sorteio pelo PRNG com semente; nenhum limite de tempo
  influi (o teto de tentativas é contado em tentativas, não em tempo, e o que acontece nele é
  fixo: 7.6); só contas inteiras (`Math.imul`, `>>> 0`) e a divisão por 2³² do mulberry32, que
  dão o mesmo resultado em todo motor JS. **Proibido no `motor/`:** `Math.random`, `Date`,
  `sort` com comparador que empata de forma diferente conforme a ordem (o `sort` é estável
  desde 2019, mas o comparador tem de ser total) e qualquer coisa que dependa do tempo ou do
  aparelho.
- **Versionamento:** um deploy que muda o algoritmo muda os diários dali em diante; um diário em
  andamento não quebra, porque as pistas estão no save.
- **Prova de unicidade** como qualquer outro puzzle (o tropeço do Good Sudoku no lançamento).

### 7.8 Testes (Vitest, sem navegador)

| Arquivo | O que prova |
|---|---|
| `geometria` | 27 unidades de 9; todo mundo com 20 vizinhos; ida e volta texto ↔ grade |
| `solucoes` | Grade vazia ≥ 2; o puzzle de Inkala = 1 (e rápido); o da Wikipédia = 1; pistas em conflito = 0; um de 17 pistas = 1; só 7 números diferentes ≥ 2 |
| `tecnicas` | Um caso por técnica em que só ela avança, tirado do **nosso** gerador e congelado como texto (sem copiar exemplos de sites); a ordem por nível |
| `avaliador` | **Modo conferência:** a cada passo, nenhum número errado e nenhum candidato certo eliminado. 300 sementes no `npm test`, 5.000 com `SUDOKU_LONGO=1` |
| `gerador` | Determinismo; **simetria** (`pistas[i]` vazia ⇔ `pistas[80−i]` vazia); unicidade; nível avaliado = pedido; Fácil entre 36 e 40 pistas |
| `diario` | **Teste "foto"** com algumas datas (cobrindo os 5 níveis sorteados), com `ALGORITMO = 1` (se o teste quebrar sem o `ALGORITMO` ter subido, alguém mudou o puzzle do dia sem querer); a geração do dia roda com `Math.random` e `Date.now` trocados por funções que lançam erro; `dataLocal` às 23h59 e 00h01 (datas montadas com `new Date(a, m, d, h, min)`, que não dependem do fuso da máquina); o nível sorteado não muda com fuso nem horário de verão |
| `dicas` | Erro vem primeiro; o passo leva a uma colocação certa; em centenas de tabuleiros parciais corretos, a dica nunca trava nem coloca número errado; o plano B só onde esperado |
| `regras` | Cada ação com desfazer e refazer; anotações dos vizinhos voltam junto; pista imutável; esgotado recusado; vitória ⇔ cheia sem conflito ⇔ solução; tempo com pausa e "app morto"; `lerSave` recusa o inválido e descarta só o espaço estragado; `voltarAoCerto` seguido de um Desfazer devolve exatamente o tabuleiro anterior; `aplicarDica` com número errado ou eliminação do número certo é recusada; a trava de 2.000 jogadas; só um relógio corre entre os dois espaços |
| `consultas` | A tabela dos estados visuais, linha por linha; foco do número; o que uma jogada completou |
| `roteiro` | Conflito nunca celebra; "Nunca" nunca celebra nem toca `conflito`; "Na hora" não celebra unidade com erro; a jogada final não toca `unidade`/`digito`; desfazer não celebra; degrau da escada certo; no máximo 1 vibração por toque |
| `estatisticas` | Recorde só sem ajudas; registrar duas vezes conta uma |

- O motor deve ter **100% de cobertura** (medir pede `@vitest/coverage-v8`; decisão 12.20).
- **O deploy roda os testes:** o pacote do Sudoku deve somar menos de ~10 s; os longos só com a
  variável de ambiente.

### 7.9 Desempenho

| O quê | Meta (celular real) | Se estourar |
|---|---|---|
| Gerar no Worker (p99, nível mais caro) | ≤ 500 ms | O estoque esconde; média acima de 2 s → banco pequeno do nosso gerador (estudo 3.4) |
| Abrir uma partida com estoque | ≤ 100 ms até o tabuleiro | — |
| Tocar numa célula → destaques | ≤ 50 ms (ideal: 1 quadro) | `Celula` memoizada, estado visual pré-calculado |
| Colocar um número → som e escala | ≤ 100 ms | — |
| Calcular a dica | ≤ 50 ms na tela | Mover para o Worker (possível porque `aplicarDica` só confere o passo, 7.4) |
| Gravar o save | ≤ 5 ms, fora do toque | Já agrupado num quadro (7.5); se ainda estourar, baixar a trava do desfazer |
| Código do Sudoku (sem a fonte) | ≤ ~60 KB gzip | — |

- **810 anotações sem travar:** `Celula` recebe só valores simples (o inteiro da célula e um
  código de estado visual); estados em `data-*` com CSS; o cronômetro é um componente isolado.
- **Tela "Bancada" escondida** (`?bancada` no endereço; até a etapa 9 é também o que abre o
  jogo em construção no app publicado, ver o plano): roda no Worker 30 buscas por nível e mostra
  média, p90, p99 e máximo; mede a dica e o save; faz calibração antes e depois (o estudo viu o
  Windows rebaixar o processador). Assim o dono mede qualquer celular depois do deploy, sem
  ferramenta (decisão 12.21).

### 7.10 Ordem de construção

A versão em uso, com o deploy da etapa 4 e as mudanças no shell em cada etapa, está no plano
[../fase-4-sudoku.md](../fase-4-sudoku.md). Esta tabela é o resumo técnico.

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | **Motor base em TS:** geometria, aleatório, soluções, gerador | Testes passando; a mesma semente dá o mesmo puzzle do protótipo |
| 2 | **Avaliador com Passo:** ordem por nível, último que falta, XY-Chain ≤ 6 | Conferência em 5.000 puzzles sem falha (rodada longa); no máximo 2× o tempo do protótipo |
| 3 | **Níveis + diário** (nível do dia sorteado) e teste "foto" | Os 5 níveis saem para 500 sementes cada (rodada longa) |
| 4 | **Worker + fábrica + estoque + Bancada** → **medir num Android simples e num iPhone** | Números anotados neste doc; "sem banco" confirmado ou revisto |
| 5 | **Regras + consultas** | `regras.test` e `consultas.test` completos |
| 6 | **Tela jogável mínima:** tabuleiro, teclado, seleção, cruz e iguais, lápis, apagar, desfazer, pausa, "voltar", tokens básicos | Um Fácil inteiro jogado no celular, fechado no meio e retomado |
| 7 | **Foco e pincel, conflitos, "Mostrar erros", esgotados, vitória e cartão** | Os dois jeitos de jogar funcionam juntos |
| 8 | **Dicas em 3 degraus + textos + verificar + voltar ao certo** | Pedir dica em qualquer ponto de um Mestre sempre responde |
| 9 | **Config, estatísticas, puzzle do dia, abertura, escolha do nível**, ícone no catálogo, `kit.aoVoltar` fora da partida | Recorde só sem ajudas; o diário (e o nível sorteado) igual em 2 celulares |
| 10 | **Identidade completa:** fonte, temas, barra de status (`kit.corDaBarra`), sons, vibração, S1–S3, movimento reduzido | Checklist da seção 5 inteiro |
| 11 | **Acessibilidade e primeira vez:** grid ARIA, `aria-live`, Como jogar, simulador de daltonismo | Um Fácil resolvido com TalkBack |
| 12 | **Revisão de código e celular real** | Critérios abaixo |

### 7.11 Critérios de pronto

- Um puzzle de cada nível, do zero à vitória, num celular real, sem travar o toque.
- Fechar o app no meio e voltar com tudo igual: tempo pausado, desfazer funcionando.
- O mesmo puzzle do dia (e o mesmo nível sorteado) em 2 celulares diferentes.
- Bancada dentro das metas da seção 7.9 nos 2 celulares.
- Jogo funcionando em modo avião, inclusive a geração.
- Digitar 10 números o mais rápido possível: nenhum toque se perde, nenhum som embola.
- Completar uma linha e tocar outra célula na hora: a seleção muda com a onda ainda correndo.
- Com música tocando em outro app (iPhone e Android): os sons do Sudoku tocam por cima sem
  pausar a música; com a chave de silêncio do iPhone ligada, o Sudoku fica mudo.
- Num Android simples: ondas a 60 quadros e nenhuma vibração soando como zumbido.
- Com movimento reduzido no sistema: nada escala, desliza ou se espalha.
- Ouvir uma partida inteira de Fácil de olhos fechados: nada irrita, e o sino final soa como
  "fim", não como "acerto".
- `npm test` verde, motor com 100% de cobertura, Sudoku somando menos de 10 s nos testes.

### 7.12 Riscos técnicos

| Risco | Como evitar |
|---|---|
| **Desempenho no celular nunca medido** (só estimado: 4–5× mais lento que o PC) | Etapa 4 obrigatória antes da tela; Worker + estoque; plano B do estudo |
| **Diário diferente entre celulares** ou mudando depois de um deploy | Só PRNG com semente, sem limite de tempo, data local, `ALGORITMO` na semente, teste "foto" |
| **Avaliador com bug** (elimina o candidato certo) | Modo conferência em milhares de puzzles, sempre |
| **Dica que trava.** O estudo diz "sempre há passo por construção", mas isso só vale para o puzzle inicial: num tabuleiro parcial alguns padrões somem | Teste de propriedade em tabuleiros parciais; plano B `revelar`; medir a frequência |
| **Anotações do jogador × candidatos da dica** | A dica sempre termina numa colocação; as eliminações aparecem só como o "porquê" |
| **Worker depois de um deploy** | Criado ao abrir o jogo (o app só recarrega depois que a pessoa sai do jogo: `src/core/atualizacao.ts`); o arquivo sumido chega como evento `error`, não como exceção, e leva ao plano B na tela |
| **Gravar o save no meio do toque** (`localStorage` é síncrono) | Gravar no quadro seguinte, agrupando; trava de 2.000 jogadas no desfazer (7.5) |
| **Dica pesada dentro das regras** | `aplicarDica` traz o passo e as regras só conferem (7.4) |
| **Tipos do Worker no TypeScript** (libs `DOM` e `WebWorker` brigam) | `self` tipado à mão na casca fina |
| **Segurar × tocar** (menu de toque longo e lupa no iPhone) | Pointer capture, cancelar se o dedo andar, `-webkit-touch-callout: none` |
| **"Na hora" ligado no meio escapando do recorde** | `marcarAjuda` ao começar e ao fechar a Config com "Na hora" escolhido |
| **Contagem dupla nas estatísticas** | Registro idempotente pelo `id` |
| **Testes lentos atrasando o deploy** | Rodada curta por padrão, longa com variável |
| **`light-dark()` em aparelho antigo** | Decisão 12.19 |
| **Android pausando a música de outro app** (a sessão `ambient` resolve só o iPhone) | Conferir no Android na etapa 10 |

---

## 8. Ritmo da partida

```
Abertura → (Nível → tabuleiro na hora, vindo da reserva)
   → [ pensar → colocar/anotar (S1) → unidade ou número completo (S2) ] × ~50 jogadas
   → Folha concluída (S3) → cartão → Próximo
```

- **A partida é uma longa calma com pequenos picos.** O S1 é quase só som de lápis; o S2 aparece
  ~30 vezes e sobe pela escada da folha; o S3 é uma vez só.
- **Duração por nível** (a calibrar jogando): Fácil 5–10 min, Médio 10–20, Difícil 15–30,
  Especialista 25–45, Mestre 30–60.
- **Parar e voltar a qualquer hora:** pausa automática, save a cada jogada, dois espaços (livre e
  do dia).

---

## 9. Ajudas e recorde

O cartão final lista as ajudas, sem punir. O **melhor tempo** de cada nível conta só partidas
sem nenhuma delas (estudo 6.10).

| Conta como ajuda | Não conta |
|---|---|
| Qualquer degrau de dica | Destaques de linha, coluna, caixa e iguais |
| Verificar agora (decisão 12.8) | Foco do número e pincel |
| Preencher anotações | Desfazer, refazer, apagar |
| "Mostrar erros: Na hora", em qualquer momento da partida | Bloqueio do número esgotado |
| | Recomeçar (zera o tempo; a marca de ajuda que já existia continua) |

---

## 10. O "voltar" do celular e os estados vazios

| Onde | O "voltar" faz |
|---|---|
| [1] Abertura | Sai para o catálogo (padrão do LaGames) |
| [2] Como jogar | O mesmo que Pular |
| [3] Nível · [16] Estatísticas · [13] Config (vinda da abertura) | Volta para [1] (decisão 12.17) |
| [4] Preparando | Cancela e volta para [3] |
| [5] Partida | Fecha a camada de cima: diálogo → folha de ajuda → faixa de [10] → pincel. Sem nada aberto, abre a pausa |
| [11] Pausa | Sai para o catálogo, com a partida salva |
| [13] Config · [2] (vindos da pausa) | Volta para a pausa |
| [12] Confirmação | O mesmo que o botão seguro |
| [14] Vitória · [15] Desistência | Volta para [1] |

**Limite do Chrome:** a captura só é recolocada no próximo toque. Dois "voltar" seguidos sem
tocar sempre saem do jogo, mas a partida está sempre salva.

| Situação | Onde | O que aparece |
|---|---|---|
| Nunca jogou | [1], [3], [16] | Sem Continuar; Fácil com "Comece por aqui"; "Nenhum puzzle resolvido ainda" |
| Nível nunca resolvido | [3], [16] | Tempo estimado; "Ainda não resolvido" |
| Save inválido | [1] | "Não deu para continuar a partida anterior." |
| Armazenamento cheio ou bloqueado | qualquer | O jogo continua sem salvar; uma linha na pausa |
| Preparo demorando | [4] | Depois de 6 s: aviso + Escolher outro nível |
| Gerador falhou | [4] | "Não deu para criar o puzzle." + Tentar de novo / Voltar |
| Tecla de pista / esgotada | [5] | Nada + som `bloqueado` + aviso pequeno na primeira vez |
| Anotar em casa com número | [6] | "Apague o número para anotar." |
| Dica sem passo | [8] | Plano B honesto (revelar com explicação) |
| Grade cheia com erro | [10] | Faixa conforme o modo de erros |
| Puzzle do dia já feito (ou "ficou para outra vez") | [1], [17] | Cartão do dia com o desfecho; o principal da abertura volta a ser Novo jogo |
| App fechado durante a folha concluída | [1] | A vitória já contou (gravada no t = 0); nada para continuar |
| Celular deitado no navegador (v1) | [5] | Pausa com "Vire o celular em pé para jogar" ([19]) |

---

## 11. Revisão do design

O design foi feito em 5 frentes independentes (identidade, telas, sons e efeitos, logo,
técnica), cada uma partindo do estudo, e depois cruzado. As frentes não se contradisseram em
nenhuma decisão do dono; os choques foram de detalhe, resolvidos assim:

| Choque entre frentes | Ficou |
|---|---|
| Topo com "≡ menu" e "‖ pausa" (identidade, estudo 6.6) × um botão só (telas) | **Um botão só (‖)**, que é pausa e menu; Verificar e Preencher foram para a folha da Dica |
| Tecla esgotada com ✓ (identidade, telas, estudo 7.2) × sem ✓ (sons, estudo 6.5) | **Sem ✓** (o ✓ sugere "certo"); confirmado pelo dono na decisão 12.6 |
| Celebrações no modo "Nunca": sempre que enche (telas) × nunca (sons) | **Nunca celebra no meio** (não mente nem entrega); confirmado pelo dono na decisão 12.7 |
| Pausa como folha pautada em branco (telas) × capa do caderno na cor do nível (identidade) | **Capa do caderno**: dá cor e lugar à capa do nível |
| Final: onda de canto a canto + cartão (telas) × "Folha concluída" saindo da casa jogada, caneta virando tinta e visto (sons) | **Folha concluída**, com o cartão das telas e a fita e o "Resolvido!" da identidade |
| Troca de destaque em 0 ms (identidade) × borda na hora e fundos em 80 ms (sons) | **Borda na hora, fundos em 80 ms** (dentro dos ≤ 100 ms do estudo). Os tempos de movimento de `caderno-tokens.css` (onda 350, pulso 300, final 1000) são substituídos pelos da seção 5 |
| Ícone da dica: estrela (telas) × lâmpada (identidade) | **Lâmpada**, com rótulo |
| Lápis ligado fora do estado (técnica) × sobrevive ao save (telas) | Fora das regras e do desfazer, mas **salvo num campo à parte** |
| Motor de som: extrair para `src/core/` agora (sons) × copiar e extrair depois (técnica) | **Copiar agora**, para não mexer no Papelito pronto (decisão 12.16) |
| Grade cheia com erro: faixa só no "Nunca" (sons) × faixa nos 3 modos (telas) | **Nos 3 modos**, com o texto de cada um |
| Desistências guardadas nas estatísticas (técnica) × nunca mostradas (telas) | **Não guardar** o que não se mostra: nenhuma contagem de desistências por nível. A exceção é o registro do dia, que precisa saber se o de hoje "ficou para outra vez" para o cartão de [17] (7.5) |

**Ajustes feitos no estudo** junto com este design: o status no topo aponta para cá; foi apagado
um resto da tabela antiga da Config que tinha ficado colado depois da 6.10 (listava "Limpar
anotações" e "Contagem nas teclas" como opções, contra a decisão do dono); e o caminho do
protótipo passou a ser `prototipos/sudoku/` (antes apontava para a pasta temporária).

**Diferenças no estudo que este design resolve sem mudar decisão:**
- **Recorde:** a decisão 9 do estudo cita só dica e preencher anotações; a seção 6.10 inclui
  também "Na hora". O design segue a 6.10 ("recorde só sem ajudas").
- **"Verificar agora"** aparece no estudo (5, 6.4, decisão 5), mas não no layout (6.6) nem na
  regra do recorde. O design o põe na folha da Dica e propõe que conte como ajuda (12.8).
- **Tamanho da célula:** o estudo diz 38–46 px; o cálculo da grade dá 36–44 px (360 a 430 px de
  largura). Os números do design são os calculados.

**Revisão de usabilidade (lente de quem joga todo dia no celular).** Corrigido no texto:
- **Recorde perdido por um toque sem querer:** a Dica fica colada no Lápis, logo acima do
  teclado. Antes da primeira ajuda da partida, a folha abre "fechada" e só conta o que for
  escolhido nela ([8]). Pelo mesmo motivo, tocar em "Na hora" na Config só para ler a frase não
  marca a partida: a marca entra ao sair da Config com a opção ainda escolhida ([9], [13]).
- **Recados sem lugar em tela baixa:** faixa do pincel, Refazer, balões de primeira vez e avisos
  curtos disputavam o "respiro", que some primeiro. Agora têm a **linha de recado** fixa ([5]),
  que nunca cobre o tabuleiro e não faz o teclado pular. O Refazer não divide a coluna do
  Desfazer (toques seguidos no Desfazer cairiam nele).
- **Tecla esgotada × "tecla igual apaga" e × pincel:** regra única, "tecla apagada nunca muda o
  tabuleiro"; para tirar um dos 9, usa-se o Apagar, e o aviso de primeira vez ensina isso.
  A alternativa, não escolhida (o dono seguiu a recomendação), era deixar a tecla apagada (e o
  pincel esgotado) **tirar** o próprio número.
- **Toque repetido** na mesma tecla em menos de 250 ms não apaga o número recém-posto ([5]).
- **Estados que faltavam:** Como jogar quando a primeira partida é a do dia ([2]); o do dia
  demorando a gerar não oferece "outro nível" ([4]); a vitória conta no instante da última
  jogada, mesmo se o app fechar na celebração ([14]); o registro do dia guarda o desfecho
  (feito ou "ficou para outra vez"), que o cartão de [17] precisa (7.5); celular deitado no
  navegador na v1 ([19]); tocar numa casa fecha a faixa de [10]; o que acontece com a seleção
  ao segurar uma tecla e ao sair do pincel ([7]).
- **Contrastes recalculados:** batem os da paleta (16,4 / 13,9; 4,65; 4,59; 4,09; capas 5,8 a
  10,3; papel × shell 1,03). Dois estavam errados e foram corrigidos: o risco de erro é ≥ 4,6
  (não 5,4), porque pode cair na casa selecionada; e a onda deixa os números em ≥ 4,7 (não 5,1)
  nos fundos onde ela realmente passa (2.5, 5.3).

**Ficaram de fora, de propósito:** letra de mão nos números do jogador (1/7 e 4/9 confundem);
textura dentro do tabuleiro; confete, música, tremor e qualquer animação em loop; ✓ na tecla
esgotada; som na seleção e nos menus; contador de quantos faltam (decisão do dono); um "som
mesmo no silencioso" (Config enxuta); celular deitado e tablet na v1.

**Fontes da pesquisa:** as do estudo (seção 10 do [sudoku-estudo.md](sudoku-estudo.md)). Os
contrastes e a simulação de daltonismo foram calculados por script (fórmula WCAG 2.x e Machado
2009) e conferidos na [amostra](../../prototipos/sudoku/caderno-amostra.html).

---

## 12. Decisões do dono

✅ **Todas decididas pelo dono:** a 2 virou "aleatório"; as outras seguem a recomendação. As decisões do estudo continuam
valendo e não estão repetidas aqui.

**Experiência de jogo**

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Qual logo?** | **Proposta 1, "Casa azul"**, com o tremor de mão nas linhas grossas e a variante lousa para o escuro (2.1) |
| 2 | **Nível do puzzle do dia:** fixo ou subindo na semana? | ✅ **Decidido pelo dono: aleatório**, sorteado pela semente da data (o mesmo em todos os celulares) |
| 3 | **Duas partidas no mesmo save** (uma livre e uma do dia), para jogar o do dia sem perder o Médio pela metade? O "Continuar" leva à mais recente | **Sim** |
| 4 | **Pista em conflito fica vermelha?** O estudo diz "os dois números em vermelho" | **Não:** as duas casas ganham triângulo e fundo rosado, mas só o número do jogador fica vermelho. A pista não pode ser mudada, e o vermelho nela confunde sobre qual corrigir |
| 5 | **Linhas finas a ~2:1** (abaixo dos 3:1 da WCAG), para a caixa continuar mandando na hierarquia? | **Sim**, como todos os apps de referência; as linhas das caixas ficam em 7 a 14:1 |
| 6 | **Tecla esgotada sem ✓** (só apagada e bloqueada)? O estudo fala nos dois | **Sem ✓**: com "Só conflitos" os 9 podem estar sem conflito e mesmo assim errados |
| 7 | **Com "Mostrar erros: Nunca", celebrar linha e número completos?** | **Não no meio da partida** (a falta da onda denunciaria um conflito). Alternativa: celebrar sempre que encher, querendo dizer "completa" e não "certa" |
| 8 | **"Verificar agora" conta como ajuda**, mesmo quando responde "tudo certo"? | **Sim**: até o "tudo certo" dá informação |
| 9 | **Tocar uma tecla sem casa selecionada liga o pincel?** | **Sim**: os dois jeitos de jogar funcionam desde o primeiro toque. Alternativa: não fazer nada e avisar "toque numa casa primeiro" |
| 10 | **Refazer** como botão que aparece só logo depois de desfazer? | **Sim**. Alternativa: Refazer fora da v1 |
| 11 | **Recomeçar zera o tempo e ainda vale para o recorde?** (as ajudas já usadas continuam valendo) | **Sim**: o risco de alguém refazer de memória é pequeno |
| 12 | **Tela acesa durante a partida** (Wake Lock), menos na pausa? | **Sim** |
| 13 | **O tempo aparece no cartão de vitória mesmo com o cronômetro escondido?** | **Sim**: esconder era para não ter pressa durante o jogo |
| 14 | **Detalhes da dica:** avisar quando uma anotação esconde o número certo, e o plano B "revelar com texto honesto" quando as técnicas não acharem passo | **Sim aos dois** |
| 15 | **Som no iPhone:** sessão `ambient` (toca junto com a música do usuário e obedece à chave de silêncio), diferente do Papelito, que toca no silencioso e pausa a música | **Sim**: jogo calmo e solo, muitas vezes com música. Por isso a Config não tem "som mesmo no silencioso" |

**Técnicas (para o plano de construção)**

| # | Pergunta | Recomendação |
|---|---|---|
| 16 | **Motor de som:** extrair agora a parte comum do Papelito para `src/core/som/` ou copiar o mínimo para o Sudoku? | **Copiar agora** e extrair quando um terceiro jogo precisar: não mexe no Papelito, que já foi testado no iPhone |
| 17 | **"Voltar" fora da partida.** A tabela da seção 10 faz o "voltar" de Nível, Config, Estatísticas, Como jogar, Preparando, Vitória e Desistência ir para outra tela do jogo, e não sair. Tudo isso exige usar `kit.aoVoltar` fora da partida (o código permite; o comentário em `src/core/jogo.ts` diz "Use só durante a partida") | **Usar em todas as telas menos a abertura, e atualizar o comentário do kit.** Alternativa: nessas telas o "voltar" sai do jogo |
| 18 | **Barra de status no tema claro:** como trocar o `theme-color`? | **Um serviço pequeno do kit** (por exemplo `kit.corDaBarra(cor)`, que devolve a cor ao sair), em vez de o jogo mexer no DOM |
| 19 | **`light-dark()`** exige iOS 17.5+ e Chrome 123+. Suportar aparelhos mais velhos? | **Usar `light-dark()`** se o público já está nessas versões; senão, os tokens viram dois blocos (claro e escuro). Conferir antes da etapa 10 |
| 20 | **Cobertura de 100% no motor** pede a dependência de desenvolvimento `@vitest/coverage-v8` | **Adicionar**, só para desenvolvimento |
| 21 | **Tela "Bancada" (`?bancada`)** no app publicado, para medir qualquer celular | **Sim**, escondida: é o jeito de o dono medir sem ferramenta |
| 22 | **Atkinson Hyperlegible Next também na interface** (uma família só), com a Nunito de reserva; e a Shantell Sans (do Papelito) só no "Resolvido!" | **Sim**, se as anotações de 10 px ficarem legíveis num celular de 360 px no teste de mão |

**Para conferir no teste de mão** (não precisa decidir agora): anel + negrito + fundo nos
números iguais num tabuleiro cheio (se pesar, tirar o anel); toques errados nas teclas de 35 px
num celular de 360 px; as cores das capas num aparelho real; todos os sons, de ouvido.
