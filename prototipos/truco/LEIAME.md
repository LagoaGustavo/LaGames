# Truco: protótipos de design

Estes arquivos ficam fora do app (nada em `src/`). Servem para ver e testar a identidade "Boteco" e a mesa antes do código.

| Arquivo | O que é |
|---|---|
| `mesa.html` | **Protótipo da mesa de duplas** num celular em pé (360×780). Abre direto no navegador, sem build e sem CDN. Usa `identidade-tokens.css` desta pasta e as fontes do projeto em `node_modules` (se elas faltarem, usa a fonte do sistema). |
| `mesa.svg` | Imagem estática da mesa para o documento de design. Gerada pelo `gerar-mesa-svg.mjs`. |
| `gerar-mesa-svg.mjs` | Monta o `mesa.svg` com as **mesmas funções de desenho** do `mesa.html` (bloco `<script id="desenho">`). Rodar: `node prototipos/truco/gerar-mesa-svg.mjs`. |
| `identidade-tokens.css` | Tokens da identidade (cores, tamanhos, movimento), cada número com a seção do design de onde vem. |
| `logos-comparar.html`, `gerar-logos.py` | As 3 propostas de logo, lado a lado, e o script que gera os SVGs. |
| `cartas.html` (+ `cartas.tsx`, `cartas.css`) | **Conferência das cartas e da identidade** (Fase 5, etapa 4). Diferente dos outros, usa os componentes de verdade de `src/games/truco/`. No alto, as **Manilhas** nos dois estilos do jogo (Naipe vivo, o padrão, e Carta rara, a opção da Config, baixada só quando escolhida): uma mão de demonstração com "Segure para ver" (PA completo, curto ao reabrir, "Nova mão"; na Carta rara, o reflexo segue o dedo), as 4 lado a lado com "Revelar as 4", as 4 paradas na mesa (64 px, anel azul e laranja com o filete de tinta) e sem PA (parceiro e espectador), feltro ou madeira, movimento reduzido simulado, celular de 360 ou 320 px. Embaixo, nas duas mesas: as 40 faces (na mão e na mesa), os 2 versos, índices a 48 px, os gritos com as letras desenhadas e a tinta falhada, o selo com os olhos e o logo Carimbo. Só abre pelo Vite: `npx vite` e `/prototipos/truco/cartas.html`. |
| `manilhas/` | **As 2 direções escolhidas para o "PA!" das manilhas ao abrir a mão** (design 2.6 e 9.2, 21/12/2026): `naipe-vivo.html` (+ `.tsx`, `.css`), o **padrão**, em que cada manilha ganha vida com o elemento do próprio naipe; e `carta-rara.html` (+ `.tsx`, `.css`), a **opção da Config**, em que a manilha salta e assenta com uma moldura de metal que sobe de raridade, com o **zap sem fogo**. `index.html` reúne as duas, uma de cada vez, com botões para trocar. A 3ª direção, **Escada de energia**, foi descartada pelo dono e saiu da pasta. Em `capturas/`: as dos protótipos (`1-naipe-vivo-*`, `3-carta-rara-*`, numeradas como na escolha) e as do jogo de verdade (`jogo-*`: o zap e as 4 em cada estilo, e `jogo-mesa-64px.png` com os 2 estilos na mesa, em feltro e madeira, com visão normal, deuteranopia e protanopia). Os protótipos foram a base; o código que vale está em `src/games/truco/manilhas/` e `src/games/truco/componentes/manilhas/`, conferido na seção "Manilhas" do `cartas.html`. Só abre pelo Vite: `/prototipos/truco/manilhas/index.html`. |

## Como abrir

- Direto do disco: dois cliques em `mesa.html`.
- Pelo Vite (o mesmo jeito do `logos-comparar.html`): `npx vite` e abrir `/prototipos/truco/mesa.html`.
- No celular, a tela ocupa tudo. No computador, aparece a moldura do celular com um painel de controles ao lado.

## O que dá para testar no `mesa.html`

Você é a Ana (dupla azul, embaixo). Os outros três jogam sozinhos só para a mesa andar.

1. **Segurar para ver:** segure a área das cartas e elas viram de frente, num leque sobreposto (1,1×) que nunca sobe acima das cartas da mesa. Ao soltar, voltam a ficar de costas. O gesto não começa nos 28 px de cada lateral, onde fica o "voltar" do sistema.
2. **Jogar:** segurando, deslize para os lados para escolher a carta e suba com ela até a mesa. Fora da sua vez, a carta volta e aparece "Ainda não é sua vez."
3. **TRUCO!:** é um toque firme (0,15 s por padrão, como na decisão 11 da 2ª rodada); Enter, Espaço ou o leitor de tela também gritam. O botão some quando o pedido já não muda nada (placar da dupla + valor ≥ 12). O anel enche, o carimbo bate em todos e a mesa treme. Depois os adversários aceitam sozinhos e o valor da mão passa a "Vale 3" na cor de quem pediu. No painel dá para comparar com 0,25 s e 0,4 s.
4. **Arremesso:** toque num jogador e escolha tomate, ovo, flor, chinelo ou beijo. O objeto cruza a mesa **por baixo das cartas** e acerta o avatar. Há 3 s de espera entre um arremesso e outro, e um botão para tirar o som.
5. **Reação 😀:** mostra uma carinha sem alvo, que sobe e some.
6. **Manilhas (versão antiga):** aqui elas ainda têm o brilho parado que crescia com a força (ouros de leve, espadas com reflexo, copas pulsando, zap pegando fogo em vermelho, mostarda e creme). O dono trocou esse brilho pelo "PA!" ao abrir a mão, em dois estilos (pasta `manilhas/` e a seção "Manilhas" do `cartas.html`); este protótipo não foi atualizado. Continua valendo: na mão, a faixa com o apelido; na mesa, o efeito fica dentro da carta e o anel da dupla tem um filete de tinta por fora.
7. **Vira:** toque nela para ver quais são as manilhas e a ordem entre elas.
8. **Estilo de mesa:** no painel, "Mesa: feltro verde / madeira". O feltro verde (com borda de madeira) é o padrão; a madeira é a outra opção. A troca muda de uma vez a mesa, o verso das cartas (vinho no feltro, azulejo na madeira) e a lousa (grafite no feltro, verde com moldura clara na madeira). No jogo isso fica na Config de cada um.
9. **Quem assiste:** o selo "1 assistindo" fica sempre no canto de cima à direita da mesa; tocar nele mostra o nome (Edu). Quem assiste vê as mãos de todos, por isso o selo nunca some.

O placar é uma lousa com a cor de cada dupla, a forma (● azul, ◆ laranja), o número e riscos de giz. A sua dupla fica sempre à esquerda. Na mesa, a carta jogada ganha um anel de 4 px na cor da dupla, **por fora** da carta. Contrastes das cores de dupla nas duas mesas: design 2.5.

## Fora do protótipo (de propósito)

- O painel de resposta ao truco (ACEITO, CORRO, SEIS!), a subida até o DOZE e a carta coberta.
- A mão de onze e a mão de ferro. Quando o placar chega a 11, a demonstração volta para 7 × 4.
- A queda de um jogador ("Esperando D"), a tela do espectador (aqui só o selo), o menu e a Config.
- O jogo em si, que no app é decidido pelo servidor. Aqui as regras da vaza e da mão (empates, o "melou", incluídos) são só uma simulação local.
- Os índices das cartas e os carimbos menores (ACEITO!) estão em Nunito. No jogo eles serão desenhados em SVG (design 2.6 e 2.7). O carimbo TRUCO! já usa as letras do logo.
- As figuras (garçom, sambista e dono do bar) são rascunhos simples, só para mostrar a ideia.
