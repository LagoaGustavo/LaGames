# Truco — Estudo antes do design

> **O que é este documento:** tudo o que precisamos saber sobre o Truco antes de desenhar e
> codar o jogo: as regras e o vocabulário (e por que existem tantas versões), o que os apps de
> truco têm e o que os jogadores odeiam neles, como fazer um truco online justo no modelo de
> salas do LaGames, a experiência no celular e o "feeling" que queremos. Termina com as
> **decisões do dono** (seção 9).
>
> Base: 5 pesquisas (regras e variantes, apps e jogadores, online justo, experiência no
> celular, feeling e identidade). **Não houve protótipo** nem medição: aqui só há pesquisa.
> As fontes estão ao lado de cada afirmação e reunidas na seção 10. Onde as fontes brigam
> entre si, o conflito está dito, não escondido.
> Revisão crítica: regras conferidas de novo no regulamento da UFFS, no Pagat, no Rulespal e na
> Wikipédia PT; viabilidade conferida contra a Fase 1, a Fase 3 e o código da sala.
> Status: ✅ decisões do dono tomadas em 20/12/2026 (seção 9.0, que vale sobre a tabela 9).
> Próximo passo: o `truco-design.md`.

---

## 1. Resumo em 10 linhas

1. **O jogo:** Truco no modo **vários celulares**, cada um com as suas cartas no próprio
   aparelho, como o catálogo já anuncia (`src/games/truco/manifest.ts`).
2. **Variante: Truco Paulista primeiro** (baralho de 40 cartas, a "vira" muda as manilhas a
   cada mão, escada truco → seis → nove → doze, jogo a 12). Segundo a Wikipédia em inglês, é
   a mais jogada no Sul e no Sudeste (o Rio Grande do Sul prefere o gaúcho) e tem regulamento
   escrito. **Mineiro depois**, no mesmo motor. **Gaúcho só bem depois**: outro baralho e outra
   camada de regras.
3. **Exatamente 2 (mano a mano) ou 4 (duplas frente a frente).** Com 3 não há duplas; o
   manifesto hoje mostra "2 a 4 jogadores" e o formato `{ min, max }` não sabe dizer "2 ou 4"
   (seção 4.8).
4. **O servidor embaralha e guarda as cartas.** Cada celular recebe só as próprias 3 cartas e
   o que está na mesa. Quem abrir o DevTools não vê nada além do que veria na mesa real.
5. **Embaralhamento sério** (aleatório criptográfico + Fisher-Yates sem viés), com uma
   **conferência do baralho** opcional no fim, para matar a suspeita de "baralho viciado",
   uma queixa clássica dos apps de truco.
6. **O grito de TRUCO é o centro da experiência:** botão grande, carimbo em todos os
   celulares ao mesmo tempo, som e vibração. A dupla desafiada responde **Desce / Corro / Seis!**
   dentro de um prazo.
7. **Mão de onze e mão de ferro com tela própria:** são os momentos de maior tensão do jogo.
8. **Sinais entre parceiros** (o "piscar para o zap") viram um recurso do app, **opcional pela
   sala**. É o recurso que os jogadores mais citam nos apps.
9. **Quem cai não trava a mesa:** a presença ●/○ e o prazo da sala já existem; depois de uma
   graça curta, a mesa escolhe entre esperar e deixar um **bot identificado** jogar por ele.
   **Cuidado:** hoje qualquer um retoma o lugar de quem está ○ digitando o nome dele, e no
   Truco isso mostraria as cartas dessa pessoa (seção 4.7).
10. **Clima oposto ao do Sudoku e parente do Papelito:** barulhento, provocador e brasileiro.
    Direção proposta: **"Boteco"** (mesa de plástico amarela, placar a giz, letreiro pintado à
    mão), **sem anúncio, sem moeda, sem chat livre, sem álcool**.

---

## 2. As regras e o vocabulário

### 2.1 O que todas as versões têm em comum

- **Cada jogador recebe 3 cartas.** Uma **mão** é uma melhor de 3 **rodadas** (também chamadas
  de vazas): em cada rodada, cada um joga uma carta e a mais forte ganha. Quem ganha 2 rodadas
  leva a mão ([Pagat](https://www.pagat.com/put/truco_br.html),
  [Wikipédia PT](https://pt.wikipedia.org/wiki/Truco)).
- **Cada mão vale 1 ponto (1 tento)**, mas o valor sobe com os **pedidos**: quem pede "truco"
  desafia a outra dupla a jogar valendo mais. A outra dupla aceita, foge ("corre") ou sobe ainda
  mais. **Quem corre entrega ao adversário o valor que a mão tinha antes do último pedido.**
- **Formação mais comum:** 4 jogadores em **duplas fixas, parceiros sentados frente a frente**,
  ou 2 jogadores, **mano a mano** ([Pagat](https://www.pagat.com/put/truco_br.html)).
- **As regras mudam muito de mesa para mesa.** Por isso o costume é combinar tudo antes de
  começar ([Auditório Ibirapuera](https://www.auditorioibirapuera.com.br/qual-o-truco-oficial/)).
  Para o app, isso vira uma tela **"Regras desta mesa"** sempre à mão (seção 5).

### 2.2 Vocabulário (para leigo)

| Termo | O que é |
|---|---|
| **Mão** | Uma distribuição de 3 cartas para cada um, disputada em até 3 rodadas |
| **Rodada** (vaza) | Cada um joga uma carta; a mais forte ganha a rodada |
| **Tento** | Ponto do placar. A partida vai a 12 tentos |
| **Queda** | Uma partida até 12. "Melhor de 3 quedas" = ganha quem vencer 2 partidas |
| **Mão** (o jogador) / **pé** | Quem joga primeiro na mão é "o mão"; quem dá as cartas fica no "pé". Em alguns empates, o mão leva |
| **Baralho sujo** | Baralho francês sem os 8, 9, 10 e coringas: sobram 40 cartas |
| **Vira** | No Paulista, a carta virada para cima depois de dar as cartas. Ela decide quais são as manilhas daquela mão |
| **Manilha** | As 4 cartas mais fortes do jogo, acima de todas as outras |
| **Zap** | A manilha mais forte (a de paus). Também chamado de "gato" |
| **Copas, espadilha, pica-fumo** | Apelidos das outras 3 manilhas (copas, espadas e ouros). Pica-fumo também é "mole" ou "salmoura" em alguns lugares |
| **Truco / seis / nove / doze** | Os pedidos: a mão passa a valer 3, 6, 9 e 12 tentos |
| **Correr** (fugir) | Recusar um pedido: o adversário leva o valor anterior |
| **Desce / cai / vem / aceito** | Formas de aceitar o pedido ([Rulespal](https://www.rulespal.com/truco/brazil)) |
| **Cangou** (empachou) | Empate numa rodada: as duas cartas mais fortes têm a mesma força |
| **Carta encoberta** | Carta jogada virada para baixo: não vale nada, serve para esconder o jogo |
| **Mão de onze** | Quando uma dupla chega a 11 tentos: ela vê as cartas do parceiro e decide se joga ou corre |
| **Mão de ferro** | Quando as duas duplas estão com 11: todos jogam sem ver as próprias cartas |
| **Sinais** | Gestos combinados entre parceiros (piscar = tenho zap etc.) |
| **Marreco** | Provocação clássica para quem perde ou joga mal ([Focus GN](https://focusgn.com/brasil/como-jogar-truco-paulista)) |

### 2.3 Qual variante é a mais jogada

- A Wikipédia em inglês chama o Paulista de "the most popular variant" no Sul e no Sudeste
  ([Wikipedia EN](https://en.wikipedia.org/wiki/Truco)).
- O Truco Masters, apresentado como o primeiro campeonato brasileiro com transmissão ao vivo,
  usa regras paulistas ([Itatiaia](https://www.itatiaia.com.br/games/gaules-anuncia-transmissao-de-campeonato-de-truco-aberto-ao-publico/)).
  Torneios universitários seguem as regras da Federação Paulista de Truco
  ([regulamento UFFS](https://site-antigo-2025.uffs.edu.br/pastas-ocultas/bd/pro-reitoria-de-assuntos-estudantis/arquivos/regulamento-truco-paulista/@@download/file)).
- O **Mineiro** é forte em Minas Gerais. O **Gaúcho** (gaudério, "cego") domina o Rio Grande
  do Sul e a fronteira, e é parente do truco argentino. O Sul usa o baralho espanhol; o
  Sudeste, o Centro-Oeste e o Norte usam o francês
  ([Auditório Ibirapuera](https://www.auditorioibirapuera.com.br/qual-o-truco-oficial/)).
- **Não achamos números confiáveis** de quantas pessoas jogam cada variante.
- **Nordeste:** nenhuma fonte confiável descreve uma variante nordestina própria; nem o Pagat
  nem as Wikipédias citam uma. Não vale criar um modo "nordestino".

### 2.4 A variante recomendada: Truco Paulista, em detalhe

Referência principal: o regulamento da UFFS (jogos universitários de 2024, que adotam "as Regras
em vigor na Federação Paulista de Truco"), conferido com o
[Pagat](https://www.pagat.com/put/truco_br.html). É um regulamento curto, de torneio de duplas:
não trata do mano a mano, de quem abre cada rodada nem do limite da escada; nesses pontos
valem o Pagat e o Rulespal, marcados como tal.

**Baralho e força das cartas**
- 40 cartas francesas (sem 8, 9, 10 e coringas). Existe a versão com baralho "limpo" de 24
  cartas, mas as fontes se contradizem sobre ela
  ([Auditório Ibirapuera](https://www.auditorioibirapuera.com.br/qual-o-truco-oficial/)): fica fora.
- Ordem comum, da mais forte para a mais fraca: **3, 2, A, K, J, Q, 7, 6, 5, 4**. Fora das
  manilhas, **o naipe não importa**: dois reis de naipes diferentes empatam.

**A vira e as manilhas**
- Depois de dar as cartas, vira-se uma carta para cima: a **vira**. As manilhas são as 4 cartas
  do **posto seguinte** ao da vira, num ciclo fechado:
  `4 → 5 → 6 → 7 → Q → J → K → A → 2 → 3 → 4`.
  Exemplos: vira J → manilhas são os K; vira 3 → manilhas são os 4.
- Entre as 4 manilhas, decide o naipe: **paus (zap) > copas > espadas > ouros**.
- Para o iniciante, é a parte mais difícil: **as manilhas mudam a cada mão**. O app deve marcar
  com um selo as manilhas que estão na mão do jogador (seção 6).

**Distribuição:** uma carta de cada vez, sem queimar nem passar cartas (UFFS; Pagat).

**Empates de rodada ("cangou")**, pela UFFS:

| Situação | Quem leva a mão |
|---|---|
| Empata a 1ª | Quem ganhar a 2ª |
| Empata a 2ª | Quem ganhou a 1ª |
| Empatam a 1ª e a 2ª | Quem ganhar a 3ª |
| Empata a 3ª | Quem ganhou a 1ª |
| Empatam as três | **Ninguém pontua** (UFFS). ⚠️ A [Wikipédia PT](https://pt.wikipedia.org/wiki/Truco) se contradiz: numa parte diz que ninguém ganha, na parte do Paulista diz que vence quem é o mão |

Se dois **parceiros** empatam com a carta mais forte, a rodada é da dupla (vale para todas as
variantes). **Carta encoberta:** pode ser jogada na 2ª e na 3ª rodadas, nunca na 1ª (UFFS).

**Quem abre cada rodada:** quem ganhou a rodada anterior começa a seguinte. Depois de um empate,
no Paulista, começa de novo quem abriu a rodada empatada
([Pagat](https://www.pagat.com/put/truco_br.html), [Rulespal](https://www.rulespal.com/truco/brazil)).
O regulamento da UFFS não trata disso.

**Os pedidos**
- Só pede quem está na vez, antes de jogar a carta. O **truco** faz a mão valer 3.
- A dupla desafiada pode **aceitar**, **correr** (o desafiante leva 1) ou **subir para seis**.
  Depois vêm **nove** e **doze**, sempre alternando entre as duplas: quem acabou de ser
  desafiado é quem pode subir.
- Correr do seis dá 3; do nove, 6; do doze, 9 (UFFS).
- A primeira resposta de qualquer um da dupla vale pela dupla
  ([Rulespal](https://www.rulespal.com/truco/brazil)).
- **Limite da escada:** não se pode pedir um aumento cujo valor, se aceito, já daria o jogo a
  quem pediu ([Pagat](https://www.pagat.com/put/truco_br.html),
  [Rulespal](https://www.rulespal.com/truco/brazil), que dão o exemplo de 7 a 5 depois de um
  "seis"). As duas fontes descrevem isso no Mineiro; a UFFS não fala do assunto. No app, o
  botão simplesmente não oferece o pedido inútil.
- ⚠️ Regras de mesa que variam: o Pagat permite que a dupla "guarde" o direito de pedir seis
  para depois e que os parceiros olhem as cartas um do outro antes de responder. O
  regulamento não traz isso. Recomendação: **não** na v1 (seção 9).

**Mão de onze**
- A dupla que tem 11 **olha as cartas do parceiro** e decide: **jogar** (a mão vale 3) ou
  **correr** (o adversário leva 1) (UFFS). Nessa mão **não se pede truco**: o regulamento da
  UFFS não diz isso com todas as letras, mas o Pagat, o Rulespal e a Wikipédia PT dizem.
- ⚠️ Castigo para quem truca na mão de onze: o Pagat diz que entrega o jogo; a Wikipédia PT
  diz que a dupla perde 3. **No app o problema some:** o botão de truco simplesmente não
  aparece nessa mão.
- ⚠️ **Mano a mano:** nenhuma fonte consultada (UFFS, Pagat, Rulespal) descreve a mão de onze
  com 2 jogadores; todas falam de duplas. Proposta: quem tem 11 decide só com as próprias 3
  cartas (não há parceiro para espiar). Decisão do dono (seção 9).

**Mão de ferro**
- As duas duplas com 11. Todos jogam **com as cartas viradas para baixo, sem ver**, e quem
  vence a mão vence a partida (UFFS; Pagat).
- ⚠️ Há fonte que diz que ela vale 1 tento, e o [Buscapé](https://www.buscape.com.br/baralho/conteudo/como-jogar-truco)
  cita o gatilho em 10 ou 11. Ficamos com a UFFS.
- ⚠️ **Mão de ferro empatada** (as três rodadas): a UFFS não diz. O Pagat e o Rulespal, no
  Mineiro, mandam jogar a mão de novo. Proposta: dar as cartas de novo, ainda em mão de ferro.

**Fim:** 12 tentos. Em torneio é comum melhor de 3 quedas (UFFS).

### 2.5 As outras variantes, resumidas

**Truco Mineiro** — cabe no mesmo motor, mudando 3 coisas
- Mesmo baralho sujo, mas **manilhas fixas**, da mais forte para a mais fraca: **4 de paus
  (zap), 7 de copas (copas, copeta), ás de espadas (espadilha), 7 de ouros (pica-fumo)**.
  Pode haver vira, mas ela não decide nada
  ([Pagat](https://www.pagat.com/put/truco_br.html),
  [Focus GN](https://focusgn.com/brasil/como-jogar-truco-mineiro)).
- ⚠️ **Pontuação em conflito, e as fontes brasileiras nem batem entre si:**
  - [Wikipédia PT](https://pt.wikipedia.org/wiki/Truco): mão vale 2; truco 4, seis 8, nove 10,
    jogo 12; **mão de dez** (vale 4; quem corre dá 2).
  - [Auditório Ibirapuera](https://www.auditorioibirapuera.com.br/qual-o-truco-oficial/):
    contagem "de 2 em 2", truco 4, depois 6, 10 e 12.
  - [Pagat](https://www.pagat.com/put/truco_br.html) e [Rulespal](https://www.rulespal.com/truco/brazil):
    1 → 3 → 6 → 9 → 12 com mão de onze (igual ao Paulista); a versão de 2 em 2 com mão de dez é
    o "jogo mais curto".

  O dono precisa escolher, de preferência perguntando a quem joga Mineiro.
- Na distribuição clássica, o mão pode passar as cartas ao parceiro ou queimá-las (Pagat):
  pouco usado online, fica fora.

**Truco Gaúcho (gaudério, cego), parente do argentino** — é quase outro jogo
- **Baralho espanhol** de 40 cartas (sem 8, 9 e coringas; figuras 10, 11 e 12), **sem vira**
  ([Truco Online](https://trucoonline.app.br/blog/truco-espanhol-gauderio)).
- Ordem fixa: ás de espadas (espadão), ás de paus, 7 de espadas, 7 de ouros, os 3, os 2, ases
  falsos, 12, 11, 10, setes falsos, 6, 5, 4.
- Escada menor: truco 2, retruco 3, vale-quatro 4.
- Tem duas apostas paralelas: o **envido** (soma de duas cartas do mesmo naipe + 20, máximo 33)
  e a **flor** (três cartas do mesmo naipe), cada uma com respostas próprias
  ([Pagat AR](https://pagat.com/put/truco_ar.html),
  [Jogatina](https://www.jogatina.com/regras-como-jogar-truco-gauderio.html)).
- Vai a 24 no Brasil (duas metades de 12) ou a 30 no argentino. Aceita 2, 4 ou 6 jogadores.
- Exige **arte nova** (o baralho espanhol) e uma segunda camada de regras: fica para uma fase
  própria, se o dono quiser. O regulamento do MTG ("Truco Cego") não pôde ser conferido (o
  link dava erro).

### 2.6 Onde as mesas brigam (e o app precisa escolher)

| Ponto | Opções nas fontes | Proposta |
|---|---|---|
| Três rodadas empatadas | Ninguém pontua (UFFS) · vence o mão (Wikipédia PT) | Ninguém pontua |
| Trucar na mão de onze | Perde o jogo (Pagat) · perde 3 (Wikipédia PT) | Botão não aparece |
| Mão de ferro | Vence a partida (UFFS) · vale 1 · gatilho em 10 ou 11 | Vence a partida, 11 a 11 |
| Mão de ferro empatada | Joga de novo (Pagat, Rulespal, no Mineiro) · UFFS não diz | Joga de novo |
| Mão de onze no mano a mano | Nenhuma fonte trata | Decide só com as próprias cartas |
| Pedido que já daria o jogo | Proibido (Pagat, Rulespal) · UFFS não diz | Botão não aparece |
| Escada do Mineiro | 2-4-8-10-12 (Wikipédia PT) · 4-6-10-12 de 2 em 2 (Auditório) · 1-3-6-9-12 (Pagat) | Decisão do dono |
| Espiar o parceiro antes de responder ao truco | Pagat permite · regulamento não | Não |
| "Guardar" o seis | Pagat permite | Não |
| Carta encoberta na 1ª rodada | UFFS proíbe | Proibida |

---

## 3. Funcionalidades

Levantamento das páginas na App Store de cerca de dez apps (Blyts, MegaJogos, Copag Play,
Truco Brasil, Truco Animado, Truco Arena, Smart Truco, Truco Paulista e outros), do Plato, do
TapTap (Jogatina), de um comparativo de apps e de um relato no TabNews. **Limitações:** as
páginas da Google Play vieram vazias, o Reclame Aqui bloqueou o acesso direto e nenhuma
discussão do Reddit apareceu. As lojas mostram poucas avaliações escritas (3 a 4 por app):
**os padrões abaixo são qualitativos, não estatísticos.**

**O mercado em uma frase:** os apps grandes são gratuitos, vivem de anúncio e vendem VIP, passe
ou moedas (por exemplo, o VIP do Truco Arena e o Passaporte do Copag Play:
[Truco Arena](https://apps.apple.com/us/app/-/id1578919784),
[Copag Play](https://apps.apple.com/BR/app/id904271979)). Jogar **grátis, sem anúncio e com
amigos** é raro: o Plato (mesa privada por link) e o miniTruco (código aberto, só Android) são
as exceções citadas ([Plato](https://platoapp.com/pt/jogos/truco),
[comparativo](https://trucoonline.app.br/blog/melhores-apps-de-truco)). **É exatamente o
espaço do LaGames.**

| Funcionalidade | Classe | Por quê |
|---|---|---|
| **Sala privada por código/link** | Essencial | Já existe nas salas do LaGames; é como os amigos jogam (Truco Arena, Plato, MegaJogos, Blyts) |
| **Paulista como padrão** | Essencial | Seção 2.3 |
| **Mano a mano (1×1) e duplas (2×2)** | Essencial | Todos os apps têm os dois; o catálogo já promete |
| **O grito de TRUCO bem feito** (botão grande, carimbo, som) e resposta Desce / Corro / Seis | Essencial | É a emoção do jogo; o Truco Animado se vende por personagens e falas ([App Store](https://apps.apple.com/BR/app/id1064941472)) |
| **Cartas só no servidor**; cada celular vê só as suas | Essencial | Um desenvolvedor independente critica jogos online que mandam todas as cartas ao navegador ([TabNews](https://www.tabnews.com.br/rfoel/fiz-um-truco-11-num-boteco-3d-com-um-robo-que-nao-rouba-e-uma-campanha-pela-cidade)) |
| **Quem cai não trava a mesa** (presença, reconexão, prazo) | Essencial | Queixas de partida que paralisa e de app que trava no Blyts e no Truco Brasil ([Blyts](https://apps.apple.com/BR/app/id732850167), [Truco Brasil](https://apps.apple.com/BR/app/id1123052458)) |
| **Placar de tentos e quedas sempre legível**, animações rápidas | Essencial | O Blyts foi criticado por cartas lentas e um placar que ficou difícil de ler após uma mudança de interface |
| **Zero anúncios, sem moeda/VIP, sem login obrigatório** | Essencial | Anúncio em excesso é a queixa número 1: Blyts, MegaJogos, Copag Play e Truco Brasil. Login pelo Facebook que falha é queixa no MegaJogos ([App Store](https://apps.apple.com/BR/app/id641801046)) |
| **Regras desta mesa** (tela que mostra as regras escolhidas) | Essencial | É ali que as mesas brigam (seção 2.6) |
| **Sinais e frases só para o parceiro** | Muito desejável, **opcional pela sala** | O recurso mais citado: Truco Arena, Copag Play, Jogatina, Truco Animado. Ver seção 4.6 |
| **Mão de onze e mão de ferro com tela própria** | Muito desejável | Os maiores momentos de tensão |
| **Conferência do baralho** ou replay da mão no fim | Muito desejável | Acusação de "sempre as melhores cartas para uma dupla" no Copag Play, negada pelo desenvolvedor; o TabNews anuncia um "robô que não rouba" com embaralhamento verificável |
| **Bot para completar a mesa ou substituir quem saiu, sempre identificado** | Muito desejável | Queixa no Copag Play: mesmo online, "a gente acaba jogando com robôs" |
| **Bot que blefa às vezes** | Muito desejável | No Truco Animado, o robô só pede truco quando tem chance de ganhar: previsível |
| Falas prontas e emojis, com limite de envio | Muito desejável | Comum em todos; sem texto livre não há o que moderar |
| Placar da noite entre os mesmos amigos | Muito desejável | Combina com o "jogo entre amigos"; barato |
| Escolher ou sortear as duplas | Muito desejável | Cultura de mesa |
| Tutorial curto contra o bot | Muito desejável | O MegaJogos tem; as manilhas que mudam confundem o iniciante |
| Truco Mineiro | Muito desejável (depois da v1) | Segunda variante mais comum nos apps; cabe no mesmo motor |
| Gaúcho/argentino (envido e flor), 3×3, espectador, temas de baralho, estatísticas pessoais | Opcional | Pouco comum ou caro; o gaudério é raro até nos apps grandes |
| Jogar sozinho contra o bot, offline | Opcional | Exige um bot bom; não é o centro do LaGames |
| **Anúncios, moedas, VIP, passe** | **Evitar** | Queixa número 1 |
| **Ranking global e partida rápida com desconhecidos** | **Evitar** | Trazem bots disfarçados, salas vazias e moderação |
| **Chat de texto livre ou voz** | **Evitar** | Queixas de assédio, fotos impróprias e racismo sem resposta da moderação no Truco Brasil e no Blyts ([Reclame Aqui](https://www.reclameaqui.com.br/truco-brasil-truco-online/usuario-sofre-assedio-em-jogo-online-e-plataforma-nao-oferece-suporte_AbvlY-X2Jq3LtalA/)) |
| **Bot que finge ser humano** | **Evitar** | Queixa no Copag Play |
| **Punição pesada por abandono** | **Evitar** | O Smart Truco pune quem sai; entre amigos basta esperar e oferecer o bot |
| **Qualquer coisa parecida com aposta ou cassino** | **Evitar** | O comparativo alerta para apps de truco misturados com caça-níqueis |

---

## 4. Online justo: como fica no modelo de salas do LaGames

O ponto de partida já existe. Na Fase 3, as **regras puras rodam no servidor** (um Durable
Object da Cloudflare por sala), cada jogador recebe **uma visão só dele**, a sala tem **relógio
e prazo** (a ação `{tipo:'prazo'}` do autor `sala`), cada mensagem leva o **`agora` do
servidor** e a presença aparece como **●/○** (ver [../fase-3-papelito.md](../fase-3-papelito.md),
seções 2, 3 e 6). No Papelito, o texto do papelito nem chega ao celular de quem não deve ver.
**No Truco é igual: a mão dos outros nunca sai do servidor.**

### 4.1 O que cada celular recebe

- **Recebe:** as próprias 3 cartas, a vira (todos veem), as cartas já jogadas na mesa,
  quantas cartas cada um ainda tem, o placar, o valor da mão e o pedido em aberto.
- **Nunca recebe:** o resto do baralho nem a mão dos outros.
- **Carta encoberta** chega aos outros só como "coberta", sem valor.
- **O identificador da carta não pode entregar o valor** (o mesmo cuidado da Fase 3, seção 3.3).
- **Mão de onze:** a regra revela a mão do parceiro **só para aquela dupla**.
- **Mão de ferro:** nem o próprio dono da carta sabe o que tem até jogar. A visão dele mostra
  só "3 cartas viradas".

Resultado: quem abrir o DevTools só encontra o que teria direito de ver na mesa.

### 4.2 Embaralhar direito

O exemplo clássico do que dá errado é o pôquer online da ASF Software, no fim dos anos 1990: o
gerador era semeado pelos segundos desde a meia-noite e o algoritmo de troca era enviesado. Em
vez de todas as ordens possíveis, sobravam poucos baralhos, e dava para prever as cartas em
tempo real ([Scientific American](https://www.scientificamerican.com/article/how-the-math-of-shuffling-cards-almost-brought-down-an-online-poker-empire/),
[Arkin et al.](https://gwern.net/doc/cs/cryptography/2006-arkin.pdf)). A lição:

- **No servidor, usar `crypto.getRandomValues`**, que o Workers oferece como aleatório
  criptograficamente seguro ([Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)).
  Nunca `Math.random`, nunca semente pequena.
- **Fisher-Yates correto** (cada carta troca só com as posições ainda não embaralhadas) e
  sorteio do índice **por rejeição**, para não ter viés.
- **Embaralhar a cada mão** e guardar o baralho no estado da sala, nunca no celular.
- **Para as regras continuarem puras e testáveis:** o contrato já tem o sorteio no contexto
  (`ctx.aleatorio`, [../fase-1-salas.md](../fase-1-salas.md), seção 5), e nos testes um
  `aleatorio` fixo dá sempre o mesmo baralho. **Mas hoje o servidor passa `Math.random` como
  `ctx.aleatorio`** (`worker/sala.ts`, nas ações e no prazo). Para o Truco isso precisa mudar:
  a sala passa a sortear com `crypto.getRandomValues`. Como `aleatorio()` devolve um número
  quebrado em [0, 1), o sorteio sem viés por rejeição pede também um sorteio de inteiro
  (por exemplo `ctx.inteiro(n)`) ou uma semente grande; detalhe para o `truco-design.md`.

### 4.3 Conferir o baralho (opcional)

Técnica "compromisso e revelação" (*commit-reveal*): no começo da mão o servidor publica uma
"impressão digital" (hash SHA-256) da semente e do baralho; no fim, revela a semente, e qualquer
celular confere que a impressão bate e que as cartas saíram daquela ordem. É o esquema "provably
fair" usado por sites de pôquer com criptomoeda ([DeucesCracked](https://www.deucescracked.com/crypto-gambling/poker/provably-fair));
não achamos número de quantos sites o usam.

- **O que prova:** que o servidor não trocou o baralho no meio.
- **O que não prova:** que o servidor não espiou, porque ele vê tudo. Proteger também contra o
  próprio servidor exige "mental poker", em que cada jogador embaralha e cifra; é lento demais
  para jogo em tempo real ([Wikipedia](https://en.wikipedia.org/wiki/Mental_poker),
  [Golle](https://crypto.stanford.edu/~pgolle/papers/poker.html)). Entre amigos, com o servidor
  do próprio dono, não compensa.
- **Requisito técnico:** para a revelação servir de prova, o baralho tem de sair **da semente
  por uma conta determinística** (um gerador criptográfico com semente, não sorteios soltos), e
  a semente fica guardada no estado da sala sem nunca entrar em nenhuma `visao` antes da hora.
- **Efeito colateral no jogo:** revelar o baralho mostra também as cartas que **não** foram
  jogadas, inclusive as de quem correu. Na mesa real, quem corre esconde as cartas, e esconder é
  parte do blefe. Por isso a conferência só deveria abrir **no fim da partida**, nunca no fim de
  cada mão.
- **Custo:** baixo. Vale como botão discreto "Conferir o baralho" no fim da partida.

### 4.4 Lugares, vez e prazo

- **Lugares fixos de 0 a 3**, parceiros em frente: **0 e 2 contra 1 e 3**. O Pagat descreve a
  dupla em frente e o jogo girando no sentido anti-horário
  ([Pagat](https://www.pagat.com/put/truco_br.html)). O "mão" gira a cada mão.
- **O servidor só aceita a ação de quem está na vez**, ou da dupla que está respondendo a um
  pedido. Valida também se a carta é mesmo daquele jogador e se aquela dupla pode subir o pedido.
- **Cada vez tem um `fimEm`** marcado no relógio do servidor; a sala "acorda" no prazo.
- **Atenção técnica:** o Durable Object tem **um alarme só**; armar de novo substitui o
  anterior, e o alarme roda "pelo menos uma vez"
  ([Cloudflare](https://developers.cloudflare.com/durable-objects/api/alarms/)). A sala do
  LaGames já trata o alarme único (arma no menor entre o prazo do jogo e a limpeza; Fase 3,
  seção 2), mas a ação `prazo` do Truco precisa conferir se o prazo da vez atual chegou mesmo
  (`ctx.agora`) e se aquela vez ainda é a atual (com um **número de jogada**): um prazo
  repetido não pode fazer nada.
- **Prazo esgotado:**
  - na vez de jogar: o jogo joga **a menor carta** por ele;
  - num pedido sem resposta: a dupla **corre**;
  - na decisão da mão de onze: proposta, **corre** (dá só 1), a saída mais segura.
- A duração é decisão do dono. **Sugestão a calibrar jogando:** cerca de 30 s (é chute, não
  número medido).

### 4.5 Quem cai, quem chega, quem sai

O truco não tem como pular a vez de alguém, então esperar para sempre não serve. O que se vê no
mercado: trocar quem caiu por bot depois de alguns tempos esgotados
([exemplo](https://contra.com/p/UZoFrvkE-real-time-multiplayer-card-game-with-smart-matchmaking)),
jogar carta aleatória e devolver o lugar quando a pessoa volta
([exemplo](https://donkeycat.helpshift.com/hc/en/5-hosn-obe/faq/207-what-happens-if-i-lose-connection-during-an-online-game)),
ou tirar da mesa quem fica 1 minuto parado, como o Bridge Base Online
([BBO](https://help.bridgebase.com/hc/en-us/articles/1500007913502-Why-does-the-system-remove-me-from-a-table)).
A Board Game Arena discute que jogar no automático pode vazar informação
([BGA](https://en.boardgamearena.com/bug?id=41674)). Proposta em degraus:

1. **O jogador da vez ficou ○:** todos veem "Esperando Fulano" por uma graça curta.
   **Limite do modelo de salas:** ficar ○ não gera nenhuma ação para as regras (só muda a
   lista de jogadores), e um celular que some sem avisar só vira ○ depois de uns 60 s sem sinal
   ([../fase-1-salas.md](../fase-1-salas.md), seção 3.3). Então "parar o relógio na hora em que
   ele cai" não existe de graça. O jeito que cabe no que já temos: quando o prazo da vez
   esgota, a regra olha `ctx.jogadores`; se a pessoa está ○, em vez de jogar por ela, a mesa
   entra em "Esperando Fulano" (a graça). Parar o relógio no instante da queda exigiria a sala
   avisar as regras de mudanças de presença, algo novo no contrato.
2. **Passada a graça:** os presentes escolhem **Esperar** ou **Jogar por ele**. "Jogar por ele"
   liga um bot simples (joga a menor carta que ganha, senão a menor carta; **nunca pede truco**).
   É a mesma ideia da chamada Esperar/Passar da Fase 3.
3. **Quem volta retoma na hora** o mesmo lugar e a mesma mão: o lugar é da pessoa, não da conexão.
4. **Prazo esgotado com a pessoa presente (●):** o bot joga só aquela vez.
5. **Abandono de vez:** os presentes escolhem entre bot até o fim ou encerrar a partida.
   Sem punição.
6. **Chegou depois:** ninguém novo recebe cartas no meio da mão. Quem chega assiste vendo
   **só a mesa pública** (para não virar espião de um lado). Um lugar vago ou com bot pode ser
   assumido entre uma mão e outra. Na sala, quem entra vira mais um jogador da lista (até 16,
   Fase 1, seção 3.5); cabe às regras tratá-lo como espectador, como o Papelito já faz com quem
   chega depois do pote fechado (Fase 3, decisão F).

### 4.6 Sinais entre parceiros: o ponto mais delicado

Na mesa, os sinais combinados fazem parte do jogo. Falar de carta específica é proibido, mas
comentar vagamente a força da mão é aceito ([Pagat](https://www.pagat.com/put/truco_br.html)).
Os gestos tradicionais variam: piscar = zap, sobrancelha = copas, língua na bochecha =
espadilha, ponta da língua = pica-fumo, ombro = três; não há padrão oficial
([Focus GN](https://focusgn.com/brasil/sinais-do-truco)). **O detalhe que importa: na mesa, o
gesto acontece à vista de todos, e a outra dupla pode tentar "pegar" o sinal.**

Em celulares separados, o gesto some. Três caminhos:

| Opção | Como é | A favor | Contra |
|---|---|---|---|
| **A. Sinal ao parceiro** | Painel com os sinais tradicionais; só o parceiro vê o conteúdo. Os adversários veem "👀 Fulano fez um sinal" | É o que os apps fazem e o que os jogadores procuram (Truco Arena, Copag Play, Jogatina) | Perfeito demais: o adversário nunca consegue "pegar". É justo porque as duas duplas têm, mas muda o jogo |
| **B. Gesto à vista** | Menu de gestos (piscar, sobrancelha...) que **todos** veem, sem significado no app; cada dupla combina o código por fora | O mais fiel à mesa real | Pouco intuitivo; quem não combinou nada não usa |
| **C. Sem sinais** | Só o blefe dos pedidos | Truco "limpo", simples | Perde um pedaço da cultura |

**Recomendação:** opção da sala, com **A como padrão** (é o que o público espera e as duas
duplas ficam em igualdade) e **C** para quem quer o truco limpo. B fica como ideia para depois.
No mano a mano não há sinais (não há parceiro). **Frases nunca valem como pedido:** só o botão
grita truco.

### 4.7 Trapaças e o que fazer

| Risco | Mitigação |
|---|---|
| Espiar cartas pelo navegador | Visão por jogador (4.1) |
| Prever ou viciar o baralho | Aleatório seguro, Fisher-Yates sem viés, conferência do baralho (4.2, 4.3) |
| Jogar fora da vez, carta que não tem, dupla errada aceitando o truco | O servidor valida autor, vez, posse da carta e quem pode responder; o número da jogada descarta ações velhas |
| **Dois lugares no mesmo celular** | **Hoje não dá para impedir:** a identidade é por aba (duas abas = dois jogadores, de propósito, para testar; [../fase-1-salas.md](../fase-1-salas.md), seção 4.2). Entre amigos, fica como risco social; o jogo só não oferece um modo "passa o celular" |
| **Pegar o lugar de quem caiu para ver as cartas dele** | Hoje quem digita o nome de um jogador ○ retoma o lugar dele (Fase 1, seção 4.2, passo 2). No Papelito isso era brincadeira; **no Truco a pessoa veria a mão do outro** (e, na mão de onze, a do parceiro dele). Saídas possíveis: no Truco, retomar pelo nome só com o "sim" do anfitrião ou de quem está na mesa; ou aceitar o risco entre amigos. Mexe no shell/motor da sala. Decisão do dono (seção 9) |
| Dupla combinando por WhatsApp ou ligação | **Não há como impedir.** A pesquisa de bridge online diz que prevenir é muito difícil e propõe detecção estatística ([AAAI](https://ojs.aaai.org/index.php/AAAI/article/view/7531)). Entre amigos, a saída é social |
| Espectador passando informação | O espectador vê só a mesa pública |
| Cair de propósito para ganhar tempo | Graça curta, depois o bot |
| Relógio do celular adiantado | Todo prazo vale pelo relógio do servidor |
| Desconfiança de manipulação | Há reclamações desse tipo contra plataformas de truco ([Reclame Aqui](https://www.reclameaqui.com.br/mega-jogos-www-megajogos-com-br/mega-jogos-usuarios-reclamam-de-manipulacao-em-jogos-como-tranca-canastra-e-truco-mineiro_rc9NxHiL2-x_vGCG/)); a conferência do baralho responde |

### 4.8 Número de jogadores

Com 2 é mano a mano; com 4, duplas fixas. **Com 3 não dá:** o truco tradicional é de 2, 4 ou 6
([Pagat AR](https://pagat.com/put/truco_ar.html)), e o manifesto hoje diz `min: 2, max: 4`,
que o catálogo mostra como "2 a 4 jogadores". O tipo do manifesto (`{ min, max }`, em
`src/core/jogo.ts`) não sabe dizer "2 ou 4": ou ele ganha um formato novo (uma lista de números
aceitos), ou o texto fica "2 a 4" e quem barra o 3 são as regras. A sala também não usa o
`max` do manifesto como limite (o teto é 16, Fase 1, seção 3.5): **quem garante os 2 ou 4 é a
regra do Truco**, ao começar a partida. Proposta: o anfitrião escolhe **"Mano a mano"** ou
**"Duplas"**, a partida só começa com exatamente 2 ou 4, e o anfitrião arruma ou sorteia as
duplas antes. Um bot pode completar a mesa de 4 (decisão do dono).

---

## 5. Experiência no celular

### 5.1 A mesa (celular em pé)

```
┌─────────────────────────────────┐
│  NÓS 7 × 4 ELES    Vale 3   ⚙   │  placar sempre legível + valor da mão
│            [Parceiro]           │  mano a mano: aqui fica o adversário
│                                 │
│ [Adv. 1]    ┌────┐     [Adv. 2] │  anel aceso em quem está na vez
│             │vira│  ● ○ ·       │  vira + marcadores das 3 rodadas
│        cartas da rodada         │
│                                 │
│    ┌─────┐ ┌─────┐ ┌─────┐      │  as 3 cartas GRANDES, leque leve
│    │  ★  │ │     │ │     │      │  ★ = selo de manilha (desligável)
│    └─────┘ └─────┘ └─────┘      │
│  😀 Sinais        ( TRUCO! )    │  tudo no terço de baixo; TRUCO ≥ 72 px
└─────────────────────────────────┘
```

- **Vista de cima:** você embaixo, parceiro em cima, adversários dos lados.
- **Como a mão tem só 3 cartas, elas podem ser grandes:** cerca de 30% da largura cada, num
  leque leve, no terço de baixo.
- **Selo de manilha** nas cartas que são manilha naquela mão: ajuda muito no Paulista, onde as
  manilhas mudam toda mão. Pode ser desligado.
- **Marcadores das rodadas:** ganha, perdida, empate ("cangou").
- **Uma mão só:** num estudo com 1.333 observações, 49% das pessoas usavam o celular com uma mão
  (estudo de 2013: [UXmatters](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)).
  Todas as ações no terço de baixo, com troca para canhoto.
- **Alvos de toque** de no mínimo 48 dp ([Google](https://support.google.com/accessibility/android/answer/7101858))
  ou 44 pt ([Apple](https://developer.apple.com/design/tips)).
- **Tela acesa** durante a partida (reaproveitar `telaAcesa.ts` do Sudoku).

### 5.2 Jogar uma carta

- **Tocar levanta a carta** e mostra "Jogar"; **tocar de novo ou deslizar para cima joga**.
  Arrastar até a mesa também funciona. **Nunca joga com um toque só:** um toque único dispara
  jogadas sem querer ([discussão Unity](https://discussions.unity.com/t/designing-a-card-game-what-about-touches/561382)),
  e a prática comum é um toque que seleciona e um gesto que confirma, sempre do mesmo jeito
  ([exemplo](https://bjamba.github.io/teach-me-engineering/learn-godot/module-02-ui-input/lesson-02-touch-input.html)).
- **"Jogar coberta"** aparece como botãozinho ao lado da carta levantada, só quando a regra deixa
  (2ª e 3ª rodadas).
- Segurar a carta a amplia.

### 5.3 O grito e a resposta

- **Botão TRUCO** redondo e grande, no canto do polegar. O texto acompanha o momento:
  **TRUCO! → SEIS! → NOVE! → DOZE!**
- **Contra grito sem querer:** segurar ~0,4 s com um anel enchendo (como os botões SEGURE do
  Papelito). Alternativa: toque simples com "desfazer" de 1 s. Decisão do dono.
- **Ao gritar, todos os celulares ao mesmo tempo** mostram o carimbo "TRUCO!" em tela cheia, com
  tremor, o nome e a cor de quem gritou, o som e uma vibração longa no Android.
- **Só a dupla desafiada** recebe três botões grandes: **DESCE** (aceito), **CORRO** (com o custo
  escrito: "dá 1 tento") e **SEIS!**. Quem responder primeiro decide pela dupla. Uma barra mostra
  o prazo. A dupla que gritou vê "Esperando Fulano e Beltrano…".
- **Resultado** em carimbo curto: "DESCEU! Vale 3" ou "CORREU!".

### 5.4 Mão de onze e mão de ferro

- **Mão de onze:** tela própria, luz mais baixa. A dupla com 11 vê **as 6 cartas** (suas e do
  parceiro) e escolhe **JOGAR (vale 3)** ou **CORRER (dá 1)**. O botão de truco não aparece.
  A outra dupla vê "Eles estão decidindo…".
- **Mão de ferro:** as cartas de todos aparecem viradas, silêncio; cada uma se revela ao ser jogada.

### 5.5 Placar

- Número grande **"NÓS 7 × 4 ELES"** e o chip **"Vale 3/6/9/12"** durante a mão.
- Tradicionalmente os tentos eram contados com sementes ou feijões
  ([Pagat](https://www.pagat.com/put/truco_br.html), [Rulespal](https://www.rulespal.com/truco/brazil)):
  um pote de feijões por dupla, com cada feijão caindo ao marcar, é uma boa animação. (Fósforos
  são uma lembrança comum, mas não apareceram nas fontes.) Na direção "Boteco" (seção 6), o placar
  pode ser a giz, com os feijões ao lado.

### 5.6 Vibração, sons e acessibilidade

- **Vibração só no Android:** a Vibration API não existe no Safari do iPhone
  ([caniuse](https://caniuse.com/vibration)) e só funciona depois de um toque na página
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)). O Papelito já resolve
  isso mostrando a opção só quando o aparelho vibra.
- **Sons** destravados no primeiro toque e **Efeitos completos/reduzidos**, como no Papelito.
  Som e vibração sempre acompanham algo visível, nunca são o único aviso.
- **"Sua vez":** faixa na tela, vibração curta e um "tic". Os outros veem um cronômetro discreto.
- **Baralho de 4 cores** como opção (♠ preto, ♥ vermelho, ♣ verde, ♦ azul), usado no pôquer
  online para ler melhor em tela pequena ([Wikipedia](https://en.wikipedia.org/wiki/Four-color_deck)).
  Como vermelho e verde confundem no daltonismo mais comum, **o símbolo do naipe é sempre grande e
  nunca só a cor** (a lição do [UNO ColorADD](https://thedieline.com/blog/2017/9/26/the-first-card-game-for-the-colorblind-is-here-meet-uno-coloradd/)).
- Valor e naipe nos dois cantos; texto de no mínimo 16 px; contraste alto.

---

## 6. Identidade e "feeling"

### 6.1 Barulhento por natureza

O truco é blefe, grito e intimidação de brincadeira; de fora pode parecer uma briga feia
([Pagat](https://www.pagat.com/put/truco_br.html)). Gritar truco serve para intimidar, e o jogo é
feito de jogos mentais ([Tampere PlayLab](https://blogs.tuni.fi/playlab/toys-and-gadgets/the-art-of-trickery-and-deceiving-an-overview-of-the-card-game-truco/)).
**É o oposto do Sudoku "Caderno" e parente do Papelito "Bilhete".** Os pilares do Papelito
continuam valendo: cada toque responde na hora, o espetáculo fica para os picos, feito para a
mão, fechar no alto.

No Sul e no Prata, ao pedir truco recitam-se versos de provocação
([Diario UNO](https://www.diariouno.com.ar/sociedad/toma-asiento-al-conocer-los-mejores-versos-usar-el-truco-n1284512)),
e no Rio Grande do Sul o MTG regulamenta o truco cego como esporte campeiro
([MTG](https://www.mtg.org.br/wp-content/uploads/2020/06/Caderno-do-Pia-Novembro-de-2019.pdf)).

### 6.2 Três direções

**A) "BOTECO" (recomendada)**
- Mesa de plástico de bar amarela, parede de azulejo, placar **"NÓS | ELES" a giz** num
  quadro-negro, letreiro pintado à mão no estilo dos abridores de letras, tampinhas ou feijões
  como tentos.
- O boteco é descrito como lugar de encontro e afeto em volta da mesa de plástico
  ([Margem](https://margemcuradoria.substack.com/p/bar-boteco-ou-botequim-o-que-esta)), e a letra
  pintada à mão tem pesquisa séria por trás ([Pesquisa FAPESP](https://revistapesquisa.fapesp.br/abridores-de-letras-inserem-sotaque-proprio-no-espaco-publico/)).
- **A favor:** todo brasileiro reconhece na hora; é clara e diurna, então não se confunde com a
  mesa escura do Papelito; serve para bar e para quintal de família; o placar a giz é um ótimo
  palco para viradas.
- **Contra:** pode puxar para bebida e marca de cerveja. **Regra: nenhuma garrafa, rótulo, marca
  ou palavra de álcool.** A mesa é de bar, o assunto é o jogo. Para não virar clichê: detalhe
  autoral no letreiro e nas figuras.

**B) "CORDEL"**
- Xilogravura preta sobre papel-jornal com uma cor de acento; valetes, damas e reis como
  personagens gravados; pedidos como versos de desafio. A xilogravura já foi usada em cartas de
  baralho ([UFC](https://repositorio.ufc.br/ri/bitstream/riufc/41875/1/1995_art_fgccarvalho.pdf)).
- **A favor:** a mais autoral.
- **Contra:** lê como Nordeste, enquanto o truco de "seis" é forte no Sudeste e no Sul; risco de
  estereótipo, o mesmo apontado num estudo sobre o jogo Cangaço
  ([SBGames](https://sol.sbc.org.br/index.php/sbgames/article/view/45454)); traço fino some em
  carta pequena; clima mais solene que festivo.

**C) "FELTRO / GALPÃO"**
- Feltro verde ou couro e madeira de galpão, baralho espanhol.
- **A favor:** ótimo contraste para as cartas; fiel ao gaúcho.
- **Contra:** feltro verde lembra cassino, o oposto de "família"; o baralho espanhol estranha quem
  joga Paulista ou Mineiro; é a cara genérica dos apps de truco.

✅ **Recomendação: "Boteco", com um tempero do Cordel** só nos picos: o "TRUCO!" entra batido como
um carimbo de gravura. **Baralho francês com figuras próprias** (gente de bar, sem copiar a
Copag); os fabricantes historicamente evitam mexer nas figuras
([BNLData](https://bnldata.com.br/historia-do-baralho/)), então figuras redesenhadas já dão
identidade. O apelido da manilha (Zap, Copas, Espadilha, Pica-fumo) aparece como selo na carta.

### 6.3 Paleta e fontes (proposta, a medir como no Papelito)

| Token | Tom aproximado | Uso |
|---|---|---|
| Azulejo | `#0F3B33` | Fundo, parede |
| Mesa | `#F2BF2E` | Mesa de plástico amarela |
| Carta / tinta | `#FFF8EC` / `#1B1B1B` | Carta creme |
| Naipe vermelho | `#C62828` | Copas e ouros |
| Quadro / giz | `#22302B` / `#F2F0E6` | Placar |
| Nós / Eles | Duas cores bem separadas (ex.: azul e laranja) | Sempre com nome e símbolo, nunca só cor |

- A carta creme sobre a mesa amarela tem pouco contraste: **borda e sombra de 1–2 px**. A leitura
  da carta vem antes de tudo.
- **Fontes (OFL, hospedadas no app, só o subset latino):** uma de letreiro grossa para gritos e
  placar (candidatas: Bungee ou Alfa Slab One; evitar fontes de faroeste); **Nunito** na interface
  (parentesco com o Papelito) ou Atkinson Hyperlegible Next (já no Sudoku). Valor e naipe da carta
  desenhados em SVG. Logo desenhado à mão.

### 6.4 Tom, sons e momentos de pico

- **Textos curtos, provocadores e sobre a jogada, nunca sobre a pessoa.** Pedidos: "Truco!",
  "Seis!", "Nove!", "Doze!". Respostas: "Desce!", "Corri", "Seis, então!".
- **Sons sintetizados** (Web Audio, 0 KB, offline, como no Papelito;
  [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques)):
  embaralhar (estalos acelerando), dar cartas (flicks), bater carta (baque; mais forte em
  manilha, o zap com um tapa e eco), o grito como golpe percussivo + "uooo" de torcida feito de
  ruído (voz sintetizada soa robótica), seis/nove/doze cada vez mais agudos, aceito (acorde
  curto), correu (whoosh descendo, **sem risada**), mão de onze (ambiente abafado e coração lento,
  reaproveitado do Papelito), vitória (palmas e batucada). A técnica exata é sugestão, não está
  documentada nas fontes. Voz gravada própria pode vir depois.

| Pico | O que acontece |
|---|---|
| **TRUCO!** | Tela treme, carimbo, prazo para responder |
| **SEIS / NOVE / DOZE** | Carimbo maior "bate por cima" do anterior; escalada até o DOZE |
| **Desceu** | O valor da mão cresce no placar |
| **Correu** | As cartas de quem correu viram para baixo, sem zoeira automática |
| **Zap na mesa** | Tapa na mesa; manilha contra manilha, as cartas trombam |
| **Mão de onze** | Luz cai, cartas do parceiro aparecem, "decidam" |
| **Mão de ferro** | Tudo virado, silêncio |
| **Virada** | Quem perdia passa à frente: selo **"VIROU!"** a giz, irmão do selo do Papelito |
| **Fim** | Fanfarra de festa, palmas, batucada |

### 6.5 Zoeira com limite

- **Sem chat livre.** Só falas prontas ligadas ao momento do jogo, com intervalo entre elas e
  **silenciar por jogador**, como o Hearthstone ([Game Developer](https://www.gamedeveloper.com/design/focused-communication-and-communities-in-games)).
  A Roblox recomenda presets para a intenção de jogo, não para conversa
  ([Roblox](https://create.roblox.com/docs/chat/preset-system-guidelines)).
- **Até preset ofende:** o "What a save!" do Rocket League virou deboche
  ([TechRadar](https://www.techradar.com/news/dancing-taunts-and-teabagging-how-players-abuse-harmless-in-game-emotes)).
  Por isso, falas sobre a jogada e um limite de envio.
- **Intensidade escolhida pelo anfitrião:** "Família" (padrão, provocação leve) ou "Boteco"
  (mais ardida, com "Marreco!"). Nenhuma das duas tem palavrão, álcool, nem piada sobre corpo,
  origem, gênero ou sotaque.
- **Gírias regionais** (Paulista, Mineiro, Gaúcho) como pacotes opcionais, escritos por nós e
  revisados por alguém da região. Não são apresentadas como "tradicionais" sem fonte.

---

## 7. O que se reaproveita do LaGames

| Peça | De onde | Para quê |
|---|---|---|
| Salas, visão por jogador, prazo, `agora`, presença ●/○, Esperar/Passar | Fase 3 (Papelito) | Todo o online (seção 4) |
| Desbloqueio de áudio, sons sintetizados, Efeitos completos/reduzidos, vibração só onde há | Papelito | Grito, sons, picos |
| Botões SEGURE | Papelito | Botão TRUCO contra grito sem querer |
| Regra dos nomes de jogador, cores de time testadas para daltonismo | Papelito | Duplas Nós/Eles |
| `telaAcesa.ts` | Sudoku | Tela acesa na partida |
| Anfitrião que configura (decisão A) e quem chega depois só assiste (decisão F) | Fase 3 (Papelito) | Escolher modo e duplas; espectadores |
| **A mudar na sala:** `ctx.aleatorio` criptográfico (hoje `Math.random`); talvez retomar pelo nome com confirmação | `worker/sala.ts`, motor da sala | Embaralhar (4.2) e proteger a mão de quem caiu (4.7) |

---

## 8. Riscos e armadilhas

| Risco | Como evitar |
|---|---|
| **Regras que variam de mesa** e geram briga | Paulista pela Federação Paulista/UFFS; tela "Regras desta mesa"; poucos ajustes de casa |
| **Fontes em conflito** (empate triplo, mão de ferro, escada do Mineiro) | Escolha explícita em cada caso (2.6), escrita na tela de regras e nos testes |
| **Vazar cartas** para o celular errado | Visão por jogador; ids de carta sem valor; testes que conferem cada visão |
| **Baralho previsível ou viciado** | `crypto.getRandomValues` + Fisher-Yates sem viés (hoje a sala passa `Math.random`: trocar); conferência do baralho |
| **Lugar de quem caiu retomado por outro**, que passa a ver as cartas dele | Retomar pelo nome com confirmação da mesa, no Truco (4.7) |
| **Conferência do baralho entregando blefes** | Só no fim da partida (4.3) |
| **Desconfiança** ("o app dá as boas cartas para eles") | Conferência do baralho; bot sempre identificado |
| **Mesa travada** por quem caiu | Graça curta, depois Esperar / Jogar por ele (4.5) |
| **Alarme da sala disparando duas vezes** | Ação `prazo` idempotente, com número da jogada |
| **Grito de truco sem querer** | Segurar para gritar ou desfazer de 1 s |
| **Jogar carta sem querer** | Nunca um toque só |
| **3 jogadores entrando** | A regra só começa a partida com 2 ou 4; o texto do catálogo ajustado (4.8) |
| **Conluio por fora** (WhatsApp) | Não há como impedir; aceito como risco social entre amigos |
| **Zoeira que vira ofensa** | Sem chat livre, falas prontas, limite, silenciar, intensidade da sala |
| **Clima de bar puxando para álcool** ou marca | Regra de arte: nenhuma garrafa, rótulo, marca ou palavra de álcool |
| **Parecer cassino** | Sem feltro verde, sem moedas, sem apostas |
| **Cópia de arte** (figuras Copag, áudio de terceiros) | Figuras e sons próprios ou CC0 |
| **Vibração prometida no iPhone** | Só Android; som e imagem sempre equivalentes |
| **Iniciante perdido nas manilhas que mudam** | Selo de manilha e tutorial curto |
| **Bot ruim e previsível** | Bot simples só para substituir; bot que blefa é trabalho à parte, depois da v1 |
| **Fontes com limites:** Google Play vazio, Reclame Aqui bloqueado, poucas avaliações por app, regulamento do MTG inacessível | Tratar como indício; validar jogando com amigos |

---

## 9. Decisões do dono

### 9.0 O que o dono decidiu (20/12/2026)

**A premissa que muda tudo:** o Truco do LaGames é para jogar **todos juntos no mesmo lugar**,
cada um com o seu celular. Os sinais, a conversa e a bronca em quem demora acontecem ao vivo,
na mesa de verdade. O app só cuida das cartas, das regras e da graça.

| # | Decisão | Onde muda a recomendação da tabela abaixo |
|---|---|---|
| 1, 2, 2b, 7, 8, 8b, 9, 11, 12, 17, 18, 19 | **Aceitas como recomendadas.** Só Paulista; 2 ou 4 jogadores (quem sobra assiste); o anfitrião configura; empate nas três não pontua; mão de onze no mano a mano com as próprias 3 cartas; pedido que já daria o jogo não aparece; segurar para gritar; nunca um toque só para jogar; sons sintetizados; selo de manilha ligado; gírias neutras. Na 9, **melhor de 1 ou de 3**, padrão melhor de 1 | — |
| 3 | **Sem bot nenhum**, nem substituto | Muda: era "só o bot substituto" |
| 5 | **Sem relógio.** Ninguém joga pelo outro; só um aviso discreto "vez de Fulano". Quem demora leva bronca ao vivo | Muda: era prazo de ~30 s |
| 6 | **Quem cai faz o jogo parar** ("Esperando D") até voltar. Quem está só assistindo (ex.: E, o 5º celular) pode tocar **"Sentar no lugar de D"** e o jogo segue com E | Muda: não há bot nem "jogar por ele" |
| 6b | Entrar no lugar de quem caiu (pelo nome ou pelo botão) **é livre, mas sempre anunciado a todos** com carimbo: "Bem-vindo de volta, D" ou "E entrou no lugar de D". Se D volta depois, assiste ou pede o lugar de volta | Muda: sem pedir o "sim" da mesa; o aviso basta |
| 4 | **Sem sinais dentro do jogo.** Os sinais são físicos, à mesa; sinal pelo app daria chance ao outro time de interceptar e é estranho | Muda: era opção da sala |
| 13 | **Sem conferência do baralho.** Quem embaralha é o servidor e cada celular só recebe as suas cartas; trapaça entre jogadores não tem por onde. Fica só o sorteio criptográfico no servidor (barato) | Muda: era commit-reveal no fim |
| 14 | **Sem chat e sem falas prontas em texto. Com emojis e arremessos:** tocar num jogador e jogar nele um tomate, ovo, flor, chinelo, beijo..., que cruza a mesa em todas as telas com um barulhinho. Só efeito cômico: nunca cobre cartas nem botões, some em 1–2 s, tem intervalo mínimo entre arremessos e um botão para silenciar os sons | Muda: era falas prontas + emojis |
| 15 | **Identidade "Boteco"**, com o carimbo do Cordel nos picos. **Pode ter uma cervejinha, discreta** (ex.: um copo suado no canto da mesa, um porta-copo), sem poluir | Muda: era "zero álcool" |
| 16 | **Placar por cor de dupla, não "NÓS × ELES".** Cada dupla tem a sua cor, que aparece no placar, no nome dos jogadores e na borda da carta jogada. Cores distinguíveis por daltônicos (ex.: azul × laranja) e a sua dupla sempre embaixo, para a cor não ser a única pista. No mano a mano, uma cor por jogador | Muda |
| novo | **Segurar para ver:** com todos lado a lado, a mão fica escondida e só aparece enquanto o dedo segura a tela, para o vizinho não espiar | Novo |

#### Segunda rodada de decisões (20/12/2026) — vale sobre a tabela acima

| # | Decisão |
|---|---|
| 2 | **Só 4 jogadores, 2 duplas. Sem mano a mano** ("não dá para jogar truco com 2"). Quem sobra na sala assiste e pode ficar **de próximo** (fila para entrar na revanche ou num lugar vago) |
| 9 | **Partida única, melhor de 1** (até 12). No fim: **Revanche**. Antes da revanche o anfitrião pode mexer em quem joga e em que time cada um fica (e quem estava de próximo entra). Sem "melhor de 3" |
| 1 | **Só Paulista** na v1; o Mineiro entra depois sobre o mesmo motor |
| 8 | **Mão de ferro (11 a 11): às cegas de verdade.** Ninguém vê as próprias cartas, nem consegue abrir; na sua vez você escolhe **uma das cartas viradas** sem saber qual é. A mão de onze de uma só dupla segue o estudo (a dupla vê as 6 cartas e decide jogar ou correr) |
| 7 | **"Melou"** = a carta mais forte de cada dupla na vaza tem o mesmo valor. 1ª melou → leva quem ganhar a 2ª; 1ª e 2ª melaram → quem ganhar a 3ª; alguém ganhou a 1ª e a 2ª melou → quem ganhou a 1ª; 1 a 1 e a 3ª melou → quem ganhou a 1ª; as 3 melaram → ninguém pontua (quase impossível). Confirmado pelo dono, igual à UFFS |
| 8b | **Mão de onze de uma dupla só:** a dupla vê a própria mão e, por um **botão de trocar**, a mão do parceiro; decidem jogar (vale 3) ou correr (1 ponto aos adversários e dá de novo). Sem truco nessa mão |
| 11 | **Pedir truco tem que ser quase instantâneo**: a demora mata a intenção. Segurar ~0,4 s é demais. O botão responde a um toque firme (~0,15 s no máximo), bem longe das cartas |
| 18 | **Manilhas com brilho por força:** cada manilha tem o seu efeito, crescendo com a força (ouros < espadas < copas < paus/zap, ex.: o zap "pegando fogo"). Substitui o selo simples |
| 19 | **Só o vocabulário do jogo** (Truco!, Seis!, Corro, Aceito, manilha, zap...). Nada de gírias ou falas do app: quem conversa são as pessoas, ao vivo |

A tabela abaixo é a recomendação original, mantida como registro.

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Qual variante na v1?** | **Só Paulista** (vira, manilhas que mudam, escada 1-3-6-9-12, jogo a 12), pela Federação Paulista/UFFS. **Mineiro depois**, no mesmo motor. **Gaúcho** (baralho espanhol, envido, flor) numa fase própria, se um dia |
| 2 | **Quantos jogadores?** | **Exatamente 2 (mano a mano) ou 4 (duplas)**, escolhido pelo anfitrião; a regra só começa a partida assim. No catálogo: ensinar o manifesto a dizer "2 ou 4" (formato novo) ou manter "2 a 4". Sem 3; 6 (trios) talvez depois |
| 2b | **Quem configura e começa?** | **O anfitrião** (quem criou a sala), como no Papelito (Fase 3, decisão A): escolhe mano a mano ou duplas, arruma ou sorteia as duplas, ajusta as regras da casa, chama a revanche. Se sair, passa para o próximo presente |
| 3 | **Bots para completar a mesa?** | **Na v1, só o bot substituto** (quem caiu ou saiu), simples e sempre identificado. Completar a mesa de 4 com bot e jogar sozinho contra o bot: **depois**, quando houver um bot que blefe |
| 4 | **Sinais entre parceiros?** | **Opção da sala:** "Sinais ao parceiro" (padrão: sinais tradicionais que só o parceiro entende; os adversários veem que houve um sinal) ou "Sem sinais". Gestos à vista de todos ficam como ideia para depois |
| 5 | **Tempo por jogada e por resposta?** | Prazo da sala para jogar e para responder (**~30 s, a calibrar jogando**). Esgotou: joga a menor carta / a dupla corre / na mão de onze, corre |
| 6 | **Quem cai ou sai?** | Quando o prazo esgota e a pessoa está ○: graça curta "Esperando Fulano" → mesa escolhe **Esperar** ou **Jogar por ele** (bot). Quem volta retoma. Abandono: bot até o fim ou encerrar. **Sem punição**. (Parar o relógio no instante da queda pediria mudar o contrato da sala; 4.5) |
| 6b | **Retomar o lugar de quem caiu digitando o nome dele?** | Hoje a sala deixa (Fase 1, 4.2), e no Truco isso mostra as cartas do outro. Recomendo: **no Truco, retomar pelo nome pede o "sim" de alguém da mesa** (quem volta pela própria aba, com a chave, entra direto). Alternativa: aceitar o risco entre amigos |
| 7 | **Empate nas três rodadas?** | **Ninguém pontua** (UFFS). Os outros empates pela UFFS (2.4). Quem abre a rodada seguinte ao empate: quem abriu a empatada (Pagat) |
| 8 | **Mão de onze e mão de ferro?** | Mão de onze: a dupla vê as 6 cartas e escolhe Jogar (vale 3) ou Correr (dá 1); **sem botão de truco**. **No mano a mano** (nenhuma fonte trata): decide só com as próprias 3 cartas. Mão de ferro (11 a 11): todos às cegas, quem vence a mão vence a partida; se empatar, dá de novo |
| 8b | **Pedido que já daria o jogo?** | **Botão não aparece** (Pagat, Rulespal; a UFFS não trata) |
| 9 | **Regras da casa na v1?** | Poucas e visíveis em "Regras desta mesa": **melhor de 1 ou de 3 quedas**; sinais sim/não; zoeira Família/Boteco. Fixos: carta encoberta só na 2ª e 3ª; **sem** "guardar o seis"; **sem** espiar o parceiro antes de responder ao truco |
| 10 | **Escada do Mineiro** (quando vier) | Escolher uma: de 2 em 2 com mão de dez (fontes brasileiras, que nem concordam entre si: 2-4-8-10-12 na Wikipédia PT, 4-6-10-12 no Auditório Ibirapuera) ou 1-3-6-9-12 com mão de onze (Pagat, Rulespal). Recomendo **a de 2 em 2**, mas os números exatos só **depois de perguntar a quem joga Mineiro**; não decidir agora |
| 11 | **Como gritar truco?** | **Segurar ~0,4 s** (anel enchendo), lado trocável para canhoto. Carimbo em todos os celulares, no nível do Papelito |
| 12 | **Como jogar a carta?** | Tocar para levantar, tocar de novo ou deslizar para cima para jogar; arrastar também vale. **Nunca um toque só** |
| 13 | **Conferência do baralho?** | **Sim**, botão discreto **só no fim da partida** (*commit-reveal*), porque revelar mostra as cartas de quem correu. Exige trocar o `Math.random` da sala por aleatório criptográfico. Sem "mental poker" |
| 14 | **Interação entre jogadores?** | **Só falas prontas e emojis**, com limite e silenciar. Sem chat livre, sem voz |
| 15 | **Identidade?** | **"Boteco"** com o carimbo do Cordel nos picos; baralho francês com figuras próprias; zero álcool. Próximo passo: 2–3 logos e uma tela de mesa em SVG, como em `papelito-logos` e `sudoku-logos` |
| 16 | **Placar?** | "NÓS × ELES" a giz com feijões caindo; placar da noite entre os mesmos amigos |
| 17 | **Sons?** | **Só sintetizados** na v1 (0 KB). Voz gravada própria, talvez depois |
| 18 | **Ajudas ao iniciante?** | Selo de manilha **ligado por padrão** (desligável); baralho de 4 cores como opção; tutorial curto |
| 19 | **Gírias regionais?** | Pacote neutro padrão; regionais depois, revisados por alguém da região |

---

## 10. Fontes

**Regras e variantes**
- https://www.pagat.com/put/truco_br.html (truco brasileiro)
- https://pagat.com/put/truco_ar.html (truco argentino)
- https://pt.wikipedia.org/wiki/Truco
- https://en.wikipedia.org/wiki/Truco
- https://site-antigo-2025.uffs.edu.br/pastas-ocultas/bd/pro-reitoria-de-assuntos-estudantis/arquivos/regulamento-truco-paulista/@@download/file (regulamento UFFS, Federação Paulista)
- https://www.ict.unesp.br/Home/sobreoict/fundacoeseassociacoes/asfo/regulamento-de-truco-2019.pdf
- https://www.rulespal.com/truco/brazil
- https://www.auditorioibirapuera.com.br/qual-o-truco-oficial/ · https://www.auditorioibirapuera.com.br/qual-e-o-zap-no-truco/
- https://www.itatiaia.com.br/games/gaules-anuncia-transmissao-de-campeonato-de-truco-aberto-ao-publico/
- https://focusgn.com/brasil/como-jogar-truco-mineiro · https://focusgn.com/brasil/como-jogar-truco-paulista · https://focusgn.com/brasil/sinais-do-truco
- https://www.buscape.com.br/baralho/conteudo/como-jogar-truco
- https://www.jogatina.com/regras-como-jogar-truco-gauderio.html
- https://trucoonline.app.br/blog/truco-espanhol-gauderio
- https://www.osul.com.br/truco-gaucho-as-regras-no-sul-costumam-ser-diferentes/
- https://mtg.org.br/wp-content/uploads/2024/06/Regulamento-de-Esportes-Campeiros-2024.pdf (não acessível na pesquisa)

**Apps e jogadores**
- https://apps.apple.com/BR/app/id732850167 · https://apps.apple.com/au/app/truco-blyts/id732850167 (Blyts)
- https://apps.apple.com/BR/app/id641801046 (MegaJogos)
- https://apps.apple.com/BR/app/id904271979 (Copag Play)
- https://apps.apple.com/BR/app/id1123052458 (Truco Brasil)
- https://apps.apple.com/br/app/id1064941472 (Truco Animado)
- https://apps.apple.com/us/app/-/id1578919784 (Truco Arena)
- https://apps.apple.com/us/app/id6447994687?l=en-us
- https://apps.apple.com/us/app/truco-paulista/id490980969?l=zh · https://apps.apple.com/us/app/truco-argentino/id490975530
- https://www.taptap.io/app/34134893 (Jogatina)
- https://play.google.com/store/search?q=truco%20gauderio&c=apps&hl=pt_BR
- https://platoapp.com/pt/jogos/truco
- https://trucoonline.app.br/blog/melhores-apps-de-truco
- https://www.tabnews.com.br/rfoel/fiz-um-truco-11-num-boteco-3d-com-um-robo-que-nao-rouba-e-uma-campanha-pela-cidade
- https://www.reclameaqui.com.br/empresa/truco-brasil-truco-online/lista-reclamacoes/
- https://www.reclameaqui.com.br/truco-brasil-truco-online/usuario-sofre-assedio-em-jogo-online-e-plataforma-nao-oferece-suporte_AbvlY-X2Jq3LtalA/
- https://www.reclameaqui.com.br/mega-jogos-www-megajogos-com-br/mega-jogos-usuarios-reclamam-de-manipulacao-em-jogos-como-tranca-canastra-e-truco-mineiro_rc9NxHiL2-x_vGCG/
- https://marlvel.ai/apps/truco-blyts
- https://www.band.com.br/band-vale/noticias/truco-online-como-jogar-na-playtruco-a-melhor-plataforma-do-brasil-202512171024

**Online justo**
- https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- https://developers.cloudflare.com/durable-objects/api/alarms/
- https://www.scientificamerican.com/article/how-the-math-of-shuffling-cards-almost-brought-down-an-online-poker-empire/
- https://gwern.net/doc/cs/cryptography/2006-arkin.pdf
- https://www.deucescracked.com/crypto-gambling/poker/provably-fair
- https://en.wikipedia.org/wiki/Mental_poker · https://crypto.stanford.edu/~pgolle/papers/poker.html
- https://contra.com/p/UZoFrvkE-real-time-multiplayer-card-game-with-smart-matchmaking
- https://donkeycat.helpshift.com/hc/en/5-hosn-obe/faq/207-what-happens-if-i-lose-connection-during-an-online-game
- https://help.bridgebase.com/hc/en-us/articles/1500007913502-Why-does-the-system-remove-me-from-a-table
- https://en.boardgamearena.com/bug?id=41674
- https://ojs.aaai.org/index.php/AAAI/article/view/7531 · https://bb.jcconline.com/programs/adult/cheating_on_bbo/
- [../fase-3-papelito.md](../fase-3-papelito.md) · `src/games/truco/manifest.ts`

**Celular e acessibilidade**
- https://bjamba.github.io/teach-me-engineering/learn-godot/module-02-ui-input/lesson-02-touch-input.html
- https://forums.obsidian.net/topic/86346-swipedrag-vs-tap-and-how-i-lost-my-first-game
- https://discussions.unity.com/t/designing-a-card-game-what-about-touches/561382
- https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- https://support.google.com/accessibility/android/answer/7101858 · https://developer.apple.com/design/tips
- https://caniuse.com/vibration · https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate
- https://en.wikipedia.org/wiki/Four-color_deck
- https://thedieline.com/blog/2017/9/26/the-first-card-game-for-the-colorblind-is-here-meet-uno-coloradd/

**Feeling e identidade**
- https://blogs.tuni.fi/playlab/toys-and-gadgets/the-art-of-trickery-and-deceiving-an-overview-of-the-card-game-truco/
- https://www.diariouno.com.ar/sociedad/toma-asiento-al-conocer-los-mejores-versos-usar-el-truco-n1284512
- https://docs.google.com/document/d/1eXfoa9FDFcToGDojhXFsAex4_gCy5mYN/export?format=pdf
- https://www.mtg.org.br/wp-content/uploads/2020/06/Caderno-do-Pia-Novembro-de-2019.pdf
- https://margemcuradoria.substack.com/p/bar-boteco-ou-botequim-o-que-esta
- https://revistapesquisa.fapesp.br/abridores-de-letras-inserem-sotaque-proprio-no-espaco-publico/
- https://repositorio.ufc.br/ri/bitstream/riufc/41875/1/1995_art_fgccarvalho.pdf
- https://www.bemparana.com.br/noticias/brasil/livro-de-700-paginas-reune-centenas-de-capas-de-cordel/
- https://sol.sbc.org.br/index.php/sbgames/article/view/45454
- https://bnldata.com.br/historia-do-baralho/
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques · https://dev.opera.com/articles/drum-sounds-webaudio
- https://www.gamedeveloper.com/design/focused-communication-and-communities-in-games
- https://www.techradar.com/news/dancing-taunts-and-teabagging-how-players-abuse-harmless-in-game-emotes
- https://create.roblox.com/docs/chat/preset-system-guidelines
- https://www.gamedeveloper.com/design/gdc-riot-experimentally-investigates-online-toxicity
- [papelito-design.md](papelito-design.md) · [sudoku-design.md](sudoku-design.md)
