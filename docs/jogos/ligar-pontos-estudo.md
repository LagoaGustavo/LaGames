# Jogo de ligar pontos — Estudo antes do design

> **O que é este documento:** o que precisamos saber antes de desenhar e codar um jogo de ligar
> pares da mesma cor sem cruzar os caminhos e preenchendo todas as casas: o gênero, o que não
> copiar, como gerar fases, como medir a dificuldade, toque, daltonismo, identidade e encaixe no
> LaGames. Termina com as **decisões do dono** (seção 11).
>
> Base: 5 pesquisas (gênero, nomes, geração, interface, encaixe no código), cada uma conferida
> por um segundo revisor que tentou refutá-la, e **1 protótipo** nosso com números medidos, em
> [prototipos/ligar-pontos/](../../prototipos/ligar-pontos/LEIAME.md).
>
> **Como ler:** link ao lado = a fonte afirma. **(medido)** = rodamos no protótipo, no PC.
> **(dedução)** = conclusão nossa, sem fonte. Nada foi medido em celular real ainda.
>
> **Revisado em 22/12/2026** em 3 frentes (números, fontes e leitura do dono), com as correções já no texto.
>
> Status: ✅ **decidido pelo dono em 22/12/2026:** o nome é **Connect**; todo o resto segue as recomendações.
> O design está em [connect-design.md](connect-design.md). Onde este estudo diz "Caquinho", leia-se só o tema visual (piso de cacos).

---

## 1. Resumo em 10 linhas

1. **O jogo:** ligar cada par de peças iguais com um caminho, sem cruzar e sem deixar casa vazia.
   Um celular, um jogador, **100% offline**.
2. **As regras são livres; a cara do Flow não é.** O gênero existe desde 1897. Nome, visual, sons,
   textos e fases serão nossos (seção 3).
3. **Fases geradas no próprio celular, na hora,** com um motor nosso, sem biblioteca.
4. **Toda fase tem uma solução só, e ela sai por raciocínio.** Nenhuma exige chute.
5. **A dificuldade é quantos passos é preciso imaginar à frente,** não o tamanho do tabuleiro.
6. **5 tamanhos (5×5 a 9×9) e 4 níveis,** escolhidos separadamente. As 18 combinações
   oferecidas saem em até ~77 ms em média no PC; o pior caso visto foi 521 ms (medido).
7. **Desafio do dia** igual em todos os celulares, sem servidor, pela data. Jogo livre sem limite.
8. **Cada cor tem o seu símbolo, sempre visível.** Não há "modo daltônico" escondido.
9. **Identidade recomendada: "Caquinho",** o piso brasileiro de cacos de cerâmica. Preencher tudo
   passa a fazer sentido: ninguém deixa buraco no chão.
10. **Ao completar, o piso fica pronto:** o rejunte corre entre os cacos e um brilho de esmalte
    atravessa o tabuleiro.

---

## 2. As regras e o vocabulário

1. Cada peça tem **um par** igual. Ligue os dois com um caminho.
2. O caminho anda **para os lados, para cima e para baixo**, nunca na diagonal.
3. Dois caminhos **não se cruzam** nem dividem uma casa.
4. **Todas as casas** têm de ficar preenchidas.

| Termo | O que é |
|---|---|
| **Casa** | Um quadradinho do tabuleiro |
| **Peça** | Cada uma das duas pontas de uma cor, com o seu símbolo |
| **Par** | As duas peças iguais. Um 7×7 tem 5 a 7 pares |
| **Caminho** | As casas que ligam (ou começam a ligar) um par |
| **Solução única** | Só existe um jeito de completar o tabuleiro. É o que permite resolver só por lógica |
| **Passo imaginado** | Um trecho de caminho que a pessoa supõe na cabeça para descobrir se dá errado |
| **Semente** | Número que fixa os sorteios: mesma semente, mesma fase, em qualquer aparelho |
| **ms, px** | ms = milésimo de segundo. px = medida de tela: 37 px dá uns 6 mm no celular |

**"Preencher tudo" precisa estar escrito na tela.** As regras da Nikoli, a editora que popularizou
o gênero no Japão, não citam essa exigência ([Nikoli](https://www.nikoli.co.jp/en/puzzles/numberlink/)),
então há quem conheça o jogo sem ela. E dá para ligar todos os pares e sobrar buraco: isso é
possível em boa parte das nossas fases (seção 4.4). Por isso a tela mostra quantas casas faltam.

---

## 3. O gênero, e o que não vamos copiar

### 3.1 De onde vem

| Quando | O quê |
|---|---|
| 1897 | Sam Loyd publica um quebra-cabeça de ligar casas a portões sem cruzar ([artigo](https://ar5iv.labs.arxiv.org/html/1410.5845)) |
| 1917 | Dudeney publica outro do mesmo tipo ([Wikipedia](https://en.wikipedia.org/wiki/Numberlink)) |
| Século 20 | A Nikoli populariza no Japão como Arukone e Numberlink ([Wikipedia](https://en.wikipedia.org/wiki/Numberlink)) |
| 2012 | O Flow Free, da Big Duck Games, populariza a versão com cores que exige preencher tudo ([Wikipedia](https://en.wikipedia.org/wiki/Flow_Free), [artigo](https://ar5iv.labs.arxiv.org/html/1410.5845)) |

### 3.2 O que é livre e o que é deles

A lei brasileira deixa **regras de jogos** fora do direito autoral, mas protege desenhos, músicas,
textos e programas ([Lei 9.610, arts. 7 e 8](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)).
Nos EUA, um clone de Tetris perdeu mesmo com as regras livres, por copiar a aparência do conjunto
([Tetris v. Xio](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.)).
Isto é pesquisa, não parecer de advogado.

| Do gênero (podemos usar) | Do Flow (não vamos usar) |
|---|---|
| Pares iguais, caminho em ângulo reto, não cruzar, preencher tudo | O nome, "flow", "fluxo", "cano" e palavras parecidas |
| Cores e símbolos no lugar de números | A metáfora de cano que quebra ao cruzar |
| Tabuleiros quadrados de vários tamanhos | Estrela por "perfeito" com o mínimo de jogadas |
| Desafio diário e jogo livre | Nomes e divisão dos pacotes; pontes, bordas ligadas e hexágonos |
| Desfazer, dica, cortar um caminho ao passar por cima | Bolinhas brilhantes e traço de cano sobre fundo preto com grade fina |

A última linha da direita vem de memória: ninguém da pesquisa viu as telas dele. **No design,
vamos olhar as imagens da loja só para montar a lista de semelhanças a evitar.**

### 3.3 O que os jogadores dizem

As lojas mostram poucas avaliações por página, então isto é pista, não estatística.

| Queixa ou elogio | O que fazemos |
|---|---|
| Anúncios demais, inclusive cortando a música da pessoa ([agregador](https://gamebrain.co/game/flow-free)) | Sem anúncio; o som convive com a música do celular |
| A dica depende de anúncio e não funciona sem internet ([App Store](https://apps.apple.com/gb/app/flow-free/id526641427)) | Dica grátis e offline |
| Tabuleiros pequenos fáceis demais ([App Store](https://apps.apple.com/us/app/flow-free/id526641427)) | Tamanho e dificuldade separados; começa no nível que quiser |
| Traço que não acompanha o dedo (uma avaliação, de 2020: [App Store](https://apps.apple.com/au/app/id526641427)) | É a prioridade técnica da tela (seção 6) |
| Gostam de regra simples e partida curta ([App Store](https://apps.apple.com/us/app/flow-free/id526641427)), e de jogar offline ([App Store](https://apps.apple.com/gb/app/flow-free/id526641427)) | É o que já queremos |

---

## 4. Como gerar as fases

### 4.1 O caminho escolhido

```
1. Cobrir o tabuleiro com caminhos → 2. Guardar só as pontas → 3. O cérebro resolve → 4. Aceitar ou sortear outra
```

1. **Cobrir.** Cada casa começa como um caminho sozinho. O gerador junta vizinhas em ordem
   sorteada até sobrar o número certo de caminhos, todos com 3 casas ou mais. Recusa juntar
   quando o caminho encostaria nele mesmo. Se sobram caminhos demais ou curtos, passa casas da ponta
   de um para o vizinho e tenta de novo; se não der, começa outro.
2. **Guardar só as pontas.** Elas são a fase. Como partimos de um tabuleiro pronto, **sempre existe
   solução**.
3. **O cérebro resolve** só por dedução. Se ele chega ao fim, a solução é única: cada passo dele
   vale para qualquer solução possível.
4. **Aceitar** se o nível é o pedido. Se não, sorteia outra.

**Como conferimos (medido):** um segundo programa conta todas as soluções possíveis de uma fase. Ele
bateu com a força bruta em 400 tabuleiros pequenos. Depois, das 1.061 fases que o cérebro fechou em
1.500 avaliadas, **todas** tinham uma solução só, igual à do gerador.

### 4.2 Dois caminhos que testamos e descartamos

| Ideia | O que aconteceu (medido) |
|---|---|
| Fazer um caminho único pelo tabuleiro e cortar em pedaços | Poucas fases com solução única: até 20% no 5×5, 7% no 6×6, 1,5% no 7×7 e nenhuma do 8×8 em diante |
| Pegar uma fase ambígua e ir consertando | Funciona, mas é lento: no 8×8 com 8 pares, metade das fases levou mais de 0,5 s, e a pior, ~2 s |

Também não vamos usar código pronto. O gerador mais citado tem uma licença que obrigaria
a abrir o nosso código nos mesmos termos ([Ahle](https://github.com/thomasahle/numberlink)), e o
resolvedor mais citado proíbe uso comercial ([Zucker](https://raw.githubusercontent.com/mzucker/flow_solver/master/LICENSE)). O nosso foi
escrito do zero.

### 4.3 Quanto demora

Tempo no PC até achar uma fase do nível pedido (80 fases por nível em cada
tamanho até o 9×9; 41 a 54 por nível no 10×10):

| Tamanho | Pares | Média, do Fácil ao Mestre | Pior caso visto |
|---|---|---|---|
| 5×5 | 4 a 5 | 0,3 a 80 ms (os níveis oferecidos: até 1 ms) | 403 ms (5 ms) |
| 6×6 | 4 a 6 | 0,7 a 15 ms | 64 ms |
| 7×7 | 5 a 7 | 2,4 a 26 ms | 139 ms |
| 8×8 | 7 a 9 | 5 a 43 ms | 162 ms |
| 9×9 | 9 a 10 | 33 a 77 ms | 521 ms |
| 10×10 | 10 a 12 | 203 a 282 ms | 1.373 ms |

**No celular ainda não medimos.** Se ele for 5 vezes mais lento (a mesma suposição do Sudoku), o 9×9
levaria até ~0,4 s em média e ~2,6 s no pior caso. Por isso repetimos a receita do Sudoku: gerar
**em segundo plano** e deixar **fases prontas de reserva**, para a pessoa quase nunca esperar. A tela
de medição ("Bancada") vem antes das telas do jogo.

### 4.4 Ligou tudo e sobrou buraco

Mesmo com solução única, às vezes dá para ligar todos os pares por atalhos e deixar casas vazias.
Dos tabuleiros de solução única, isso era possível em ~2% a ~11% quando há muitos pares (5×5 com 5,
8×8 com 8) e em ~23% a ~40% quando há menos (8×8 com 7, 7×7 com 5, 9×9 com 9) (medido; no 9×9 a
amostra foi de só 40 fases). Não é defeito, é a regra 4 fazendo efeito, mas confunde quem não a
leu. **Recomendação:** contador discreto de casas ("41 de 49") e, nesse caso, destacar as vazias:
"Tudo ligado! Faltam 3 casas."

### 4.5 Desafio do dia

Igual ao Sudoku: a semente é a **data local** mais a versão do gerador, só com contas inteiras e com
limite por tentativas, nunca por tempo. Um teste guarda as fases de algumas datas e quebra se
alguma mudar sem querer. Tamanho e nível saem da mesma semente. Se o limite de tentativas acabar, a
saída também é fixa e igual em todo aparelho: a semente seguinte e, por fim, um nível mais fácil do
mesmo tamanho. O protótipo ainda não tem esse limite.

### 4.6 Repetição

O jogo livre não acaba, mas o 5×5 é pequeno e tem poucas fases realmente diferentes, descontando
giros, espelhos e troca de cores (medido na revisão, com 4 pares):

| 5×5 | Fácil | Médio | Difícil | Mestre |
|---|---|---|---|---|
| Fases diferentes achadas | ~2.800 | 530 a 590 | 90 a 180 | 14 |

**Recomendação:** oferecer o 5×5 só no Fácil e no Médio, como entrada, e evitar repetir as últimas
fases jogadas.

---

## 5. Como medir a dificuldade

### 5.1 O que importa

Não achamos escala publicada nem estudo com pessoas para este gênero. A medida é nossa, e
**precisa ser calibrada jogando**. O cérebro usa regras que uma pessoa também usa:

| Raciocínio | Exemplo na dica |
|---|---|
| **Só sobrou uma saída** | "Este canto só tem dois vizinhos: o caminho passa pelos dois." |
| **Não misturar cores nem fechar um círculo** | "Por aqui o azul encostaria no verde." |
| **Imaginar e ver que dá errado** | "Se o vermelho for por cima, esta casa fica presa." |
| **Imaginar e ver que separa um par** | "Por aqui o amarelo não alcança mais o outro." |

As duas primeiras são as **regras diretas**. O nível é **o maior número de trechos que o cérebro risca,
a partir de uma suposição, até ela dar errado**; a cada passo ele escolhe a que dá errado mais cedo.
É uma aproximação do esforço humano: pode contar trechos que não ajudam. Num teste, mudar a ordem
de trabalho do cérebro trocou de faixa ~1 em cada 5 fases Mestre; Fácil e Médio não mudaram. O design
do motor deve deixar essa conta mais firme.

### 5.2 Os 4 níveis

| Nível | O que exige | Sensação esperada (dedução) |
|---|---|---|
| **Fácil** | Só regras diretas | Flui, sem parar |
| **Médio** | Imaginar 1 trecho | Uma parada ou outra |
| **Difícil** | Imaginar 2 ou 3 trechos | Pensar antes de riscar |
| **Mestre** | Imaginar 4 a 6 trechos | Estudar o tabuleiro |
| *Descartada* | 7 ou mais, ou o cérebro não fecha | Pareceria chute |

- **O número de pares muda muito:** menos pares, mais difícil. No 7×7, 26% das fases com 7 pares
  saem só com regras diretas; com 5 pares, 6% (medido).
- **Tamanho e nível são coisas separadas.** Um 9×9 Fácil é longo e tranquilo; um 6×6 Mestre é
  curto e cabeludo.
- **Ficam 18 combinações:** o 5×5 em 2 níveis (seção 4.6) e do 6×6 ao 9×9 nos 4.

### 5.3 Um cérebro, três usos

Como no Sudoku, o mesmo código **prova** a solução única, **mede** o nível e **dá a dica**. Assim a
dica sempre existe e nunca manda para o lugar errado.

---

## 6. Toque: a parte que não pode falhar

Nenhum jogo do LaGames arrasta o dedo por uma grade. É a peça nova, e a que decide se o jogo é gostoso.

### 6.1 O gesto

| Gesto | O que faz |
|---|---|
| Só tocar no tabuleiro, ou tremer o dedo na casa | **Nunca apaga nada:** no máximo seleciona a cor |
| Arrastar a partir de uma peça | Começa o caminho. Se a cor já tinha um, ele só sai quando o dedo entra em outra casa |
| Arrastar a partir da ponta do caminho | Continua |
| Arrastar a partir do meio do caminho | Fica o pedaço que vem da peça onde o caminho começou, e continua dali |
| Voltar por cima do próprio caminho | Recua |
| Passar sobre outra cor | Corta a outra |
| Passar sobre a peça de outra cor | Não entra: é parede |
| **Recuar sem soltar o dedo** | **Tudo o que saiu neste gesto volta,** da própria cor e das outras |
| Soltar no meio | Guarda o que foi feito |
| O celular interrompeu o gesto (ligação, "voltar") | O traço fica, mas recua até não cortar ninguém: as outras cores voltam |
| Segundo dedo na tela | Ignorado |

**Jogar só com toques** (exigência de acessibilidade, [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html),
e a saída para quem usa leitor de tela): tocar na peça ou na ponta e depois numa casa em linha reta
livre leva o caminho até lá. Com a cor selecionada aparece o botão **"Apagar este caminho"**, que
também se desfaz.

- **Um gesto inteiro = um Desfazer.**
- Cortar é o comportamento comum do gênero. No Flow dá para desligar
  ([App Store](https://apps.apple.com/us/app/flow-free/id526641427)); aqui também vira opção.

### 6.2 Cuidados já mapeados

- **Dedo rápido pula casas:** o jogo completa as casas do meio, sempre em ângulo reto, e nunca corta
  uma cor por onde o dedo não passou.
- **Dedo tremendo na divisa:** a casa só muda alguns pixels depois da linha, para o caminho não
  ficar indo e voltando.
- **Dedo tapando a casa:** as casas têm de ~5 a 11 mm, todas na faixa em que o dedo cobre o alvo
  (dedução a partir de [Vogel e Baudisch](https://projects.csail.mit.edu/hci-reading/papers/chi2007-vogel.pdf)).
  O realce aparece **em volta** do dedo e o par de destino acende.
- **"Voltar" pela borda da tela:** quem arrasta na primeira coluna pode acionar o voltar do celular.
  Como no Papelito, o "voltar" abre a pausa em vez de sair, e a partida é salva a cada traço, inclusive
  o interrompido. Dois "voltar" seguidos ainda saem, com a partida salva. Só dá para confirmar em aparelho real.
- **Resposta imediata:** o traço é desenhado na hora, antes de qualquer outra conta do jogo. A meta é aparecer no quadro seguinte.

### 6.3 Tamanho das casas

Conta num celular de 360 px de largura, com 12 px de margem:

| 5×5 | 6×6 | 7×7 | 8×8 | 9×9 | 10×10 |
|---|---|---|---|---|---|
| 67 px | 56 px | 48 px | 42 px | 37 px | 34 px |

Todas passam do mínimo de 24 px ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).
As do 9×9 são do tamanho das do Sudoku. **Recomendamos parar no 9×9:** o 10×10 tem as menores casas,
é o mais lento de gerar e pede até 12 cores.

---

## 7. Cores e daltonismo

**Só cor não resolve.** A tarefa é achar o par, e comparar cores distantes é justamente o mais
difícil para quem é daltônico ([Okabe e Ito](https://jfly.uni-koeln.de/color/)). Quanto mais cores,
mais parecidas elas ficam. A menor distância entre duas cores, no pior caso entre visão normal e os
3 tipos de daltonismo, medida na pesquisa (maior = mais fácil de separar):

| Paleta | Distância mínima |
|---|---|
| Okabe-Ito, 7 cores | 10,9 |
| Petroff, 10 cores | 11,9 |
| Busca nossa, 8 cores | ~22 |
| Busca nossa, 10 cores | ~18 |

(Medida: CIEDE2000, com daltonismo total simulado. As buscas nossas mostram o que é possível, e ainda
incluem cores feias.)

**O que vamos fazer:**

- **Cada cor tem um símbolo próprio, sempre ligado para todos,** desenhado na peça e repetido de
  leve no caminho pronto. Símbolos e não letras, com formas bem diferentes entre si.
- **No máximo 10 cores,** e até 9 pares no 8×8. O gerador garante.
- **Paleta própria, uma para cada tema,** com teste automático: contraste de 3:1 contra o fundo
  ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)) e distância mínima
  de 16 entre as cores nos 4 tipos de visão. Se os cacos tiverem tons variados, o teste mede também o
  mais claro e o mais escuro; se não passar, a variação diminui.
- **A conferir no design:** se os 10 símbolos se distinguem numa peça de ~22 px, no 9×9.

---

## 8. Identidade: três direções

O tema precisa ser nosso **e** explicar a regra. **Costura e lã estão fora:** o
[Filoop](https://apps.apple.com/br/app/filoop-quebra-cabe%C3%A7a-de-linha/id6831039826),
o [Skein](https://apps.apple.com/br/app/skein-thread-puzzle/id6840120160) e o
[Threadlink](https://apps.apple.com/br/app/threadlink-jogo-de-l%C3%B3gica/id6844722709) têm as mesmas
regras e saíram entre 30/11 e 21/12/2026. Jardim também já foi usado
([Pipe Bloom](https://play.google.com/store/apps/details?id=com.pipebloom.play&hl=pt_BR&gl=BR)).

### 8.1 "Caquinho" (recomendada)

O piso de cacos de cerâmica dos quintais brasileiros, feito com sobras das fábricas paulistas nos
anos 1940 e 1950 e de volta à moda ([Tribuna de Jundiaí](https://tribunadejundiai.com.br/noticias/piso-de-caquinhos-nasceu-de-ceramicas-que-iam-para-o-lixo-virou-febre-nos-anos-1950-e-quase-80-anos-depois-esta-de-volta-as-casas-brasileiras/)).

- **No tabuleiro:** cada casa é um pedaço de chão. Ao passar o dedo, ela se enche de cacos da cor do
  par, com leves diferenças de tom. O caminho vira uma faixa de mosaico, não um cano.
- **As peças:** ladrilhos inteiros, com o símbolo gravado.
- **Claro e escuro:** cimento claro de dia; chão de pedra azulada à noite. Nenhum é preto puro.
- **Sons:** toque seco de cerâmica a cada casa, subindo de nota conforme o caminho cresce.
- **O nome** segue o jeito de Papelito: curto, no diminutivo, brasileiro.
- **Mosaico já apareceu no gênero:** no [MOSAIC FLOW: Pet Paths](https://apps.apple.com/br/app/mosaic-flow-pet-paths/id6809495369),
  de 10/09/2026, os caminhos prontos viram o retrato de um gato ou cachorro. Não achamos nenhum com
  piso, cacos de cerâmica ou tema brasileiro. O nosso não usa "mosaico" no nome nem revela retratos:
  o prêmio é o próprio chão pronto.
- **Contra:** fora de São Paulo o nome pode ser menos conhecido, e mosaico demais cansa. O design
  precisa provar que fica **clean**: poucos cacos por casa e fundo quieto.

### 8.2 "Cobogó"

O bloco vazado criado no Recife em 1929 ([Correio Braziliense](https://www.correiobraziliense.com.br/cbradar/historia-e-uso-do-cobogoc-na-arquitetura/)).
Cada caminho é luz colorida atravessando a parede; ao completar, o sol passa por tudo.

- **A favor:** visual limpo e nome forte. **Contra:** luz colorida brilhando no escuro é o que mais
  se aproxima do Flow, "preencher tudo" fica menos óbvio, e o nome já é de um
  jogo de mesa brasileiro.

### 8.3 "Cortejo"

Blocos de carnaval: cada par são dois músicos do mesmo instrumento que se encontram. Cada par
ligado acrescenta uma camada à batucada.

- **A favor:** a melhor recompensa de som. **Contra:** o menos clean, instrumentos são símbolos
  detalhados demais para 22 px, e já há um app Cortejo (de outro assunto).

### 8.4 Nomes conferidos

Busca pelo nome na App Store Brasil e no Google Play Brasil em 22/12/2026. "Livre" quer dizer que não
apareceu nos resultados, não que é garantido; jogos de mesa e de navegador só foram buscados na web para
Caquinho e Cobogó. **Falta consultar o INPI (marcas)** para o escolhido.

| Nome | Resultado |
|---|---|
| **Caquinho** | Livre nas duas e na busca geral da web |
| Cobogó | [App de vantagens](https://apps.apple.com/br/app/cobog%C3%B3/id6741770246) na App Store e [jogo de cartas brasileiro](https://boardgamematcher.com/game/cobogó) de 2025 |
| Fitilho (fita de presente) | Livre nas duas; nada igual no INPI. Pediria outro visual, próximo de fio |
| Cortejo | App de outro assunto |
| Ladrilho | Já é nome de jogo nas duas lojas |
| Novelo, Trama | Já são quebra-cabeças de fios |
| Pesponto | Livre, mas leva ao mesmo visual do Filoop |

---

## 9. O que entra

### 9.1 Funcionalidades

| Funcionalidade | Classe | Por quê |
|---|---|---|
| Arrastar, recuar, cortar e devolver; jogar só com toques | Essencial | Seção 6 |
| Desfazer, refazer, recomeçar | Essencial | Tira o medo de errar |
| 5 tamanhos e 4 níveis | Essencial | Pedido do dono |
| Desafio do dia e jogo livre | Essencial | Pedido do dono |
| Salvar e continuar | Essencial | Uma partida livre e uma do dia, como no Sudoku |
| Contador de casas e aviso de buraco | Essencial | Seção 4.4 |
| **Dica em 3 degraus:** onde olhar → por quê → mostrar | Essencial | Ensina em vez de só entregar. Se houver um trecho errado, ela aponta isso primeiro |
| Claro, escuro ou igual ao celular; movimento reduzido | Essencial | Padrão da casa |
| Som e vibração desligáveis | Essencial | Vibração só no Android, e não no Firefox: o navegador do iPhone não oferece ([MDN](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json)) |
| "Como jogar" na primeira vez | Essencial | Precisa ensinar a regra 4 |
| Estatísticas por nível | Muito desejável | Como no Sudoku |
| **Meu quintal:** calendário com a miniatura de cada piso do dia que a pessoa fez | Muito desejável | Dá vontade de voltar sem punir quem faltou |
| Sequência de dias, conquistas, cronômetro à vista | Fora por enquanto | Trazem pressa e culpa a um jogo calmo |
| Pontes, bordas ligadas, hexágonos | Fora | Aproximam do catálogo do Flow |
| Anúncio, vidas, dica paga | Nunca | A queixa mais comum |

### 9.2 As recompensas

| Quando | Imagem | Som |
|---|---|---|
| Cada casa | Os cacos assentam (~100 ms) | "Toc" de cerâmica, um degrau acima do anterior |
| Par ligado | As duas peças dão um pulinho e o caminho ganha brilho | Duas notas |
| Cortar outra cor | Os cacos dela soltam | Um "tic" baixo, sem bronca |
| **Tabuleiro completo** | **O rejunte corre entre os cacos a partir da última casa, e uma onda de brilho de esmalte atravessa o piso.** Depois sobe o cartão | Uma nota por par, fechando num acorde |

- A festa dura até ~1,6 s, **um toque pula** e nada pisca: uma onda só, dentro do limite seguro de
  clarões ([WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)).
- O cartão final mostra o piso pronto, o tempo e as dicas usadas. **Sem estrela por número de
  jogadas:** é o sistema do Flow e pune quem experimenta.

---

## 10. Encaixe no LaGames e riscos

### 10.1 O que muda no projeto

| Lugar | Muda? |
|---|---|
| `src/games/<id>/` | Tudo do jogo fica aqui; o catálogo encontra sozinho |
| `src/core`, `src/shell`, `worker/` | **Não** |
| `vitest.config.ts` | **Uma linha,** para cobrar 100% de testes no motor novo. Aviso antes de mexer |
| `docs/PLANO.md` | Uma linha no roteiro, quando o plano de construção existir |
| Outros jogos | **Nada** |

O som e a tela acesa já têm versão comum em `src/core`, pronta para usar. O que só o Sudoku tem
(semente, desafio do dia, geração em segundo plano) será **copiado e adaptado**, porque hoje nenhum
jogo importa de outro.

### 10.2 Riscos

| Risco | Como evitar |
|---|---|
| **Traço atrasado ou impreciso no celular** | Protótipo do arrasto junto com o design, que eu testo no navegador simulando celular; um teste seu no aparelho ajuda, mas não trava o trabalho |
| **Gerar devagar no celular** | Medir com o processador limitado antes das telas; segundo plano e reserva; se faltar, diminuir o tamanho máximo |
| **Níveis que não parecem o que prometem** | Os cortes 1, 3 e 6 são nossa aposta: ajustar com as primeiras partidas |
| **Desafio do dia diferente entre celulares** | Só contas inteiras, teste com datas fixas e conferência também no motor do Safari |
| **Visual poluído** | O tabuleiro cheio de um 9×9 é a primeira tela a desenhar |
| **Parecer cópia** | Lista de semelhanças a evitar; conferir ícone, tabuleiro e tela final contra ela |
| **Outro jogo lançar o mesmo tema** | O gênero recebe jogos novos toda semana: repetir a busca antes de publicar |
| **Voltar sem querer pela borda** | Pausa em vez de sair; salvar a cada traço |

---

## 11. Decisões do dono

✅ **Decididas pelo dono em 22/12/2026.** A 1 mudou: o nome é **Connect**, com o visual de piso de cacos.
As outras seguem a recomendação.

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Qual identidade e nome?** Caquinho, Cobogó, Cortejo ou outra ideia sua | ✅ **Nome: Connect** (escolha do dono), com o visual de cacos. A recomendação era: **Caquinho** (8.1). É a que explica "preencher tudo" e a mais distante do Flow. Antes do design eu consulto o INPI; se o nome não estiver livre, volto com outro para o mesmo visual |
| 2 | **Quais tamanhos?** | **5×5 a 9×9.** O 10×10 fica para depois, se o celular aguentar (6.3) |
| 3 | **Quantos níveis, e separados do tamanho?** | **4 (Fácil, Médio, Difícil, Mestre), separados.** O 5×5 vai só até o Médio, porque acima disso tem poucas fases e repetiria (4.6) |
| 4 | **Passar por cima de outra cor corta ou bloqueia?** | **Corta, e devolve se o dedo recuar.** Opção na Config para bloquear |
| 5 | **Desafio do dia:** um por dia, de que tamanho? | **Um por dia, de 6×6 a 9×9, com tamanho e nível sorteados** pela data, como no Sudoku |
| 6 | **Mostrar o tempo durante a partida?** | **Não,** diferente do Sudoku: aqui a partida é curta e o relógio dá pressa. Aparece no cartão final e nas estatísticas, e uma opção na Config o põe na tela |
| 7 | **"Meu quintal"** (calendário com os pisos dos dias feitos) já na primeira versão? | **Sim,** sem contar sequência de dias |
| 8 | **Dica que explica o porquê, em 3 degraus?** | **Sim.** O cartão final mostra quantas foram usadas; o melhor tempo conta só partidas sem dica |
| 9 | **Símbolos nas peças sempre visíveis,** sem opção de desligar? | **Sim.** Vale para todos e faz parte do visual |

**Depois da resposta:** faço o design com telas para você aprovar, incluindo o tabuleiro 9×9 cheio nos
dois temas e um protótipo do arrasto. Se quiser, você risca uns
caminhos nele pelo celular; é opcional, e o que não for testado em aparelho real fica anotado como
pendente. Código do jogo só depois da sua aprovação.

---

## 12. Limites deste estudo

- **Nada foi medido em celular real.** Os tempos são de um PC; o fator 5 é suposição.
- **A dificuldade não foi testada com pessoas.**
- **INPI:** não consultado para Caquinho, Cobogó e Cortejo.
- **Fases diferentes no 5×5:** duas contagens, com amostras diferentes; por isso as faixas.
- **Concorrentes:** lidos pelas descrições das lojas, não jogados.
- Algumas páginas bloquearam a leitura (registros de marca dos EUA, guias de fãs do Flow). O que
  dependia só delas ficou de fora.
