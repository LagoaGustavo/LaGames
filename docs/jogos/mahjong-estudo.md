# Mahjong — Estudo antes do design

> **O que mudou depois (24/12/2026):** o dono jogou a primeira versão e pediu outra. Saíram os níveis e o aviso de sem saída; entraram o espaço de
> 4 lugares e mais 16 formações. O que vale hoje está no [design](mahjong-design.md); o resto deste estudo fica como registro.

> **O que é este documento:** o que precisamos saber antes de desenhar e codar um Mahjong para o LaGames: qual dos
> dois jogos com esse nome fazer, o que não copiar, tamanho da peça, como gerar mesas que sempre têm saída, o que
> fazer quando a pessoa trava, níveis, identidade e encaixe. Termina com as **decisões do dono** (seção 12).
>
> Base: 2 pesquisas na internet, 3 esboços de peças desenhados por nós e **1 protótipo jogável e medido**, em
> [prototipos/mahjong/](../../prototipos/mahjong/LEIAME.md). Para ver, abra a
> [amostra](../../prototipos/mahjong/mahjong-amostra.html) com dois cliques.
>
> **Como ler:** link ao lado = a fonte afirma. **(medido)** = rodamos no protótipo, no PC. **(dedução)** = conclusão
> nossa. **(memória)** = sem fonte aberta. **Nada foi medido em celular real nem jogado por uma pessoa.**
>
> **Revisado em 23/12/2026** por três revisores independentes (motor e números, fontes, leitura do dono), com as correções já no texto.
>
> Status: ✅ **decidido pelo dono em 23/12/2026:** "ok em tudo". Paciência de peças, visual de cordel, nome **Mahjong**, e as outras
> recomendações da seção 12. O design fica em [mahjong-design.md](mahjong-design.md).

---

## 1. Resumo em 10 linhas

1. **"Mahjong" são dois jogos.** A paciência de peças, para uma pessoa, e o tradicional, para quatro. Recomendamos a **paciência**.
2. **A regra:** tirar pares iguais de uma pilha. Só sai peça **livre**: nada em cima, e o lado esquerdo ou o direito vazio.
3. **A formação clássica não cabe** num celular em pé: a peça ficaria com ~20 px. Com **7 colunas** ela fica com **39 a 42 px**.
4. **Formações nossas,** de 48 a 72 peças, para partidas curtas, em que **nenhuma peça começa escondida**.
5. **Toda mesa tem saída:** o gerador desmonta a pilha primeiro e só depois põe os desenhos nos pares.
6. **Se cada desenho aparece só 2 vezes, é impossível travar.** Esse é o nível Fácil.
7. **O erro que trava acontece muito antes de a pessoa perceber:** em média de 11 a 20 jogadas antes (medido).
8. Por isso o jogo **avisa na hora** em que uma jogada fecha a saída, e basta desfazer uma. A conta leva menos de 1 ms em média no PC.
9. **Peças desenhadas por nós.** Recomendamos o visual de **cordel**: preto no papel, silhuetas fortes, legível sem cor.
10. **Um celular, sem internet, sem sala.** Tamanho do trabalho: **médio**.

---

## 2. Qual Mahjong? A primeira decisão

| | Paciência de peças | Tradicional de 4 |
|---|---|---|
| Quem joga | Uma pessoa | Exatamente 4, ao mesmo tempo |
| Aparelhos | Um celular, sem internet | 4 celulares numa sala, com peças escondidas |
| Regras | Uma frase | Conjuntos de 3 e 4 peças, um par, chamadas (chow, pung, kong) e uma tabela de pontos |
| Duração | Poucos minutos (dedução) | De 90 a 120 min no formato japonês comum ([Mind Games](https://www.worldmindgames.net/mahjong/)) |
| Peça na tela | 39 a 42 px | 13 na mão, 14 na vitória ([Wikipedia](https://en.wikipedia.org/wiki/Mahjong)): em 320 px, menos de 24 px se ficarem numa fileira (dedução) |
| Tamanho do trabalho | Médio, parecido com o Connect (~9 mil linhas) | Grande, parecido com o Truco (~28 mil linhas) ou mais |

O que pesa contra o tradicional aqui:

- **Falta gente, falta jogo.** O LaGames não tem jogador controlado pelo computador, então 3 pessoas não jogam. As versões
  para 3 são outras regras, com menos peças ([Wikipedia](https://en.wikipedia.org/wiki/Three-player_mahjong)).
- **A pontuação muda de lugar para lugar.** A regra oficial chinesa tem 81 combinações; a de Hong Kong e a japonesa são outras
  ([Wikipedia](https://en.wikipedia.org/wiki/Mahjong)). Teríamos de escolher uma e ensiná-la.
- **Partida longa,** e o dono gosta de partida curta.

Se ele quiser o tradicional, este estudo não serve: seria outro, com sala. O que se aproveita são as peças clássicas (seção 8).

---

## 3. A regra e o vocabulário

1. As peças começam empilhadas em camadas, todas viradas para cima. Nas nossas formações dá para ver pelo menos um pedaço de cada uma.
2. Uma peça está **livre** se não tem nenhuma em cima **e** se o lado esquerdo **ou** o direito está vazio.
3. Toque em duas peças livres e iguais: elas saem.
4. **Ganha quem limpa a mesa.** Sem relógio e sem derrota: quem trava sempre tem um caminho.

| Termo | O que é |
|---|---|
| **Mesa** | Uma partida: a formação com os desenhos sorteados |
| **Formação** | O desenho da pilha: onde ficam as peças |
| **Presa** | Peça que não está livre. Aparece mais apagada |
| **Fechar a saída** | Tirar um par que torna impossível limpar o resto |
| **Travar** | Não haver mais nenhum par livre |

**Uma simplificação nossa:** no jogo clássico há flores e estações que formam par **sem serem iguais** ([CardGames.io](https://cardgames.io/mahjong/), visto no resultado da busca). É a parte
que mais pede explicação. Aqui **par é sempre igual**.

---

## 4. O gênero, e o que não copiar

**De onde vem:** Brodie Lockard criou o jogo em 1981, num sistema chamado PLATO, e a Activision o vendeu como *Shanghai* em 1986. A
história de que seria milenar foi propaganda ([Wikipedia](https://en.wikipedia.org/wiki/Mahjong_solitaire)). **Não vamos repeti-la.**

| Do gênero (podemos usar) | De outros apps (não vamos usar) |
|---|---|
| Peças empilhadas, par livre, várias formações | A formação "tartaruga" e as formações de qualquer app |
| Desfazer, dica, rearranjar, desafio do dia | Os modos da Microsoft: peças douradas, relâmpago, ataque, e os selos de bronze a perfeito ([App Store](https://apps.apple.com/us/app/id1486892969)) |
| Peça apagada quando está presa | Peças com cara de carta e eventos com quebra-cabeça, da MobilityWare ([App Store](https://apps.apple.com/us/app/id1444813385)) |
| A palavra "Mahjong" | A palavra "Shanghai", que é nome comercial; temas de festa e parcerias da Vita ([App Store](https://apps.apple.com/us/app/vita-mahjong/id6468921495)) |

A lei brasileira deixa regras de jogo livres e protege desenhos ([Lei 9.610, arts. 7 e 8](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)).
Isto é pesquisa, não parecer de advogado.

**O que os jogadores dizem** (só as 4 avaliações que cada página da App Store dos EUA mostra). Só a queixa de anúncio aparece em mais de
uma; **as outras linhas vêm de uma pessoa cada**, então são ideias, não estatística:

| Queixa ou elogio | O que fazemos |
|---|---|
| Anúncio, a maior queixa | Não há |
| Tabuleiro sem jogada e sem saída | Seções 6 e 7 |
| A primeira peça tocada perde a escolha | O segundo toque é atraído pelo par (seção 5.3) |
| O app termina a fase sozinho | Nunca: a última peça é da pessoa |
| Peças que mudam de lugar depois do par | Só no rearranjo, que a pessoa pede |
| Gostam de peça grande e sem relógio; peças livres destacadas, com opção de desligar | É o que já queremos |

---

## 5. O tamanho da peça vem primeiro

### 5.1 Quantas colunas cabem

Conta em 320 × 568, com 8 px de margem e 158 px para topo, aviso e botões. A peça tem proporção 4 por 5.

| Formação | Peças | Colunas × linhas | 320 px | 360 px | 390 px |
|---|---|---|---|---|---|
| Clássica (tartaruga) | 144 | ~15 × 8 (memória) | ~20 px | ~23 px | ~25 px |
| Janela, Laço | 48, 50 | 7 × 7 | **42 px** | 47 px | 51 px |
| Ilha | 72 | 7 × 8 | **39 px** | 46 px | 50 px |
| Ponte | 72 | 8 × 8 | 36 px | 41 px | 44 px |
| Morro, Vila | 104 | 8 × 8 e 8 × 9 | 36 e 35 px | 41 px | 44 px |

(medido, menos a clássica, que é conta.) Todas as nossas passam do mínimo de 24 px ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)),
mas ficam abaixo dos 48 que o Android recomenda ([Google](https://support.google.com/accessibility/android/answer/7101858?hl=en)). **Decisão técnica: no
máximo 7 colunas na primeira versão.** Ponte, Morro e Vila ficam só como comparação.

### 5.2 Ver as camadas, sem peça escondida

As nossas primeiras formações tinham um defeito que a revisão achou: com uma camada bem em cima da outra, muitas peças começavam
**totalmente escondidas**. Aí o erro vira azar, porque ninguém tinha como ver a outra peça igual. A regra nova é: **a camada de cima fica
meia peça ao lado, e nunca cobre uma peça inteira.** (medido, em 320 px)

| Formação | Escondidas na abertura | Erros no Difícil em que a outra peça igual estava escondida |
|---|---|---|
| Janela, Laço e Ilha, com a regra nova | **0** | **0 de 89** |
| Ponte (8 colunas, sem a regra) | 18 de 72 | 28 de 39 |
| Morro e Vila (sem a regra) | 44 e 42 de 104 | 56 de 66 |

("Escondida" = menos de um quarto da face à vista.) **Toda formação nova passa por essa conta.** Assim o jogo é justo: tudo o que a
pessoa precisa para decidir está na tela.

- Cada camada sobe um pouco para cima e para a esquerda, e a **espessura** aparece embaixo e à direita, com sombra.
- As peças **presas ficam apagadas**, com um botão para desligar isso. Na abertura da Ilha, a busca cai de 72 peças para 28 (medido).
- Uma peça livre nunca tem outra apoiada nela. A vizinha mais alta invade só a borda: sobram à vista no mínimo **35 × 43 px** (medido).

### 5.3 Acertar o toque

Num estudo com 20 pessoas usando o polegar, alvos de 5,8 mm (~36 px) tiveram bem mais erro que os maiores, e a área com ~95% dos
toques media 7,0 × 8,6 mm, maior que o próprio alvo ([Parhi e outros, 2006](https://www.telerik.com/docs/default-source/blogs-docs/parhi-mobilehci06-pdf)).
O mesmo estudo recomenda **9,2 mm (~58 px)** para um toque. Nenhuma formação com graça chega lá em 320 px, então **vai haver erro, e o jogo
precisa perdoar.** Simulamos dedos com esse desvio (2 mm), em 320 px:

| Ajuda | 42 px | 39 px | 36 px |
|---|---|---|---|
| Nenhuma | 87% | 83% | 78% |
| Caiu numa peça presa ou no vazio: vale a livre mais perto, até 14 px | 97% | 96% | 92% |
| No segundo toque, a peça igual à escolhida atrai o dedo | **99%** | **99%** | **98%** |

- A atração quase não atrapalha quem quer mudar de peça: acerta-se 95 a 96% das trocas com 7 colunas (medido).
- Tocar só **escolhe**. O par só sai no segundo toque, e tudo se desfaz: errar não custa nada.
- Um toque só por peça, sem arrastar: já atende quem não consegue arrastar.

---

## 6. Gerar mesas que sempre têm saída

### 6.1 O método

```
1. Desmontar a formação vazia, par por par → 2. Dar um desenho a cada par → 3. Medir o nível → 4. Aceitar ou sortear outra
```

Se a pilha foi desmontada naquela ordem, a mesma ordem resolve a mesa. O método é conhecido
([exemplo](https://dev.to/dev_nash/most-free-mahjong-games-can-deal-you-a-board-you-cant-finish-i-built-mine-backwards-1cia)); o código é nosso.
Sortear os desenhos sem esse cuidado deixa ~3% das mesas clássicas sem saída, e há formações com 47% ou 100%
([de Bondt](https://www.math.ru.nl/~debondt/mjsolver.html)).

**Conferido (medido):** em 5.400 mesas, a solução do gerador passou por uma segunda versão da regra, escrita de outro jeito. O gerador
leva menos de 3 ms por mesa, e o desmonte deu certo na primeira tentativa em todas as mesas medidas.

### 6.2 "Tem saída" não é "não trava"

Com 4 peças iguais, a pessoa pode casar as duas erradas. **Com cada desenho aparecendo só 2 vezes não existe escolha errada:** tirar
um par só solta as outras. Jogamos 9.000 mesas assim ao acaso e **nenhuma travou** (medido). A revisão também provou no papel que é impossível, desde que a mesa venha do nosso gerador.

Então o que separa os níveis é **quantos desenhos aparecem 4 vezes** e **quanto a mesa engana um jogador atento**. Esse jogador é um
programa: tira primeiro os pares sem risco e depois o que solta mais peças, sem imaginar o que vem depois. Cada mesa sorteada é jogada 24 vezes por ele.

| Nível | Desenhos repetidos 4 vezes | Quanto o atento trava | Sensação esperada (dedução) |
|---|---|---|---|
| **Fácil** | Nenhum | **0%, impossível travar** | Só procurar pares |
| **Médio** | Metade das peças | 17 a 26% | Uma ou outra escolha que importa |
| **Difícil** | Todos | 60 a 68% | Olhar antes de tirar |

(medido nas três formações de 7 colunas, **sem o aviso** da seção 7. Com ele, a diferença entre os níveis encolhe.)

- **Achar uma mesa do nível leva de 15 a 35 ms em média no PC.** O pior visto em 120 mesas por nível foi 181 ms (517 ms com 8 colunas), e pode
  passar disso. No celular é mais lento: falta medir. Repetimos a receita do
  Connect: gerar em segundo plano, com mesas de reserva prontas. Há um limite de 200 sorteios, com plano B fixo: a mesa mais próxima do nível.
- **O contrapeso do Fácil:** com desenhos que não se repetem, há menos pares à vista (6 contra 11, na Ilha). Ninguém trava, mas
  achar o par pode demorar mais. As peças presas apagadas e a dica cuidam disso. **Só jogando se confirma.**
- **36 desenhos bastam até 72 peças.** Com 104 peças o Fácil pediria 52: é mais um motivo para deixar as mesas longas para depois.

### 6.3 Desafio do dia

Igual ao Sudoku e ao Connect: a data local mais a versão do gerador viram a semente, e o limite é de tentativas, nunca de tempo.
Formação e nível saem da mesma semente, e um teste guarda as mesas de algumas datas. A conta só usa operações que dão igual em qualquer aparelho.

**Cuidado que a revisão achou:** até acrescentar uma formação mudaria os dias passados (metade deles, na simulação). Por isso a lista de
formações do desafio, as faixas de nível e o jogador atento ficam **congelados por versão**. Versão nova só vale a partir de uma data.

---

## 7. Quando a pessoa trava

### 7.1 O que descobrimos

Jogando ao acaso, com todos os desenhos repetidos, trava-se em 23 a 33% das mesas (medido nas de 7 colunas, sem escolher nível). O pior não é travar, é **quando** o erro aconteceu:

| Formações de 7 colunas, Médio e Difícil (medido) | |
|---|---|
| Jogada em que a pessoa descobre que travou | em média entre a 15ª e a 32ª, de 24 a 36 |
| Jogada que fechou a saída | em média **de 11 a 20 antes** |

Quem só descobre no fim teria de voltar de um terço a quatro quintos do que jogou. Por isso a melhor ajuda é avisar cedo.

### 7.2 O que o jogo faz

| Momento | O que acontece |
|---|---|
| **Uma jogada fechou a saída** | Um aviso discreto: *"Por aqui não sai mais. Desfaça uma jogada."* Não bloqueia. Se a pessoa seguir, a frase passa a contar: *"Volte 3 jogadas."* |
| **Não há mais par livre** | Uma folha com três caminhos: **Voltar até onde dava**, **Rearranjar as que sobraram** e **Recomeçar esta mesa** |
| **Dica** | Mostra um par que **leva à saída**, não um par qualquer |

- **O aviso custa pouco:** menos de 1 ms por jogada em média e 12 ms no pior caso com 7 colunas (medido). Ele nunca ficou sem resposta em ~52 mil
  jogadas (~35 mil no Médio e no Difícil). Com 104 peças isso aconteceu 1 vez em ~63 mil; nesse caso o jogo se cala.
- **Não aborrece:** no Difícil é cerca de 1 aviso por partida; no Médio, um a cada 2 ou 3 partidas (medido).
- **O preço:** com o aviso ligado, travar deixa de ser perigo, e Médio e Difícil ficam mais parecidos. Quem quiser o jogo duro desliga na Config.
- **Rearranjar sempre dá saída.** Trocam-se os desenhos nos mesmos lugares. Às vezes os lugares não têm solução com desenho nenhum, por
  exemplo duas peças uma sobre a outra: aí as peças também mudam de lugar. Aconteceu em 55 de 579 mesas travadas, nenhuma delas
  de 7 colunas, e todas foram resolvidas (medido).
- O cartão final conta dicas e rearranjos usados, sem bronca.

**Como conferimos a conta:** o resolvedor bateu com a força bruta em 4.000 pilhas pequenas e com um segundo resolvedor, de outro método, em
1.491 posições de mesas inteiras. Um revisor escreveu a própria versão da regra e comparou ~490 mil posições: nenhuma diferença.

---

## 8. Identidade: três direções

![As três direções, em 320 px, nos dois temas](../../prototipos/mahjong/capturas/identidades.png)

Todas foram desenhadas por nós, para ler em 36 px e em tons de cinza. O conjunto pronto e livre que achamos, de
[FluffyStuff](https://raw.githubusercontent.com/FluffyStuff/riichi-mahjong-tiles/master/LICENSE.md) (domínio público), tem só 34 desenhos e fica
de reserva. Os símbolos de Mahjong que já vêm nas letras do celular não servem: em alguns aparelhos aparecem como quadrado vazio
([relato](https://dev.to/dev_nash/most-free-mahjong-games-can-deal-you-a-board-you-cant-finish-i-built-mine-backwards-1cia)).

**Qual é mais fácil de distinguir?** Medimos o par de desenhos mais parecido de cada direção, em cinza e no tamanho real (maior = melhor):

| | Tema claro | Tema escuro | Par mais parecido |
|---|---|---|---|
| **Cordel** (20 dos 36 prontos) | **62** | **53** | Sol e Estrela |
| Feira (20 dos 36 prontos) | 40 | 38 | Manga e Pastel |
| Clássico (36 prontos) | 31 | 25 | 3 e 5 de Ondas |

Os 16 desenhos que faltam podem piorar os dois primeiros: a conta se repete com os 36 antes de aprovar as telas.

### 8.1 "Cordel" (recomendada)

Blocos de madeira entalhados: preto no papel, com um só tom de barro. Sol, lua, jangada, viola, galo, pipa, bandeirinhas.

- **A favor:** é a mais fácil de distinguir (tabela acima), porque cada desenho é uma silhueta; não depende de cor; é brasileira; é limpa.
- **O par que sai "carimba" o desenho no papel.** Mesa limpa: vira a **capa de um folheto**, impressa com os desenhos da partida.
- **Som:** batida seca de madeira e uma nota de viola no par.
- **Contra:** uma mesa cheia em quase uma cor só fica densa. Faltam 16 dos 36 desenhos.
- **Cuidado:** o cordel é patrimônio cultural desde 2018 ([parecer do IPHAN](https://scielo.br/pdf/rieb/n72/2316-901X-rieb-72-225.pdf)), mas a obra
  de cada gravurista é dele. Desenhamos do zero. A revisão tirou três desenhos: o chapéu de cangaceiro, o balão com fogo (soltar é crime) e a lua com
  estrela (lembra símbolo religioso). O mandacaru fica; o resto é festa, bicho, música e coisas de casa.
- **Vizinhos a não lembrar:** o jogo de tabuleiro Cangaço e o app *Feira em Cordel: Quebra-cabeça*. Mahjong com esse visual não achamos.

### 8.2 "Clássico"

As peças tradicionais redesenhadas, com número no canto. No lugar dos caracteres chineses, ondas; os ventos têm N, S, L e O.

- **A favor:** todo mundo reconhece como Mahjong; os 36 desenhos já existem.
- **Contra:** pede contar ou ler número, e em 36 px isso cansa mais que reconhecer um galo. Parece mais com os outros apps.

### 8.3 "Feira"

Caju, abacaxi, pastel, caldo de cana, balança. Ao acertar, as peças caem na sacola.

- **A favor:** alegre e colorida. **Contra:** é a menos limpa, e fruta redonda se confunde.

### 8.4 O nome

**Recomendamos "Mahjong".** É o nome tradicional, vários apps usam ([Google Play](https://play.google.com/store/search?q=mahjong%20cordel&c=apps&hl=pt_BR&gl=BR)), e a
pessoa sabe na hora o que é. O dicionário traz também *majongue* ([Dicio](https://www.dicio.com.br/majongue/)). Se ele quiser um nome próprio: **Pares de Cordel**
(nada igual na App Store do Brasil nem na busca da web) ou **Entalhe** (nenhum app só com esse nome, mas há jogos de entalhar madeira que usam a
palavra). Falta a Google Play para os dois, e o INPI (marcas) não foi consultado para nenhum.

---

## 9. O que entra

| Funcionalidade | Quando | Por quê |
|---|---|---|
| Escolher, tirar o par, toque que perdoa | Agora | Seção 5 |
| Desfazer sem limite, recomeçar | Agora | Tira o medo de errar |
| Aviso na hora, voltar até onde dava, rearranjar | Agora | Seção 7 |
| Dica que leva à saída | Agora | O mesmo cálculo do aviso |
| Curta (~48) e Média (~72), 3 níveis | Agora | Partidas de poucos minutos |
| 8 formações nossas, 4 por tamanho | Agora | Três já existem e foram medidas; faltam 5, cada uma medida no design |
| Jogo livre e desafio do dia | Agora | Padrão da casa |
| Salvar e continuar, estatísticas, som e vibração desligáveis | Agora | Padrão da casa |
| Claro, escuro, movimento reduzido | Agora | Padrão da casa |
| Mesa longa (~100) | Depois | Peça menor, partida longa e mais desenhos |
| Peças clássicas como segunda opção de visual | Depois | Já estão desenhadas |
| Corrida na sala, todos na mesma mesa | Depois | É outro jogo; só se a paciência agradar |
| Tempo escondido durante a partida, com opção na Config | Agora | Igual ao Connect; aparece no cartão final |
| Sequência de dias, conquistas | Fora | Trazem pressa e culpa |
| Anúncio, moeda, dica paga | Nunca | |

**Duração:** 24 pares na Curta e 36 na Média. A 4 ou 5 segundos por par, dá uns 2 e 3 minutos (dedução; o ritmo é suposição).

---

## 10. Acessibilidade

- **Nunca só cor:** o par é pela forma; a peça escolhida sobe e ganha contorno; a dica tem contorno tracejado.
- **Contraste** de pelo menos 3:1 do desenho sobre a peça ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)). As três direções passam nos dois
  temas (medido por cálculo). Peça presa fica mais fraca de propósito, e há o botão para vê-la inteira.
- **Leitor de tela:** não achamos paciência de peças comprovadamente acessível. O tradicional tem um, o
  [Blind Mahjong](https://apps.apple.com/us/app/blind-mahjong/id1574002764), que serve de referência. Proposta: listar só as **peças livres**, com nome e posição, e anunciar o que ficou livre depois de cada par.
- **Teclado:** andar pelas peças livres com as setas.

---

## 11. Encaixe no LaGames e riscos

| Lugar | Muda? |
|---|---|
| `src/games/mahjong/` | Tudo do jogo |
| `src/core`, `src/shell`, `worker/` | **Não** |
| `vitest.config.ts` | Uma linha, para cobrar 100% de testes no motor |
| `docs/PLANO.md` | A linha da fase 8 |

O gerador em segundo plano, o desafio do dia e o save são adaptados do Connect. Nenhuma dependência nova, nada para baixar.

| Risco | Como evitar |
|---|---|
| **Peça pequena no celular menor** | No máximo 7 colunas; toque que perdoa; um teste seu no aparelho ajuda |
| **Não perceber qual peça está em cima** | Espessura, sombra e presas apagadas. É a primeira tela a acertar no design |
| **Níveis que não parecem o que prometem** | Foram medidos com um programa, não com gente: ajustar com as primeiras partidas |
| **Fácil cansativo de procurar** | Presas apagadas e dica; se faltar, repetir desenhos em pares que não enganam |
| **36 silhuetas parecidas entre si** | Repetir a conta da seção 8 com os 36 desenhos |
| **Lento no celular** | Medir com o processador limitado antes das telas; segundo plano e reserva |
| **Parecer cópia** | Conferir ícone, mesa e tela final contra a tabela da seção 4 |

---

## 12. Decisões do dono

✅ **Decididas pelo dono em 23/12/2026:** "ok em tudo". Vale a coluna da direita.

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Qual Mahjong?** A paciência (uma pessoa tira pares iguais de uma pilha) ou o tradicional (4 pessoas, cada uma no seu celular) | **A paciência.** É curta e joga-se a qualquer hora. O tradicional exige 4 pessoas juntas e partidas longas |
| 2 | **Qual visual?** Cordel, Clássico ou Feira | **Cordel.** Foi o mais fácil de distinguir e é o mais nosso |
| 3 | **Qual nome?** Mahjong, Pares de Cordel ou Entalhe | **Mahjong.** Todo mundo sabe o que é |
| 4 | **Que tamanhos?** | **Curta, uns 2 minutos (~48 peças), e Média, uns 3 (~72).** É estimativa: ninguém jogou ainda. A Longa fica para depois |
| 5 | **Três níveis, e no Fácil é impossível travar?** | **Sim:** Fácil, Médio e Difícil, separados do tamanho |
| 6 | **Quando uma jogada estraga a mesa, avisar na hora ou só quando travar?** | **Na hora,** com opção de desligar. Só no fim, a pessoa teria de voltar boa parte da partida. O preço: o Difícil fica menos duro |
| 7 | **O que tem na primeira versão?** | **Jogo livre e um desafio por dia,** igual para todos, com formação e nível sorteados. Um celular, sem sala |

O tempo fica escondido durante a partida, com opção na Config, como ele já decidiu no Connect.

**Depois da resposta:** design com as telas e o momento do par em movimento, para ele aprovar. Código só depois disso.

---

## 13. Limites deste estudo

- **Celular real e pessoas:** nada testado. O desvio do dedo vem de um estudo de 2006 com adultos de 19 a 42 anos.
- **Lojas:** avaliações só da App Store dos EUA, 4 por app; no Google Play, só buscas por nome, com a lista cortada.
- **Desafio do dia:** a igualdade entre aparelhos foi testada só no Node, não no Safari nem no Firefox.
- **Shanghai:** a página do registro de marca recusou acesso. Não usamos o nome.
- **Formações:** as do protótipo servem para medir. As definitivas saem no design, cada uma medida de novo.
- **Links de acessibilidade (WCAG):** abertos na pesquisa, não reconferidos na revisão.
