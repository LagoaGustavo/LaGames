# Palavras do jogo: relatório do filtro

Escrito por `gerar.mjs`. **Não edite:** mude os critérios e gere de novo. O porquê de cada regra está em
[docs/jogos/palavra-design.md](../../docs/jogos/palavra-design.md) (seção 9), e os créditos, em
[CREDITOS.md](CREDITOS.md).

**Resultado: 18.046 aceitas e 1.256 sorteáveis.**

## 1. Fontes

Baixadas em 22/12/2026, fora do repositório. Se um arquivo mudar, o script para.

| Arquivo | Bytes | SHA-256 |
|---|--:|---|
| [vero/pt_BR.aff](https://raw.githubusercontent.com/LibreOffice/dictionaries/master/pt_BR/pt_BR.aff) | 979.792 | `21d8ad2a769a60e17e2b5ea4ef11d4d593a58b9e2a82d642ef82d6a4c5523865` |
| [vero/pt_BR.dic](https://raw.githubusercontent.com/LibreOffice/dictionaries/master/pt_BR/pt_BR.dic) | 4.477.695 | `a38bfb26b68ece2834e79fe83e48d5792652970ace12db89d1b9674bf9933183` |
| [frequencia/pt_br_full.txt](https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/pt_br/pt_br_full.txt) | 9.882.799 | `533b3abaab3b1ea9cec7a150fc8aaf8d428c6f241979cc2224b7ee82f8a369b2` |
| [wikidata/lemas.csv](https://query.wikidata.org/sparql) | 410.007 | `fc8c534a44ac22f7f5475f7817520dded92bfc4df1bdf6651660c76b10bde47f` |

O `lemas.csv` é a resposta desta consulta ao Wikidata: `SELECT ?l ?lema ?cat WHERE { ?l dct:language wd:Q5146; wikibase:lemma ?lema; wikibase:lexicalCategory ?cat . FILTER(STRLEN(?lema)=5) } ORDER BY ?lema ?l`

## 2. Aceitas (valem como palpite)

O VERO tem 312.368 raízes e 25.829 regras. Expandido, dá 23.515 formas de 5 letras.

| # | Cai quem… | Chegaram | Caíram | Sobraram |
|---|---|--:|--:|--:|
| A1 | raiz com maiúscula: nome próprio ou sigla | 23.515 | 1.737 | 21.778 |
| A2 | hífen, apóstrofo, ponto, número ou letra de fora (à, ü, è, µ) | 21.778 | 861 | 20.917 |
| A3 | pedaço de verbo que só existe antes do hífen (CANTÁ-LO) | 20.917 | 1.530 | 19.387 |
| A4 | grafia antiga ou marcada como incorreta no próprio VERO (CORÔA, EXPÔR) | 19.387 | 8 | 19.379 |
| A5 | insulto contra grupos (bloqueadas.txt) | 19.379 | 13 | 19.366 |
| A6 | mesma chave de uma grafia mais comum (fica uma por chave) | 19.366 | 1.369 | 17.997 |

Depois **entram 49** escritas por nós (`acrescentadas.txt`): blush botox bugam bugar bugou busão chefs covid crush cuzão deprê deque detox drone email emoji facul fakes flopa flopo fodão gamer geeks grill hater karma kebab kombi lámen likes looks mozão nacho nudes peraí pesto posts print queer ramen reels refri sedan stand story tarot trend vibes vodka.
Total: **18.046**.

## 3. Sorteáveis (podem ser a resposta)

Partem das 17.997 que vieram do VERO. Cada palavra cai no **primeiro** critério que não cumpre. "Perdoadas" são as
que `excecoes.txt` deixa passar por aquele critério, com o motivo escrito lá.

| # | Cai quem… | Chegaram | Caíram | Sobraram | Perdoadas |
|---|---|--:|--:|--:|--:|
| S1 | plural de outra palavra (GATOS) | 17.997 | 3.378 | 14.619 | 4 |
| S2 | conjugação sem verbete próprio (SENTE) | 14.619 | 5.827 | 8.792 | 1 |
| S3 | feminino, diminutivo ou derivada sem verbete próprio (CLARA) | 8.792 | 821 | 7.971 |  |
| S4 | palavra de ligação, pronome ou contração (funcionais.txt) | 7.971 | 19 | 7.952 |  |
| S5 | também é nome próprio no VERO ou em nomes.txt (PORTO) | 7.952 | 175 | 7.777 | 9 |
| S6 | cara de estrangeira: k, w, y, sh, th, consoante dobrada, final raro (PIZZA) | 7.777 | 44 | 7.733 |  |
| S7 | tema que não entra: ofensa, violência, morte, doença, sexo, droga (evitar.txt) | 7.733 | 136 | 7.597 |  |
| S8 | outra grafia conhecida que só muda no acento (SÁBIA/SABIÁ) | 7.597 | 45 | 7.552 |  |
| S9 | pouco usada no Brasil | 7.552 | 5.941 | 1.611 | 97 |
| S10 | retirada na conferência, palavra por palavra (excecoes.txt) | 1.611 | 354 | 1.257 |  |
| S11 | família de mais de 6 que só mudam uma letra na mesma casa (_ENTE) | 1.257 | 1 | 1.256 |  |

**Números do filtro:** pouco usada é quem aparece menos de 0,3 vez a cada milhão de palavras de legenda. Outra
grafia concorre a partir de 0,03 (com acento, como CARNÊ) ou 0,1 (sem acento, como VICIO, se passar de 5,5%
do uso da principal: abaixo disso é acento esquecido na legenda, não outra palavra).

**Conferência palavra por palavra (S10):** 1.611 passaram pelos critérios automáticos e foram lidas uma por
uma, em três leituras (alfabética, alfabética de novo e por terminação; quem saiu numa não voltou). Na
revisão final, uma quarta leitura passou pelas que restavam. Saíram 354:
105 por obscura; 51 por sensível; 19 por nome próprio; 30 por estrangeira; 79 por feminino, plural ou conjugação; 11 por grafia duvidosa; 10 por regional; 49 por dúbia.

## 4. O que passou

| | |
|---|---|
| Total | 1.256 |
| Com letra repetida | 516 (41%) |
| Com acento ou cedilha | 227 (18%) |
| Com outra grafia no VERO, quase sem uso (SÉRIE/SERIE) | 101. O acerto vale pela chave, seja qual for a grafia |
| Por letra inicial | A 98 · B 87 · C 145 · D 42 · E 20 · F 95 · G 55 · H 16 · I 14 · J 20 · L 76 · M 79 · N 29 · O 25 · P 122 · Q 8 · R 66 · S 82 · T 99 · U 11 · V 58 · X 2 · Z 7 |
| Maior família (só muda uma letra na mesma casa) | 6, de no máximo 6 |

Famílias com 5 ou mais: `SAL_O` (5) · `_ARRA` (5) · `_ENDA` (5) · `_ENTE` (6) · `_OLAR` (6) · `_OMBO` (5) · `_ORTE` (5).

**60 ao acaso** (semente fixa): ajuda aluno arder atlas banda bando baobá borda botar canto choro claro corpo cueca durão fênix final frade friso funil gelar geral germe gongo gruta jogar lavar leigo letra lítio mania metal monte museu nicho polir praga prata preço rojão ruela rugir ruína rural sabre selva sépia sobra sócio sopão sorte surfe tanga tapar tecer torso trato turbo verso vital

## 5. Tamanho dos módulos

Ficam em `src/games/palavra/palavras/`.

| Arquivo | Bytes | Com gzip |
|---|--:|--:|
| `aceitas.ts` | 48.095 | 21.606 |
| `sorteaveis.ts` | 8.936 | 4.574 |
| `leitor.ts` | 819 | 493 |

## 6. Amostras do que caiu

Em ordem alfabética. Servem para ver se um critério corta o que não devia.

**A1, ao acaso:** Amasa André Anrão Bahia CXXXI Ch.B. DCCCV DCCII DCXLV DXLVI Delma Gabão Hidai Ipira Irati Jabal Joanã Maíra Múcio Muçum Sesai Soure Strip Sudão Tônia Vasti Zabai Zacai Zélia Zidim

**A2, ao acaso:** ago-a aia-a aia-o ara-a biol. códs. coe-a cyat. dpto. egíp. epig. ere-o fisc. gráf. infl. ling. malh. obst. ofid. opo-o opos. rói-o roo-o sagr. sua-o teol. univ. vers. zio-o zool.

**A3, ao acaso:** acadá acidá aiuná apodá aripá assuá cantá cerrá cessá clipá dragá durmo gaitá gretá lampá lucrá mediá mirrá pactá pervê polpá pregá reteá siflá sulcá tostá tutiá vastá vozeá vultá

**A4, ao acaso:** corôa depôr expôr garôa impôr repôr socio supôr

**A5.** Sem amostra aqui: a lista está em `criterios/`.

**A6, ao acaso:** abobó acoço apeto bágua boçal émula espuí farés gajés guiço iaçás içara jaças lacar maçal malês maúla moera naiás oquês pagãs pirai puçás roera sapes sedem soara soror torém troiã

**S1, ao acaso:** asmas atais buias chaus ditas dopas eluas fures gages gajos galãs gazas gimos iúlos macus muxos navas niais pacas peris pipas pitus pivôs rafes sacas teias tenes tuvis vetes zulas\
**S1, entre as mais conhecidas:** ambos armas caras delas deles essas esses estas estes fomos fotos horas jamés jesus meses nomes novas novos olhos paris pelas pelos quais somos temos todas todos vezes vidas vocês

**S2, ao acaso:** alaje coroo culpo densa diria erava fixai flime gavem grili impôs impou irdes lavem malei marro mocei pelei raiou ramou rarou rasga serre surre trona undem ustam valai varem visei\
**S2, entre as mais conhecidas:** achei deixe desde devia disse estão estou ficou filha fique foram fosse gosta havia houve matou podem podia posso quero sabia sendo seria sinto sobre tenha tenho teria vamos venha

**S3, ao acaso:** abagi abapo acobu aitau áziga bapta bespa boêla coesa gocha guria lênea lícia licta munga násea ozola párea pílea pília pucha régia reida revez sarga tiona tudra úrcea vintã xorda\
**S3, entre as mais conhecidas:** acesa aérea alemã anita dante desta exata gêmea gorda grata índia laura louca lúcia mesma morta muita nessa nesta nossa óbvia ótima outra plena pouca ruiva super tanta única vossa

**S4, ao acaso:** algum aonde daqui desse deste disso disto donde entre minha nesse neste nisso nisto nosso outro porém tchau vosso\
**S4, entre as mais conhecidas:** algum aonde daqui desse deste disso disto donde entre minha nesse neste nisso nisto nosso outro porém tchau vosso

**S5, ao acaso:** asura ávila berta butua catar china congo curie dafne dalai diana enomo irene jango jorge lélia londo lorca marta mauro mirzá mucum nepal núria odedé rodão rúbio tonia unido valdo\
**S5, entre as mais conhecidas:** adele angel césar china clara diana erica greta irene japão jessé jorge judas longa maria mariô marta marte miami óscar porto romeu russo salém silva sofia suíça unido valia vénus

**S6, ao acaso:** awuna bezoo boope boorá caput chopp crack ethos geena henry leeia light mezzo moogo neera nyhan nylon pizza plush poone reboo robot round skate split stilb toona tutti veeme weber\
**S6, entre as mais conhecidas:** atroo break caput chopp crack enjoo ethos flash geena henry hobby khmer light mezzo neera nylon pizza plush quark qubit reboo robot round short skate split spray sushi tutti weber

**S7.** Sem amostra aqui: a lista está em `criterios/`.

**S8, ao acaso:** ânimo barca bordo breve cáqui carne chato chica choca coçar cópia edito glacê hindi ímpar máfia manto óbvio ópera passe platô pólio rádio retém rúpia saque sutil troca troco xerox\
**S8, entre as mais conhecidas:** agora ânimo barca bordo breve carne chalé chato coçar cópia forro hindi máfia manga manto marco média metrô mútua óbvio ópera passe pique rádio saque sítio sutil troca troco vídeo

**S9, ao acaso:** adaba alfol alhar anamo arbim biene céleo chola cioto coevo copto craca eluir fitol gáfio guito lício malar nengo neura nicti oteca pereá piina pruga rague torar uaipi únsia zimbo\
**S9, entre as mais conhecidas:** arimã bimbo bocha bucho carte corsa curro dopar doula durex fermi finta fisco ganja genoa gondo macro malvo pachã rígel santé sifão tatsu tempe tiete tonho tordo torgo trela visom

**S10, ao acaso:** álamo alter ataca ativa baixa basco basta begum borla corso coupé danar gases íamos legba maple minor padma parca parir persa píper remix rosca tâmil telex tento tíner viril visco

**S11, ao acaso:** molar
