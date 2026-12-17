# Sudoku — Estudo antes do design

> **O que é este documento:** tudo o que precisamos saber sobre Sudoku antes de desenhar e
> codar o jogo: regras e vocabulário, como gerar tabuleiros, como medir a dificuldade, quais
> funcionalidades os melhores apps têm, os facilitadores visuais e o "feeling" que queremos.
> Termina com as **decisões do dono** (seção 9).
>
> Base: 4 pesquisas (geração, dificuldade, funcionalidades dos apps, interface) e **1
> protótipo** em JavaScript, sem dependências, com números medidos (gerador, prova de
> solução única, avaliador de dificuldade e benchmarks). As fontes estão ao lado de cada
> afirmação e reunidas na seção 10. Passou por uma revisão crítica: números conferidos contra
> as saídas do protótipo e as afirmações duvidosas conferidas nas fontes.
> Status: ✅ aprovado pelo dono como base (decisões na seção 9; aba Config na 6.10). O design,
> também aprovado, está em [sudoku-design.md](sudoku-design.md); onde os dois diferem em detalhe
> (por exemplo o layout da 6.6), vale o design. Plano de construção:
> [../fase-4-sudoku.md](../fase-4-sudoku.md).

---

## 1. Resumo em 10 linhas

1. **O jogo:** Sudoku clássico 9×9, um celular, um jogador, **100% offline**.
2. **Tabuleiros gerados no próprio celular, na hora**, com um motor nosso (sem biblioteca).
   O protótipo gera, prova que a solução é única e classifica um puzzle em **~1 ms** no PC.
3. **Dificuldade pelas técnicas de raciocínio exigidas, nunca pelo número de pistas.** O
   número de pistas quase não tem relação com a dificuldade sentida.
4. **5 níveis** (Fácil, Médio, Difícil, Especialista, Mestre), cada um definido pela técnica
   mais difícil que o puzzle exige. Nada que exija "chute": esses puzzles são descartados.
5. **Puzzle do dia** igual em todos os celulares, sem servidor, por semente da data.
6. **O pedido do dono vira o centro da interface:** ao tocar uma célula, a linha, a coluna e
   a caixa ganham um tom leve, e os números iguais ficam em negrito, inclusive nas anotações.
7. **Ajudas que tiram o trabalho braçal, sem tirar o desafio:** anotações, limpeza
   automática de anotações, número esgotado bloqueado no teclado, "foco do número", dicas que
   ensinam a técnica.
8. **Sem punição:** sem limite de 3 erros, sem vidas, sem anúncios. Conflitos sempre visíveis;
   checar contra a solução só se o jogador quiser.
9. **Clima oposto ao do Papelito:** calmo e focado. Sons de lápis e sino, recompensas curtas
   que nunca travam o toque, uma só celebração no fim.
10. **Um único "cérebro" (o avaliador lógico)** serve para três coisas: classificar o puzzle,
    dar dicas e avisar quando há um número errado.

---

## 2. As regras e o vocabulário

**A regra é uma só:** preencher a grade 9×9 com números de 1 a 9 de modo que **nenhum número
se repita** em nenhuma linha, coluna ou caixa. Alguns números já vêm escritos.

| Termo | O que é |
|---|---|
| **Célula** (casa) | Um dos 81 quadradinhos |
| **Linha / coluna** | 9 células na horizontal / vertical |
| **Caixa** (bloco, quadrado) | Cada um dos 9 quadrados 3×3, separados pelas linhas grossas |
| **Unidade** | Uma linha, coluna ou caixa: cada uma tem os 9 números exatamente uma vez. São 27 unidades |
| **Vizinhas** | Células que "se enxergam" (mesma linha, coluna ou caixa). Cada célula tem 20 |
| **Faixa / pilha** | Grupo de 3 linhas (faixa) ou 3 colunas (pilha) que formam uma fileira de caixas |
| **Pista** (dado) | Número que já vem impresso. Não pode ser mudado |
| **Candidato** | Um número que ainda *pode* ir numa célula vazia sem quebrar a regra |
| **Anotação** (lápis, nota) | Candidatos que o jogador escreve pequenininho na célula para lembrar |
| **Solução única** | Só existe um jeito de completar a grade. **Todo puzzle sério tem exatamente uma solução**: é isso que permite resolver só por lógica |
| **Puzzle mínimo** | Puzzle em que nenhuma pista pode ser tirada sem que apareça uma segunda solução |
| **Técnica** | Um padrão de raciocínio que permite colocar um número ou eliminar um candidato (seção 4.2) |
| **Conflito** | O mesmo número duas vezes na mesma unidade: quebra visível da regra |
| **Erro** | Um número diferente do da solução, mesmo sem conflito visível |
| **Folga** | Quantas jogadas simples existem ao mesmo tempo. Muita folga = o jogador sempre tem por onde seguir |
| **Semente** | Um número que fixa a sequência de sorteios: mesma semente, mesmo puzzle, em qualquer aparelho |
| **ms, média, p99** | Nas medições: ms = milésimo de segundo; p99 = 99% das vezes ficou abaixo desse valor; máx = o pior caso visto |

**Números de fundo (curiosidade útil):**

- Existem cerca de **6,67 × 10²¹** grades completas válidas, ou ~5,47 bilhões
  "essencialmente diferentes" (contando trocas de números, linhas e colunas como a mesma)
  ([Wikipedia: Mathematics of Sudoku](https://en.wikipedia.org/wiki/Mathematics_of_Sudoku)).
  Nunca vamos repetir um puzzle sem querer.
- **O mínimo de pistas para solução única é 17.** Uma busca exaustiva por computador não achou
  nenhum puzzle de 16 pistas ([McGuire, Tugemann e Civario, 2012](https://arxiv.org/abs/1201.0749)).
  É uma prova por força bruta, não uma demonstração matemática clássica
  ([SudokuWiki](https://www.sudokuwiki.org/Print_17_Clue_Proof)).

---

## 3. Como gerar tabuleiros

### 3.1 O caminho em 4 passos

```
1. Grade completa  →  2. Tirar pistas (sem perder a solução única)  →  3. Avaliar  →  4. Aceitar ou tentar de novo
```

**1. Grade completa.** Preenche as 81 células uma a uma; em cada uma testa os números ainda
permitidos em ordem embaralhada e volta atrás quando trava (*backtracking*). Para ser rápido,
cada linha, coluna e caixa guarda um "mapa de bits" dos números já usados, e a célula escolhida
é sempre a que tem menos opções (*MRV*, "menos valores restantes").
- Medido: **0,07 ms** por grade no protótipo (p99 0,12 ms); a pesquisa de geração mediu
  0,01–0,02 ms com outra implementação. Os dois são desprezíveis.
- Esse método é rápido, mas não sorteia de forma comprovadamente uniforme entre todas as grades
  possíveis ([DeSalvo](https://arxiv.org/abs/1502.00235)). **Para um jogo isso não importa:**
  nenhum jogador percebe. O viés que pesa de verdade está no passo 2: Berthier mostrou que
  tirar pistas assim favorece puzzles com menos pistas e mais fáceis do que a média "real"
  ([Berthier](https://arxiv.org/pdf/1111.4083)). Para nós isso também é inofensivo, porque o
  passo 3 mede cada puzzle e o passo 4 só aceita o nível pedido.

**2. Tirar pistas.** Percorre as células em ordem aleatória; tira o número e roda um
**contador de soluções que para ao achar a 2ª**. Se achou 2, devolve o número. Uma passada
por todas as células já produz um puzzle mínimo. É o ciclo descrito por Andrew Stuart, autor
do SudokuWiki ([PDF](https://www.sudokuwiki.org/Sudoku_Creation_and_Grading.pdf)), e o que o
benchmark do tdoku usa para validar unicidade ([tdoku](https://t-dillon.github.io/tdoku/)).
- O "Dancing Links" de Knuth ([arXiv](https://arxiv.org/abs/cs/0011047)) é a solução clássica
  de livro, mas **no 9×9 o backtracking com bits + MRV é mais simples e rápido o bastante**,
  como no resolvedor de Norvig ([norvig.com](https://norvig.com/sudoku.html)).

**3. Avaliar.** Um resolvedor "humano" (seção 4) tenta resolver o puzzle só com técnicas
lógicas, da mais simples para a mais difícil, e registra cada passo.

**4. Aceitar ou tentar de novo.** Se o puzzle caiu no nível pedido, serve. Se não, gera
outro. É o que HoDoKu e a biblioteca `sudoku-core` fazem
([HoDoKu](https://hodoku.sourceforge.net/en/docs_cre.php),
[sudoku-core](https://github.com/komeilmehranfar/sudoku-core)).

### 3.2 Simetria (a "cara de jornal")

Tirar as pistas em pares espelhados pelo centro (a célula *i* junto com a 80−*i*) deixa o
desenho das pistas simétrico com giro de 180°, como nos jornais. É **só estética**: não muda a
lógica ([QQWing](https://qqwing.com/instructions.html),
[Stuart](https://www.sudokuwiki.org/Sudoku_Creation_and_Grading.pdf)). Um detalhe: com
simetria, o puzzle fica "mínimo por pares" (nenhum *par* pode sair), mas às vezes uma pista
sozinha ainda poderia sair. Por isso sobram umas 3 pistas a mais.

Medido no protótipo (sem alvo de pistas; amostras de 400 e de 1.000 puzzles):

| | Sem simetria | Com simetria 180° |
|---|---|---|
| Tempo total (grade + tirar pistas + avaliar), média | **1,16 ms** (p99 3,4–4,0; máx 7,3) | **0,62–0,63 ms** (p99 1,4–1,6; máx 3,0) |
| Checagens de unicidade por puzzle | 81 | 41 |
| Pistas | média **24,4** (21–28) | média **27,6** (22–33) |
| Saem com técnicas simples (só "únicos") | 37–42% | 65–69% |

**Conclusão:** a simetria é mais bonita, gera 2× mais rápido e dá puzzles um pouco mais
fáceis (mais pistas). O custo é que os níveis do meio ficam mais raros, mas como cada
tentativa leva menos de 1 ms, isso não pesa (seção 4.5).

Regra de bolso conhecida: um puzzle com solução única precisa ter pelo menos **8 números
diferentes** entre as pistas; com só 7, os dois que faltam podem trocar de lugar
([Wikipedia](https://en.wikipedia.org/wiki/Mathematics_of_Sudoku),
[Stuart](https://www.sudokuwiki.org/Sudoku_Creation_and_Grading.pdf)). O contador de soluções
já pega isso sozinho.

### 3.3 Parar cedo: o número de pistas controla a *folga*, não a técnica

Se a remoção para num número-alvo de pistas, o puzzle fica com mais "jogadas óbvias"
disponíveis a cada momento. Medido no protótipo (com simetria, 300 puzzles por alvo):

| Pistas | Nível | Células resolvíveis logo no início | Média por passo | Tempo |
|---|---|---|---|---|
| 46 | 100% Fácil | 24,4 | 14,3 | 0,25 ms |
| 40 | 99,7% Fácil | 21,0 | 13,4 | 0,29 ms |
| 36 | 99,7% Fácil | 16,2 | 11,2 | 0,31 ms |
| 32 | 92% Fácil | 12,3 | 8,8 | 0,38 ms |
| 28 | 79% Fácil | 8,5 | 6,8 | 0,46 ms |

("Células resolvíveis logo no início" = quantas células já têm um "único" disponível no
começo; "média por passo" = a mesma conta, em média, ao longo da partida. É a folga.)

Uso: **o nível Fácil não precisa ser mínimo.** Parar em ~36–40 pistas dá um Fácil
confortável; o "como" do raciocínio continua só com técnicas simples. Mesmo assim, **o Fácil
também passa pelo avaliador**: com 40 pistas, 1 em 300 ainda exigiu uma técnica do Mestre.

### 3.4 Gerar na hora × banco de puzzles

| | Gerar na hora | Banco pré-gerado | Híbrido |
|---|---|---|---|
| Variedade | Infinita | Limitada (o jogador pode reconhecer) | Grande |
| Custo no celular | Milissegundos (medido abaixo) | Zero | Zero |
| Tamanho do app | ~0 | 81 caracteres por puzzle (1.000 ≈ 81 KB) | Pequeno |
| Dificuldade | Na escala do nosso avaliador | Calibrada por quem gerou | — |

**O medo era que os níveis altos fossem raros demais para gerar na hora.** Na literatura,
puzzles realmente difíceis são raros: na distribuição estimada por Berthier para puzzles
mínimos, só cerca de 0,1% ficam nos níveis mais altos da escala dele
([arXiv](https://arxiv.org/pdf/1111.4083)); Stuart diz que cerca de 1 em 5.000 puzzles que gera
resiste a toda a lógica dele ([PDF](https://www.sudokuwiki.org/Sudoku_Creation_and_Grading.pdf)).
Mas **os nossos níveis param bem antes desse extremo**, e o protótipo mediu a busca "gerar até
acertar o nível" (40 buscas por nível, PC, puzzles mínimos):

| Nível pedido | Sem simetria: tentativas / tempo médio (pior tempo), em ms | Com simetria: tentativas / tempo médio (pior tempo), em ms |
|---|---|---|
| Fácil | 2,3 / 2,3 ms (6) | 1,5 / 0,7 ms (3) |
| Médio | 7,2 / 6,9 ms (21) | 13,6 / 5,9 ms (40) |
| Difícil | 13,8 / 12,7 ms (82) | 37,1 / 16,1 ms (59) |
| Especialista | 19,3 / 18,8 ms (81) | 21,6 / 9,0 ms (30) |
| Mestre ("Extremo" no protótipo) | 5,8 / 5,7 ms (24) | 8,7 / 3,6 ms (16) |

**E no celular?** Não medimos num celular real. O protótipo mediu o próprio PC com o
processador rebaixado pelo Windows (um núcleo lento), que ficou **~4–5× mais lento** (laço de
calibração: ~22 ms normal, ~95 ms rebaixado); com essa margem, o pior caso observado (82 ms)
vira ~0,35–0,4 s, e a média fica em dezenas de ms. Um celular simples pode ser mais lento que
isso: é uma estimativa, não uma medição.

✅ **Recomendação:** gerar na hora, **num Web Worker** (fora da linha que desenha a tela),
mantendo **um puzzle pronto de reserva** por nível enquanto o jogador joga. **Sem banco** na
v1. Se o teste no celular real surpreender, o plano B é o híbrido: um pacote pequeno gerado
no build pelo **nosso próprio** gerador e avaliador, e a cada uso uma transformação aleatória
(trocar os números, embaralhar linhas dentro da faixa, faixas, colunas, transpor) que mantém a
dificuldade lógica e faz o puzzle parecer novo ([Berthier](https://arxiv.org/pdf/1304.1628)).

Bancos públicos existem, mas não precisamos: o **Sudoku Exchange Puzzle Bank** (domínio
público, ~894 mil puzzles com nota SE)
([GitHub](https://github.com/grantm/sudoku-exchange-puzzle-bank)) e um conjunto de 3 milhões
(CC0), cuja nota mede o esforço do computador e não o humano
([OpenML](https://www.openml.org/api/v1/json/data/43476)).

### 3.5 Puzzle do dia por semente

- **Semente** = a data local (`AAAA-MM-DD`) passada por um hash, alimentando um gerador de
  números aleatórios com semente (`mulberry32` ou `sfc32`, apontados como os melhores em JS
  por velocidade e qualidade: [bryc/PRNGs](https://github.com/bryc/code/blob/master/jshash/PRNGs.md)).
  O protótipo já faz isso: mesma semente, mesmo puzzle.
- Para dar **o mesmo puzzle em todos os celulares**:
  1. todo sorteio passa pelo gerador com semente (nunca `Math.random`);
  2. **nenhum limite de tempo** pode mudar o resultado (a `sudoku-core` desliga o limite
     quando há semente justamente por isso:
     [sudoku-core](https://github.com/komeilmehranfar/sudoku-core));
  3. **versionar o algoritmo**: mudar o gerador muda os puzzles do dia.
- Cuidado aprendido com o Good Sudoku: no lançamento, alguns diários saíram **sem solução**
  ([148Apps](http://www.148apps.com/sudoku/good-sudoku-review/)). O nosso diário passa pela
  mesma prova de unicidade que qualquer outro puzzle.

### 3.6 Bibliotecas prontas (só como referência)

| Biblioteca | Licença | Serve para |
|---|---|---|
| `sudoku-core` | MIT | A melhor referência: níveis por técnica, semente, dicas com casas a destacar ([GitHub](https://github.com/komeilmehranfar/sudoku-core)) |
| `sudoku-gen` | MIT | Embaralha puzzles-semente ([GitHub](https://github.com/petewritescode/sudoku-gen)) |
| `sudoku.js` | MIT | Dificuldade só pelo número de pistas: exemplo do que **não** fazer ([GitHub](https://github.com/robatron/sudoku.js)) |
| QQWing | **GPL-2.0** | Não copiar: GPL contaminaria o código do LaGames ([qqwing.com](https://qqwing.com/instructions.html)) |
| Gerador de Berthier | **GPL-3.0** | Idem ([GitHub](https://github.com/denis-berthier/Controlled-bias_Sudoku_generator_and_collection)) |

✅ **Recomendação:** motor próprio em `src/games/sudoku/`, sem dependência. O protótipo (~1.000
linhas, com testes) mostra que é pequeno. Ele está em
[prototipos/sudoku/](../../prototipos/sudoku/), fora do app (não entra no build): serve de ponto
de partida quando a construção começar.

---

## 4. Como medir a dificuldade

### 4.1 Por que não pelo número de pistas

| Evidência | Correlação com a dificuldade |
|---|---|
| Pelánek: número de pistas × tempo real de resolução, em 2 sites (~700 a ~1.100 puzzles por site, em média ~130 e ~1.300 pessoas por puzzle) ([arXiv](https://arxiv.org/abs/1403.7373)) | 0,25 / 0,27 (fraca) |
| Pelánek: esforço de "chute" do computador (backtracking) × tempo humano | 0,16 / 0,25 (pior ainda) |
| Pelánek: técnica mais difícil exigida (nota SE) × tempo humano | 0,70 / 0,86 |
| Pelánek: combinação de 4 medidas (técnica mais difícil, soma do esforço dos passos, uma medida de Fowler e a folga) | **0,84 / 0,95** |
| Berthier: pistas × nota (SE ou a escala dele) em 1 milhão de puzzles mínimos ([arXiv](https://arxiv.org/pdf/1111.4083)) | 0,12 |
| Medição da pesquisa de geração: pistas × nível lógico em 3.000 puzzles mínimos | 0,079 (nula) |

Existem puzzles de 17 pistas muito fáceis e puzzles com 30 pistas extremos
([SudokuWiki](https://www.sudokuwiki.org/Print_Introduction)); dos ~49 mil puzzles conhecidos
de 17 pistas, 45% saem só com "únicos" ([tdoku](https://t-dillon.github.io/tdoku/)). No
protótipo, entre puzzles mínimos, a média de pistas de cada nível varia no máximo ~1,6 e sem
tendência: o nível mais difícil não tem menos pistas que o mais fácil. A biblioteca `sudoku.js`
define o nível só pelas pistas (Fácil 62, Insano 26)
([GitHub](https://github.com/robatron/sudoku.js)): é exatamente o que a pesquisa desaconselha.

**O que funciona:** um **resolvedor humano** que, a cada passo, aplica a técnica mais simples
disponível. A dificuldade sai de três medidas:

1. **Teto:** a técnica mais difícil que foi necessária. É o critério da escala SE
   ([FAQ do Sudoku Explainer](https://github-wiki-see.page/m/SudokuMonster/SukakuExplainer/wiki/SE121---FAQ)).
2. **Soma:** pontos por passo (técnicas difíceis valem mais), como o HoDoKu
   ([HoDoKu](https://hodoku.sourceforge.net/en/docs_cre.php)). O Sudoku of the Day cobra mais na
   *primeira* vez que uma técnica aparece ([sudokuoftheday](https://www.sudokuoftheday.com/difficulty)).
3. **Folga:** quantas jogadas simples existem a cada momento. Pelánek mede algo parecido, que
   chama de "dependência": a média de jogadas simples disponíveis nos primeiros 20–30 passos.
   Muitas jogadas ao mesmo tempo = fácil; um gargalo com uma só saída = difícil. Stuart
   rejeita puzzles fáceis com um único gargalo difícil
   ([PDF](https://www.sudokuwiki.org/Sudoku_Creation_and_Grading.pdf)).

**Solução única não garante resolução lógica.** Um puzzle pode ter uma só solução e mesmo
assim exigir tentativa e erro. Por isso o gerador checa as duas coisas.

### 4.2 As técnicas, da mais simples à mais difícil

"SE" é a nota da técnica na escala do Sudoku Explainer: a tabela do FAQ vai de 1,0 a ~10, e
acima de 9,5 ficam as cadeias aninhadas, sem teto fixo (os puzzles mais difíceis conhecidos
chegam a 11,9) ([FAQ](https://github-wiki-see.page/m/SudokuMonster/SukakuExplainer/wiki/SE121---FAQ)).
Os pontos do HoDoKu são os padrões do código dele
([Options.java](https://sourceforge.net/p/hodoku/code/HEAD/tree/HoDoKu/trunk/src/sudoku/Options.java)).
Descrições detalhadas: [HoDoKu](https://hodoku.sourceforge.net/en/techniques.php),
[SudokuWiki](https://www.sudokuwiki.org/Strategy_Families).

| Técnica | Em uma frase | SE | HoDoKu (nível, pontos) | Nível LaGames |
|---|---|---|---|---|
| **Último que falta** (*full house*) | A unidade tem só uma célula vazia: ela recebe o número que falta | 1,0 | Easy, 4 | Fácil |
| **Único escondido** (*hidden single*) | Numa unidade, um número só cabe em uma célula | 1,2 (caixa) / 1,5 (linha/coluna) | Easy, 14 | Fácil |
| **Único nu** (*naked single*) | A célula só tem um candidato possível | 2,3 | Easy, 4 | Fácil |
| **Candidatos travados** (*pointing / claiming*) | Dentro de uma caixa, o número só pode estar numa linha (ou o contrário): ele sai do resto dessa linha (ou caixa) | 2,6 / 2,8 | Medium, 50 | Médio |
| **Par / trio nu** | 2 (ou 3) células de uma unidade só aceitam os mesmos 2 (ou 3) números: eles saem do resto da unidade | 3,0 / 3,6 | Medium, 60 / 80 | Difícil |
| **Par / trio escondido** | 2 (ou 3) números só cabem nas mesmas 2 (ou 3) células: os outros candidatos dessas células saem | 3,4 / 4,0 | Medium, 70 / 100 | Difícil |
| **X-Wing** | Um número só tem 2 lugares em cada uma de 2 linhas, alinhados num retângulo: ele sai do resto dessas colunas | 3,2 | Hard, 140 | Especialista |
| **Swordfish / Jellyfish** | O mesmo, com 3 / 4 linhas | 3,8 / 5,2 | Hard, 150 / 160 | Especialista |
| **XY-Wing** (Y-Wing) | Três células de 2 candidatos (um "pivô" e duas "pinças"): o número comum às pinças sai de quem enxerga as duas | 4,2 | Hard, 160 | Especialista |
| **XYZ-Wing** | Variante em que o pivô tem os 3 candidatos | 4,4 | Hard, 180 | Especialista |
| **Quadra nua / escondida** | Pares e trios com 4 células | 5,0 / 5,4 | Hard, 120 / 150 | Especialista |
| Skyscraper, 2-String Kite, Empty Rectangle (e W-Wing, que usa 2 números) | Padrões curtos que ligam duas linhas/colunas pelos lugares de um número | sem nome próprio no SE: ele os acha como ciclos/cadeias X (6,5 ou mais) | Hard, 120–150 | Especialista (a implementar) |
| **Coloração simples** | Pinta com 2 cores as células onde um número tem só 2 lugares; uma cor contraditória cai | idem (6,5 ou mais) | Hard, 150 | Mestre |
| **Retângulo único** (*unique rectangle*) | Usa a garantia de solução única para evitar um "retângulo mortal": 4 células em 2 linhas, 2 colunas e 2 caixas com os mesmos 2 candidatos, que poderiam trocar entre si e dar 2 soluções | 4,5–5,0 | Hard, 100 | Mestre |
| **XY-Chain / X-Chain** (curtas) | Cadeia de células ligadas cujas pontas provam uma eliminação | 6,5–7,5 | Unfair, 260 | Mestre |
| Cadeias forçadas, Nishio, força bruta | Supõe um valor e segue as consequências: é **tentativa e erro organizada** | 7,0–10+ | Extreme, 500+ | **Nunca** |

Pelánek descreve a busca por tentativa como trabalhosa, sujeita a erro e sem graça
([arXiv](https://arxiv.org/abs/1403.7373)). Por isso: **o gerador descarta todo puzzle que o
avaliador não fecha dentro do teto do nível.**

**Detalhe importante: os facilitadores mudam a dificuldade.** O SE acha o único escondido mais
fácil que o único nu (no papel, procurar onde um número cabe é natural). O HoDoKu lembra que,
com candidatos à vista na tela, o único nu fica trivial
([HoDoKu](https://hodoku.sourceforge.net/en/tech_singles.php)). Destacar os números iguais
também torna o único escondido quase visual. **Regra:** a dificuldade é sempre medida no modelo
"papel, sem ajudas"; as ajudas são escolhas do jogador.

### 4.3 As escalas conhecidas

| Escala | Níveis | Como mede |
|---|---|---|
| **Sudoku Explainer (SE)** | Easy 1,0–1,2 · Medium 1,5 · Hard 1,7–2,5 · Fiendish 2,6–6,0 · Diabolical 6,2+ | Teto (técnica mais difícil). Os mais difíceis conhecidos chegam a 11,9 ([lista](https://sw-amt.ws/sudoku/doc/_build/html/potential-hardest-sudokus.html)). Limitação: duas versões equivalentes do mesmo puzzle podem levar notas diferentes ([Berthier](https://arxiv.org/pdf/1304.1628)) |
| **HoDoKu** | Easy, Medium, Hard, Unfair, Extreme | Soma de pontos; o nível nunca fica abaixo do passo mais difícil ([docs](https://hodoku.sourceforge.net/en/docs_cre.php)) |
| **SudokuWiki** | Kids, Gentle, Moderate, Tough, Diabolical, Extreme | Soma normalizada ([Grading](https://www.sudokuwiki.org/Grading_Puzzles)) |
| **Sudoku of the Day** | Beginner a Diabolical, faixas que se sobrepõem | Soma, com a 1ª vez de cada técnica mais cara ([difficulty](https://www.sudokuoftheday.com/difficulty)) |
| **Good Sudoku** | 6 níveis (na versão Good Sudoku+) | Diz quais técnicas cada nível exige e deixa treinar cada uma ([App Store](https://apps.apple.com/app/id1551669399), [MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/)) |
| **Sudoku.com, NYT** | 6 e 3 níveis | **Não achamos** documentação de como classificam |

O próprio FAQ do SE avisa que **não existe escala padrão**: cada app tem a sua. Vamos ter a
nossa, descrita pelas técnicas.

### 4.4 A proposta de níveis do LaGames

| Nível | Técnicas permitidas (o teto) | Outros critérios | Faixa aproximada |
|---|---|---|---|
| **1. Fácil** | Só "únicos" (último que falta, único escondido, único nu) | **Não mínimo:** ~36–40 pistas, muita folga | SE ≤ 2,3 |
| **2. Médio** | + candidatos travados | Puzzle mínimo; exige ao menos 1 candidato travado **ou** tem pouca folga | SE ≤ 2,8 |
| **3. Difícil** | + pares e trios (nus e escondidos) | Exige ao menos 1 par ou trio | SE ≤ 4,0 |
| **4. Especialista** | + X-Wing, Swordfish, Jellyfish, XY-Wing, XYZ-Wing, quadras (e depois Skyscraper, Kite, W-Wing, Empty Rectangle) | Exige ao menos 1 técnica deste nível | SE ≤ ~5,4 |
| **5. Mestre** | + coloração simples, retângulo único, XY-Chain / X-Chain curtas (até ~6 células) | Exige ao menos 1 técnica deste nível | SE ≤ ~7 |
| *Descartado* | Cadeias forçadas, Nishio, força bruta (o "Além" do protótipo) | — | — |

- As faixas SE são o nosso mapeamento, não um padrão de mercado, e não são contínuas: X-Wing
  (3,2) e Swordfish (3,8) ficam no Especialista mesmo com nota dentro da faixa do Difícil, e os
  padrões de um número só (Skyscraper, coloração) levam nota SE alta (6,5+) apesar de serem
  fáceis de enxergar com os facilitadores. **O que define o nível é a nossa lista de técnicas.**
- **Ordem de tentativa = ordem dos níveis.** O avaliador tenta as técnicas em ordem e usa a
  primeira que funciona. No protótipo a ordem segue o SE, então o X-Wing (Especialista) é tentado
  antes do par escondido (Difícil); quando os dois funcionavam, o puzzle subia de nível à toa.
  Refazendo com a ordem por nível, 5 de 2.000 puzzles mudaram de Especialista para Difícil.
  Efeito pequeno, mas o motor final deve tentar todas as técnicas de um nível antes de qualquer
  técnica do nível seguinte.
- **Mestre com cadeias curtas:** a proposta limita as cadeias a ~6 células (mais humano); o
  protótipo mediu o Mestre com XY-Chain de até 13 células. Na revisão, limitar a 6 células fez
  só ~4% dos puzzles Mestre virarem "Além" (6 de 153 sem simetria, 5 de 131 com simetria, em
  1.000 puzzles cada): o limite curto quase não custa nada.
- **Dentro de cada nível**, uma pontuação somada (estilo HoDoKu, 1ª vez mais cara) + a folga
  média dos primeiros 20–30 passos ordenam os puzzles: evita um "Fácil travado" e um
  "Difícil bobo". Os limites de folga **não têm referência pública**: calibrar jogando.
- **Exigir a técnica do nível** (e não só permitir) é o que o HoDoKu faz para não servir um
  Difícil que sai com únicos ([docs](https://hodoku.sourceforge.net/en/docs_cre.php)).
- Degraus suaves importam: há reclamação de salto grande demais entre Difícil e Expert no
  Brainium ([App Store](https://apps.apple.com/us/app/-/id418044512)).

### 4.5 O que o protótipo mediu

O avaliador do protótipo implementa 16 técnicas básicas + 3 extras (retângulo único tipo 1,
coloração simples, XY-Chain de até 13 células) e confere a cada passo que nenhuma técnica
colocou número errado nem eliminou o candidato certo (2.000 puzzles testados).

**Como os puzzles mínimos se distribuem** (amostra de 400 com semente 2026 / 1.000 com semente
777; com simetria, "mínimos por pares"; o "Extremo" do protótipo corresponde ao nosso Mestre):

| Nível | Sem simetria | Com simetria 180° |
|---|---|---|
| Fácil | 37,3% / 41,5% | 65,3% / 68,9% |
| Médio | 11,8% / 12,5% | 6,5% / 7,1% |
| Difícil | 7,5% / 6,3% | 2,5% / 2,4% |
| Especialista | 7,5% / 6,0% | 4,8% / 4,7% |
| Mestre | 17,8% / 16,3% | 11,3% / 9,3% |
| Descartado ("Além") | 18,3% / 17,4% | 9,8% / 7,6% |

O que isso ensina:

- **Todos os níveis são encontrados em menos de 20 ms em média** no PC (tabela da seção 3.4).
  O mais "caro" com simetria é o Difícil: 37 tentativas, ~16 ms.
- **As asas e cadeias são muito mais comuns que os peixes grandes:** em 400 puzzles, X-Wing
  apareceu em 26, Swordfish em 2, Jellyfish e quadras em nenhum; XY-Wing em 57 e XY-Chain em 59.
  Na v1, o Especialista pode viver sem Jellyfish e quadras.
- **8–18% saem "Além"** mesmo com as 3 extras: são descartados (o gerador tenta de novo). Um
  nível acima do Mestre exigiria implementar mais técnicas antes.
- Só com o conjunto básico, 17–36% travariam: **as 3 técnicas extras cortam o "Além" pela
  metade**, por isso valem já no Mestre.
- Teste com um puzzle famoso: o de Arto Inkala (21 pistas) tem a solução única provada em
  1,5 ms, mas o avaliador não consegue dar nenhum passo: sai "Além", como esperado. O exemplo
  da Wikipédia sai Fácil em 51 passos.

---

## 5. Funcionalidades

Levantamento dos apps de referência: **Good Sudoku** (Zach Gage), **Sudoku.com** (Easybrain, o
mais popular), **Brainium**, **NYT Games**, **Not Evil Sudoku**, **SudokuWiki**, **SudokuPad /
Cracking the Cryptic**, **Apparent Sudoku**, **GNOME Sudoku** e **HoDoKu** (fontes em cada linha
e na seção 10). As classes:

- **Essencial:** sem isso o jogo parece amador.
- **Muito desejável:** o que faz o jogo parecer caprichado.
- **Opcional:** para entusiastas ou para depois.
- **Evitar:** o que os jogadores mais odeiam.

| Funcionalidade | Classe | Por quê |
|---|---|---|
| **Célula primeiro, depois o número** | Essencial | Num estudo com 18 pessoas, foi mais rápido e o preferido, sem diferença de erros ([Sommervold et al., HCII 2020](https://dblp.uni-trier.de/rec/conf/hci/SommervoldONNS20.html)) |
| **Modo pincel** (número primeiro: trava um número e toca várias células) | Muito desejável | Tem fãs fiéis (Number Painting do Brainium, Speed Demon do Not Evil); há reclamação quando o modo muda sozinho ([Brainium](https://apps.apple.com/us/app/-/id418044512), [Not Evil](https://apps.apple.com/us/app/id1529290990)) |
| **Anotações manuais** em grade 3×3 de posição fixa | Essencial | Todo app sério tem; posição fixa (1–3 em cima, 4–6 no meio, 7–9 embaixo) ajuda a enxergar pares ([OnSudoku](https://onsudoku.com/how-to-solve-sudoku/notes-pencil-marks/)) |
| **Limpar anotações** ao colocar um número | Essencial, **sempre ligado (não é opção)** | Tira trabalho braçal; Apple, NYT e Not Evil fazem ([Apple](https://support.apple.com/guide/news/iph7f8229dd1/mac)) |
| **Preencher anotações** (todas, de uma vez) | Muito desejável | Debate se é "trapaça"; os criadores do Good Sudoku defendem automatizar o que não é a habilidade treinada ([Academia](https://www.academia.edu/75467374/Case_Studies_in_Game_Based_Complex_Learning), [Vice](https://www.vice.com/en/article/good-sudoku-is-making-me-good-at-sudoku)). Fica registrado no resultado |
| **Desfazer ilimitado** (número + anotações limpas juntos) | Essencial | Universal; o HoDoKu alerta que apagar um número não devolve as anotações ([HoDoKu](https://hodoku.sourceforge.net/en/docs_play.php)) |
| Refazer | Muito desejável | Barato e esperado |
| **Recomeçar o mesmo puzzle** | Muito desejável | Volta às pistas, zera o tempo; comum nos apps e barato |
| **Primeira partida: as regras numa tela** e dicas de gesto na hora certa | Muito desejável | O público do LaGames inclui quem nunca jogou; o Good Sudoku espalha dicas de ajuda pelo jogo ([MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/)) |
| Desistir e ver a solução | Opcional | Fecha a partida sem frustração; conta como não resolvida |
| **Voltar ao último ponto resolvível** | Muito desejável | O Good Sudoku avisa quando o tabuleiro ficou sem solução e volta ([MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/)); evita o desânimo de um erro antigo |
| **Apagar**; pistas imutáveis e visualmente diferentes | Essencial | Reclamação no Brainium: notas caindo por engano em pistas ([App Store](https://apps.apple.com/us/app/-/id418044512)) |
| **Conflitos visíveis** (repetição na unidade) | Essencial | É só a regra; não entrega a solução ([NYT](https://thenewyorktimeshelpcenter.helpjuice.com/30467696592148-Sudoku)) |
| Checar contra a solução ao digitar | Muito desejável, **desligado por padrão** | Ligado, estraga a dedução de quem quer jogar puro |
| Botão "Verificar agora" | Muito desejável | Checagem sob demanda, como no NYT |
| **Dica em degraus** (onde olhar → qual técnica → mostrar e aplicar) | Essencial | Good Sudoku e HoDoKu são a referência; dica que só preenche não ensina. Precisa conhecer as técnicas do nível mais alto, senão sobra "tentativa e erro" (crítica de 2025 ao Brainium) |
| Área "Aprender" com as técnicas | Muito desejável (depois da v1) | Liga dificuldade e aprendizado, como o Good Sudoku ([App Store](https://apps.apple.com/app/id1551669399)) |
| **Número esgotado bloqueado**: com os 9 no tabuleiro, a tecla fica apagada e não coloca mais | Essencial | Decisão do dono: no lugar do contador de quantos faltam (que Sudoku.com e Sudoku Extreme mostram), o teclado só impede o 10º — que nunca poderia estar certo ([Easybrain](https://sudokuios.easybrain.com/hc/en-us/articles/360000896351-How-do-I-know-that-a-certain-number-has-been-placed-in-all-the-necessary-cells)) |
| **Cronômetro** com opção de esconder | Essencial | Apple e Not Evil deixam esconder ([Apple](https://support.apple.com/en-ge/guide/iphone/iph9b53d2906/ios)) |
| **Pausa automática ao sair do app** | Essencial | Usuários do Mister Sudoku pediram de volta ([App Store](https://apps.apple.com/gb/app/mister-sudoku/id369602654)) |
| Tabuleiro coberto durante a pausa | Muito desejável | Convenção do GNOME e da Lovatts ([GNOME](https://bugzilla.gnome.org/show_bug.cgi?id=732779)) |
| **Salvar a cada jogada e continuar** | Essencial | Todos os apps retomam; usa o `kit.save` que já existe |
| **Níveis por técnica** | Essencial | Seção 4 |
| Puzzle do dia (offline, por semente) | Muito desejável | NYT, Good Sudoku e Sudoku.com têm; viável sem servidor (seção 3.5) |
| Estatísticas locais por nível (jogos, melhor tempo, média, sem dicas) | Muito desejável | A colunista da Vice achou motivador ver dicas e tempos ([Vice](https://www.vice.com/en/article/good-sudoku-is-making-me-good-at-sudoku)) |
| Sequência diária (*streak*) | Opcional, suave | Sem punição nem notificação de culpa: Gage fala em fugir de padrões que fazem o jogador se perguntar por que ainda joga ([Six Colors](https://sixcolors.com/post/2024/08/interview-game-developer-zach-gage-on-pile-up-poker-and-resisting-dark-patterns/)) |
| Conquistas | Opcional | Se houver, de aprendizado ("primeiro X-Wing!"), não de repetição |
| Anotações de canto + centro, cores nas células, seleção múltipla | Opcional | Recurso de entusiasta (SudokuPad); complica um app casual ([sudokupad.app](https://sudokupad.app)) |
| Teclado mostra só os números válidos | Opcional, desligado | O Good Sudoku faz isso; o revisor do MacStories achou que parece um pouco trapaça ([MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/)) |
| Celular deitado / tablet | Opcional | Tabuleiro de um lado, teclado do outro; o foco da v1 é o celular em pé |
| Modo desafio "3 erros" | Opcional | Como modo separado, nunca no principal |
| Claro/escuro seguindo o sistema | Essencial | NYT segue o sistema |
| Sons e vibração sutis, desligáveis | Muito desejável | Elogio central ao Good Sudoku ([MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/)) |
| Botões grandes e espaçados | Essencial | Queixas de toque errado punido no Sudoku.com ([App Store](https://apps.apple.com/us/app/sudoku-com-number-games/id1193508329)) |
| **Limite de 3 erros no modo principal**, vidas, energia | **Evitar** | A queixa mais recorrente do Sudoku.com: após 3 erros, a "segunda chance" é ver anúncio ([App Store GB](https://apps.apple.com/gb/app/sudoku-com-number-puzzle/id1193508329)) |
| Anúncios, dica paga, pontuação que pune toque errado | **Evitar** | Listas de "melhores apps" destacam "sem anúncios" como diferencial ([Gaming Route](https://gamingroute.com/best-sudoku-apps/)) |
| Puzzle sem solução única | **Evitar** | Quebra o contrato do jogo (o caso do diário do Good Sudoku) |

---

## 6. Facilitadores visuais e usabilidade

### 6.1 O pedido do dono (e o padrão do mercado)

> Ao selecionar um quadrado, ver a linha vertical e horizontal, para localizar facilmente
> outros números iguais, e os iguais ficarem meio em negrito.

É exatamente o que os melhores apps fazem, e usuários pedem quando falta
([NYT](https://thenewyorktimeshelpcenter.helpjuice.com/30467696592148-Sudoku),
[Apparent Sudoku](https://apps.apple.com/app/id1518508009),
[KDE, pedido](https://bugs.kde.org/show_bug.cgi?id=510411),
[GNOME](https://help.gnome.org/users/gnome-sudoku/stable/highlighting.html.en)). A proposta:

- **Tocar uma célula com número:**
  - a **linha e a coluna** (a "cruz") ganham um tom leve;
  - a **caixa** ganha um tom ainda mais leve (as linhas grossas já a contornam);
  - **todos os números iguais** ficam **em negrito (peso 800)**, com fundo azulado e um anel fino;
  - **as anotações com aquele número também acendem** (negrito + bolinha atrás). Isso é uma
    lacuna comum: o app do Cracking the Cryptic só acendia um tipo de anotação
    ([App Store](https://apps.apple.com/dk/app/classic-sudoku/id1488838275)).
- **Tocar uma célula vazia:** só a cruz e a caixa.
- Os iguais **não** acendem a própria cruz: isso poluiria. Para "onde esse número ainda pode
  ir?" existe o **foco do número** (6.2).
- A troca de destaque é instantânea (≤ 100 ms, sem animação longa;
  [NN/g](https://www.nngroup.com/articles/animation-duration/)).

**Seis estados com prioridade fixa** (o primeiro que valer ganha):

| # | Estado | Fundo | Forma (além da cor) |
|---|---|---|---|
| 1 | Selecionada | Azul claro | Borda interna de 2,5 px |
| 2 | Conflito | Rosado | Número vermelho + **triângulo no canto** |
| 3 | Mesmo número | Azulado | **Peso 800** + anel fino |
| 4 | Anotação igual | — | Só aquela anotação: peso 800 + bolinha |
| 5 | Linha e coluna | Tom leve | — |
| 6 | Caixa | Tom mais leve | — |

Os tons de fundo são sutis de propósito (1,1 a 1,7:1 contra a célula); por isso **cada estado
importante tem uma forma própria**, como pede a WCAG para estados de seleção
([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)), e funciona
para daltônicos. Tudo sai de uma função que calcula o estado de cada célula a cada desenho.

### 6.2 Foco do número: "onde este número ainda pode ir?"

Inspirado no Modo Foco do Good Sudoku (citado nas reviews junto com as anotações;
[MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/),
[Vice](https://www.vice.com/en/article/good-sudoku-is-making-me-good-at-sudoku)) e no filtro
por número do HoDoKu ([manual](https://hodoku.sourceforge.net/en/docs_play.php)).

- **Segurar uma tecla do teclado** liga o modo pincel e o foco daquele número.
- Todos os iguais ficam em negrito; as células onde o número **não pode** ir recebem um véu;
  **as possíveis ficam limpas** (e as que têm a anotação dele acendem).
- É **sob demanda**, nunca fixo: é a varredura que o jogador faria com os olhos, sem dar a
  resposta.

### 6.3 Pistas × números do jogador

| | Pista (dada) | Digitado pelo jogador |
|---|---|---|
| Cor | Tinta escura | Azul de caneta |
| Peso | 700 | 500 |
| Toque | Seleciona e destaca, mas não muda; Apagar desabilitado | Edita normalmente |

A diferença é de cor **e** de peso. O azul quer dizer "foi você", não "está certo".

### 6.4 Conflitos e erros: duas coisas diferentes

| | Conflito | Erro |
|---|---|---|
| O que é | O mesmo número 2× numa unidade | Número diferente do da solução, mesmo sem conflito |
| Padrão | **Ligado** (é só a regra visível) | **Desligado** (botão "Verificar agora" sempre à mão) |
| Na aba Config | "Mostrar erros": **Nunca** / **Só conflitos** (padrão) / **Na hora** (marca qualquer número errado ao ser colocado) | ← mesma opção |
| Visual | Os dois números em vermelho + triângulo de canto + fundo rosado | Traço diagonal fino na célula (o NYT usa traço vermelho) |
| Som | Um "tum" grave e curto, nunca buzina | O mesmo |

- **Sem limite de erros** por padrão.
- **Número errado escondido** (tabuleiro sem solução, mas sem conflito): só aparece via Dica
  ("há um número errado no tabuleiro"; se pedir mais, mostra qual). Nunca de surpresa.
- **Tabuleiro cheio e sem conflito = resolvido.** Como a solução é única, uma grade completa que
  respeita a regra só pode ser a solução. Não existe o caso "terminei e o jogo diz que está
  errado sem mostrar onde": se houver erro, haverá conflito visível.
- **Com "Mostrar erros: Nunca"**, os conflitos ficam escondidos durante a partida. Se a grade
  encher com erro, o jogo avisa "Tem algo errado" e aí mostra os conflitos, para a pessoa não
  ficar procurando às cegas.

### 6.5 Números esgotados e o teclado

- **Sem contador de quantos faltam** (decisão do dono): o teclado fica limpo, só os números.
- **Com os 9 colocados, a tecla fica apagada (~35%) e bloqueada**: não dá para colocar o 10º.
  Um 10º nunca poderia estar certo (com 9 cópias, toda linha já tem uma), então bloquear não
  entrega nada da solução. Para trocar um deles de lugar, apaga-se um primeiro. Ao completar os
  9 sem conflito, os 9 números pulsam uma vez no tabuleiro.
- **A tecla não some.** Sumir desloca as outras e quebra a memória do polegar (pilar 6 do
  Papelito); a Easybrain esconde, com opção
  ([ajuda](https://sudokuios.easybrain.com/hc/en-us/articles/360000896351-How-do-I-know-that-a-certain-number-has-been-placed-in-all-the-necessary-cells)).
- O bloqueio olha o **estado do tabuleiro**, não a solução: nunca "entrega" que um número está certo.

### 6.6 Layout no celular em pé

```
┌─────────────────────────────────┐
│ ≡   Médio      07:42      ⏸     │  faixa pequena: menu, nível, tempo, pausa
│ ┏━━━━━━━━━┳━━━━━━━━━┳━━━━━━━━━┓ │
│ ┃         ┃         ┃         ┃ │
│ ┃      TABULEIRO 9×9          ┃ │  largura total, quadrado
│ ┃      (células de 38–46 px)  ┃ │
│ ┗━━━━━━━━━┻━━━━━━━━━┻━━━━━━━━━┛ │
│                                 │  respiro (some primeiro em telas baixas)
│  ⟲ Desfazer  ⌫ Apagar  ✎ Lápis  💡 Dica │  ferramentas ≥ 48 px
│ ┌──┬──┬──┬──┬──┬──┬──┬──┬──┐    │
│ │1 │2 │3 │4 │5 │6 │7 │8 │9 │    │  teclas de 56–64 px de altura (esgotada: apagada)
│ └──┴──┴──┴──┴──┴──┴──┴──┴──┘    │
└─────────────────────────────────┘
```

- **Células de ~38–46 px** num celular de 360–430 px de largura. Passam o mínimo da WCAG (24 px;
  [W3C 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)), mas ficam
  abaixo dos 44 pt da Apple e 48 dp do Google. Não dá para crescer o tabuleiro, então **as
  teclas são os alvos grandes**, na zona do polegar
  ([Hoober / A List Apart](https://alistapart.com/1-2-phone-grips-jpg/)).
- **Linhas:** finas de 1 px; **grossas de 2,5–3 px** entre caixas, com contraste ≥ 7:1 (são a
  estrutura visual).
- **Números** ~60% da altura da célula. **Anotações** na grade 3×3 fixa, ~10–12 px, o maior que
  couber (não achamos estudo com tamanho mínimo legível; testar no aparelho).
- **Modo lápis inconfundível:** com o lápis ligado, o botão fica preenchido **e as teclas
  mudam**: o número aparece pequeno, na posição que vai ocupar na célula.

### 6.7 Entrada e gestos

| Gesto | Faz |
|---|---|
| Tocar célula | Seleciona |
| Tocar tecla | Coloca o número (ou alterna a anotação com o lápis ligado). Tocar o mesmo número que já está na célula apaga |
| **Segurar tecla** (~400 ms) | Modo pincel + foco do número; tocar a tecla de novo sai |
| Teclado físico | Setas movem; 1–9 coloca; Espaço alterna o lápis; Shift segurado anota (como no NYT); Backspace apaga; Ctrl+Z desfaz |
| Arrastar (seleção múltipla) | Opcional, depois da v1 (padrão do SudokuPad). Se entrar, precisa de alternativa por toque longo ([WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)) |

- Sem toque duplo e sem deslizar: geram ambiguidade e brigam com o zoom e o "voltar".
- O tabuleiro com `touch-action: none` e sem seleção de texto, o mesmo cuidado dos botões
  SEGURE do Papelito.
- **Apagar:** com o lápis ligado, só as anotações; desligado, o número (ou as anotações, se não
  houver número).
- **Anotação manual sempre livre:** o jogador pode anotar qualquer número, mesmo um que já
  "não cabe". Filtrar o teclado pelos números possíveis é ajuda opcional (5), nunca o padrão.

### 6.8 Dica em 3 degraus

Como no HoDoKu (vaga → concreta → mostrar) e no Good Sudoku
([HoDoKu](https://hodoku.sourceforge.net/en/docs_play.php),
[PocketGamer](https://www.pocketgamer.com/articles/083617/good-sudoku-aims-to-achieve-the-impossible-by-teaching-me-how-to-play-and-enjoy-sudoku/)):

1. **Onde olhar:** contorno tracejado na unidade onde há um próximo passo.
2. **Qual técnica**, em português: "Nesta caixa, o 7 só cabe em um lugar."
3. **Mostrar:** destaca a célula e o porquê (as células que eliminam), com o botão **Aplicar**.

Se há número errado no tabuleiro, a dica diz isso antes de tudo. As dicas usadas aparecem no
resultado, sem punição. Quem dá o conteúdo é o mesmo avaliador da seção 4, que já registra cada
passo com técnica, células e candidatos envolvidos.

### 6.9 Acessibilidade

- **Nunca só cor:** selecionada = borda; igual = peso + anel; conflito = triângulo; pista ×
  digitado = peso; dica = tracejado; lápis = teclas mudam de forma. Caso real a evitar: no GNOME,
  um usuário daltônico não via o vermelho do aviso
  ([issue #77](https://gitlab.gnome.org/GNOME/gnome-sudoku/-/issues/77)). Testar com simulador
  de daltonismo, como foi feito com os times do Papelito.
- **Contraste:** a pesquisa de interface propôs uma paleta e calculou: todo texto ≥ 4,5:1
  em qualquer fundo de estado, pista sobre célula 16,4:1 (claro) / 13,9:1 (escuro).
- **Leitor de tela:** padrão de grade ARIA (`role="grid"`, só uma célula no Tab, setas movem;
  [APG](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)). Rótulo de cada célula: "Linha 3,
  coluna 5, caixa 2: 7, dado". Uma região `aria-live` anuncia "Linha 4 completa", "Sudoku
  resolvido". Existem apps de Sudoku inteiros para cegos
  ([AppleVis](https://applevis.com/apps/ios/games/sudokublind)): a meta mínima é resolver um
  Fácil inteiro com TalkBack/VoiceOver.
- **Tamanho de fonte do sistema** na interface; o tabuleiro escala pela largura. Opção própria
  "Números maiores". No iPhone, seguir o tamanho do sistema exige `font: -apple-system-body`
  ([Adrian Roselli](https://adrianroselli.com/2026/02/honoring-mobile-os-text-size.html)).
- **Movimento reduzido** (sistema ou opção): ondas e pulsos viram esmaecimento de 150 ms
  ([web.dev](https://web.dev/learn/accessibility/motion)).
- **Destaques configuráveis**, não removíveis: reviews do Brainium reclamam que o destaque tira
  contraste, e os do Pure Sudoku reclamam quando o app tirou destaques que usavam
  ([Pure Sudoku](https://apps.apple.com/us/app/pure-sudoku-the-logic-game/id773121479?uo=4)).

### 6.10 A aba Config (enxuta, decisão do dono)

Uma aba própria, aberta da tela inicial do jogo e da pausa. **Só vira opção o que é gosto
pessoal**; o resto é comportamento fixo do jogo.

| Grupo | Opção | Padrão |
|---|---|---|
| Destaques | Linha, coluna e caixa da célula tocada | Ligado |
| | Números iguais em negrito (também nas anotações) | Ligado |
| Erros | **Mostrar erros:** Nunca / Só conflitos / Na hora | Só conflitos |
| Jogo | Mostrar o cronômetro | Ligado |
| Aparência | Tema: claro / escuro / igual ao celular | Igual ao celular |
| | Números maiores | Desligado |
| Som e efeitos | Som, vibração, animações (completas ou reduzidas) | Ligado / ligado / igual ao celular |

**Comportamentos fixos (não são opção):** anotações apagadas ao colocar o número; número
esgotado (9 no tabuleiro) apagado e bloqueado no teclado; foco do número ao segurar a tecla; os
dois jeitos de jogar ao mesmo tempo (célula → número, ou segurar o número → células);
confirmação antes de recomeçar ou desistir; destaques que não dependem só de cor (daltonismo).

**Recorde:** "Mostrar erros: Na hora", as dicas e "preencher anotações" deixam o jogo bem mais
fácil. Não proíbem nada; o cartão do resultado mostra "com ajudas", e o **melhor tempo** do nível
conta só partidas sem elas.

---

## 7. Identidade e "feeling"

### 7.1 O oposto do Papelito

O Papelito é festa: confete, fanfarra, cronômetro gritando. **O Sudoku é concentração.** O Good
Sudoku é elogiado justamente por som, música e vibração que criam um ambiente calmo
([MacStories](https://www.macstories.net/reviews/game-day-good-sudoku/)). Os pilares do Papelito
que continuam valendo: **cada toque responde na hora; o espetáculo fica para os picos** (pilar
5), **feito para a mão** (pilar 6, teclas que nunca mudam de lugar) e **fechar no alto** (pilar 8).

**Direção visual proposta: "Caderno".** Papel quadriculado com tinta: fundo de papel creme,
números em tinta escura, e o azul de caneta marca o que o jogador escreveu. No escuro, "lousa":
grafite com giz, cinza-escuro e não preto puro
([Material](https://m2.material.io/design/color/dark-theme)). Uma cor de destaque por nível,
só na faixa do topo e no cartão final, nunca no tabuleiro.

Paleta de partida (contrastes já calculados na pesquisa de interface):

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| Célula | `#FFFDF7` | `#1E2027` | Fundo da célula |
| Linha fina / grossa | `#CFC8B8` / `#2B2A33` | `#3A3D47` / `#A9ADBA` | 1 px / 2,5–3 px |
| Pista | `#1F1D24` | `#ECEDF2` | Número dado (700) |
| Jogador | `#2457B0` | `#8DB8FF` | Número digitado (500) |
| Anotação / acesa | `#5C5866` / `#1F1D24` | `#ADB1BD` / `#ECEDF2` | Anotações (acesa em 800) |
| Linha e coluna | `#EFE9DB` | `#272A33` | A "cruz" |
| Caixa | `#F5F0E5` | `#23262E` | Caixa 3×3 |
| Igual | `#DCE7F7` | `#2A3A55` | Mesmo número |
| Selecionada + borda | `#CFE0F7` + `#2457B0` | `#2E4466` + `#8DB8FF` | Célula selecionada |
| Erro / fundo | `#B3261E` / `#FBE4E1` | `#FF9E96` / `#3A2224` | Conflito (+ triângulo) |

**Fonte dos números:** precisam ser inconfundíveis num relance (1/7, 3/8, 6/9). Candidata:
**Atkinson Hyperlegible Next**, feita pelo Braille Institute para baixa visão
([Wikipedia](https://en.wikipedia.org/wiki/Atkinson_Hyperlegible),
[Adobe](https://fonts.adobe.com/fonts/atkinson-hyperlegible-next)). Conferido na revisão: está
no Fontsource com licença **OFL-1.1** (livre para uso em app), como fonte variável de peso
200 a 800, então o "peso 800" dos destaques existe
([Fontsource](https://fontsource.org/fonts/atkinson-hyperlegible-next/about)). Falta só testar
a legibilidade no aparelho. Alternativa segura: a Nunito, que já está no projeto, com
`tabular-nums`.

### 7.2 Recompensas: calmas e que nunca travam o toque

| Nível | Quando | Visual | Som | Vibração (Android) |
|---|---|---|---|---|
| **S0** | Selecionar | Troca de destaque ≤ 100 ms | Nenhum | — |
| **S1** | Colocar número / anotar | Número entra com leve escala (~120 ms) | "Toc" de lápis em madeira, curto; anotação mais leve | 8–10 ms (só número) |
| **S1** | Conflito | Triângulo aparece, sem tremor | "Tum" grave curto | 10 ms |
| **S2** | **Linha, coluna ou caixa completa** | **Onda de luz** pelas 9 células (~350 ms, só no fundo) | Nota de sino; cada unidade completa sobe um degrau numa escala pentatônica (sempre soa bem) | 15 ms |
| **S2** | **Número completo** (os 9) | Os 9 iguais pulsam uma vez; a tecla fica apagada e bloqueada (sem ✓, que pareceria "estão certos") | Acorde curto de 2 notas | 15 ms |
| **S3** | **Sudoku resolvido** | Onda diagonal pelo tabuleiro (~1 s, pulável), depois o cartão de resultado | Arpejo calmo de 3–4 notas | `[20, 60, 40]` |

- **Nada trava o toque** (só a onda final, que se pula com um toque). Há reviews pedindo para
  desligar o brilho de linha completa porque o jogador esperava a animação acabar
  ([TheSudoku](https://game-solver.com/?p=774556)), e o Sudoku.com recebe a mesma crítica.
- **Nada em loop na célula selecionada; nada passa por cima de números ou anotações.** O Pure
  Sudoku reverteu uma animação pulsante que escondia as anotações
  ([App Store](https://apps.apple.com/us/app/pure-sudoku-the-logic-game/id773121479?uo=4)).
- **Durações de 100 a 400 ms**; quanto mais frequente, mais curto
  ([NN/g](https://www.nngroup.com/articles/animation-duration/)).
- **Sem música de fundo** e **sem confete** (destoa do clima).
- **Cartão de resultado:** tempo, nível, dicas e ajudas usadas, e um "retrato" da partida: o
  mapa das 9 caixas numeradas na ordem em que foram completadas (ideia do Apparent Sudoku). Botões
  **Novo jogo (mesmo nível)**, **Mudar nível**, **Sair**.
- **Reaproveita a infraestrutura do Papelito:** Web Audio com contexto único destravado no
  primeiro toque, sons sintetizados (0 KB, offline), preferências do aparelho. Muda só o caráter
  dos sons.
- **Vibração só no Android:** o iPhone não tem a Vibration API na web
  ([caniuse](https://caniuse.com/mdn-api_navigator_vibrate)). O truque do checkbox "switch" no
  iOS é frágil ([ios-haptics](https://npmjs.com/package/ios-haptics)): não usar. Toda vibração
  tem som e imagem equivalentes, como no Papelito; a Apple pede consistência e moderação
  ([HIG](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)).
- **Pausa:** ao sair do app, o cronômetro para e o tabuleiro fica coberto, com "Continuar" no
  centro (o "segredo é sagrado" do Papelito, versão Sudoku).

---

## 8. Riscos e armadilhas

| Risco | Como evitar |
|---|---|
| **Destaque demais polui** o tabuleiro | 6 estados com prioridade fixa; tons leves; forma para o que importa; foco do número só sob demanda; tudo configurável |
| **Animação que trava ou distrai** | Nenhuma bloqueia o toque; nada pulsa na célula selecionada |
| **Esquecer que o lápis está ligado** | As teclas mudam de forma, não só o botão |
| **Teclas que somem** ao completar um número | Apagar e bloquear (sem ✓), nunca sumir |
| **Puzzle sem solução única** (o diário do Good Sudoku no lançamento) | Toda saída do gerador passa pelo contador de soluções; teste automático com milhares de sementes |
| **Puzzle "Difícil" que exige chute** | O gerador descarta tudo que o avaliador não fecha dentro do teto do nível |
| **Dica que trava** nos níveis altos (crítica ao Brainium) | O avaliador cobre todas as técnicas de todos os níveis servidos; por construção, sempre há um próximo passo lógico |
| **Avaliador com bug** (técnica que elimina o candidato certo) | Conferir cada passo contra a solução nos testes, como o protótipo já faz |
| **Desempenho no celular não medido** | Medir num Android simples e num iPhone antes de fechar; Web Worker + puzzle de reserva; plano B do banco (3.4) |
| **Medições distorcidas no PC:** o Windows rebaixa o processador após 3–8 s de carga (×4–5 mais lento) | Benchmarks futuros em processos separados, com calibração antes e depois |
| **Puzzle do dia diferente entre celulares** | Só PRNG com semente, sem limite de tempo, algoritmo versionado |
| **Ajudas viram "trapaça"** e esvaziam o desafio | Ajudas fortes desligadas por padrão e registradas no resultado, sem punição; dificuldade medida "no papel" |
| **Limite de erros punitivo** | Não existe no modo principal |
| **Confundir conflito com erro** | Conceitos, visuais e padrões diferentes (6.4) |
| **Vibração prometida no iPhone** | Só Android; som e imagem sempre equivalentes |
| **Licença:** copiar código GPL (QQWing, Berthier) | Motor próprio; libs MIT só como referência |
| **Fonte nova pesando no app** | Atkinson Hyperlegible Next é OFL-1.1 (conferido); carregar só os algarismos e os pesos usados; senão, Nunito |
| **Linhas grossas fracas no escuro** | Grossa ≥ 7:1 em ambos os temas |
| **Fontes da pesquisa com limites:** NYT e Reddit bloquearam o acesso; parte das informações de apps vem de lojas e reviews (podem ter mudado) e algumas listas de "melhores apps" são de concorrentes | Tratar como indício; validar com teste de mão |

---

## 9. Decisões do dono

Cada pergunta traz a recomendação. Respondendo estas, o próximo passo é o documento de design.

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Quantos níveis e quais nomes?** | **5: Fácil, Médio, Difícil, Especialista, Mestre** (seção 4.4). Todos são achados em menos de 20 ms em média. Se quiser começar menor, 4 na v1 e o Mestre depois |
| 2 | **Gerar na hora ou banco de puzzles?** | **Gerar na hora**, num Web Worker, com um puzzle de reserva por nível. Banco só se o celular real decepcionar |
| 3 | **Simetria 180° nas pistas?** | **Sim, sempre.** Mais bonito, 2× mais rápido, custo desprezível |
| 4 | **Puzzle do dia?** | **Sim**, um por dia, já na v1. ✅ **Nível decidido pelo dono no design (12.2): aleatório**, sorteado pela semente da data, o mesmo em todos os celulares |
| 5 | **Erros: limite de 3?** | **Não.** Na aba Config, "Mostrar erros": Nunca / Só conflitos (padrão) / Na hora. Botão "Verificar agora" sempre à mão. Modo "3 erros" talvez como desafio, depois |
| 6 | **Preencher anotações automaticamente?** | **Sim, como botão de ajuda**, registrado no resultado. Limpeza ao colocar número: **sempre** (✅ decidido pelo dono, não é opção) |
| 7 | **Foco do número / modo pincel (segurar tecla)?** | **Sim, na v1.** É a forma mais forte do pedido do dono |
| 8 | **Dica em 3 degraus que ensina a técnica, na v1?** | **Sim.** É o diferencial dos melhores apps, e o avaliador já tem a informação |
| 9 | **Ajudas valem para o recorde?** | O cartão mostra as ajudas usadas, sem punir; o **melhor tempo** do nível conta só partidas **sem nenhuma ajuda**: dica, preencher anotações, "Mostrar erros: Na hora" (6.10) e "Verificar agora" (design 12.8) |
| 10 | **Cronômetro visível por padrão?** | **Sim**, com opção de esconder; pausa automática e tabuleiro coberto ao sair |
| 11 | **Identidade "Caderno"** (papel e tinta; lousa no escuro) e sons de lápis/sino? | **Sim**, como ponto de partida para o design |
| 12 | **Fonte dos números** | Testar **Atkinson Hyperlegible Next** (licença OFL-1.1 já conferida); senão, **Nunito** |
| 13 | **Estatísticas e sequência diária?** | Estatísticas locais por nível: **sim**. Sequência diária: **não na v1** (e, se vier, sem punição) |
| 14 | **Recursos de entusiasta** (anotação canto/centro, cores, arrastar para selecionar várias) | **Depois da v1** |
| 15 | **Área "Aprender as técnicas"** | **Depois da v1**, reaproveitando os textos da dica |
| 16 | **O que vai para a aba Config?** | ✅ **Decidido pelo dono:** só o que é gosto pessoal (seção 6.10). Sem contador de quantos faltam: o número esgotado fica bloqueado |

---

## 10. Fontes

**Matemática e geração**
- https://en.wikipedia.org/wiki/Mathematics_of_Sudoku
- https://en.wikipedia.org/wiki/Sudoku
- https://arxiv.org/abs/1201.0749 (mínimo de 17 pistas)
- https://www.sudokuwiki.org/Print_17_Clue_Proof
- https://www.scientificamerican.com/article/mathematician-claims-breakthrough/
- https://arxiv.org/abs/1502.00235 · https://ar5iv.arxiv.org/html/1502.00235 (DeSalvo: amostragem uniforme)
- https://arxiv.org/pdf/1305.3697
- https://arxiv.org/pdf/1111.4083 (Berthier: geradores e distribuição)
- https://arxiv.org/pdf/1304.1628 (Berthier: invariância das notas)
- https://www.sudokuwiki.org/Sudoku_Creation_and_Grading.pdf
- https://norvig.com/sudoku.html
- https://t-dillon.github.io/tdoku/ · https://github.com/t-dillon/tdoku · https://github.com/t-dillon/tdoku/blob/master/benchmarks/README.md
- https://en.wikipedia.org/wiki/Exact_cover · https://arxiv.org/abs/cs/0011047 (Dancing Links)
- https://qqwing.com/instructions.html · https://qqwing.com/about.html
- https://github.com/grantm/sudoku-exchange-puzzle-bank
- https://www.openml.org/api/v1/json/data/43476
- https://github.com/komeilmehranfar/sudoku-core
- https://github.com/petewritescode/sudoku-gen
- https://github.com/robatron/sudoku.js
- https://www.npmjs.com/package/@algorithm.ts/sudoku
- https://github.com/denis-berthier/Controlled-bias_Sudoku_generator_and_collection
- https://github.com/bryc/code/blob/master/jshash/PRNGs.md

**Dificuldade**
- https://arxiv.org/abs/1403.7373 · https://ar5iv.labs.arxiv.org/html/1403.7373 (Pelánek)
- https://arxiv.org/html/2507.21137v1
- https://github-wiki-see.page/m/SudokuMonster/SukakuExplainer/wiki/SE121---FAQ
- https://sourceforge.net/p/hodoku/code/HEAD/tree/HoDoKu/trunk/src/sudoku/Options.java
- https://hodoku.sourceforge.net/en/docs_cre.php · https://hodoku.sourceforge.net/en/docs_play.php
- https://hodoku.sourceforge.net/en/techniques.php · https://hodoku.sourceforge.net/en/tech_singles.php
- https://www.sudokuwiki.org/Grading_Puzzles · https://www.sudokuwiki.org/Strategy_Families
- https://www.sudokuwiki.org/A_New_Metric_for_Difficult_Sudoku_Puzzles · https://www.sudokuwiki.org/Print_Introduction
- https://www.sudokuwiki.org/The_Relative_Incidence_of_Sudoku_Strategies
- https://www.sudokuoftheday.com/difficulty
- https://sw-amt.ws/sudoku/doc/_build/html/potential-hardest-sudokus.html
- https://www.github.com/eliben/go-sudoku/blob/main/difficulty.go
- https://sudoku.com/extreme

**Apps e funcionalidades**
- https://apps.apple.com/app/id1551669399 (Good Sudoku+)
- https://www.macstories.net/reviews/game-day-good-sudoku/
- https://www.vice.com/en/article/good-sudoku-is-making-me-good-at-sudoku
- http://www.148apps.com/sudoku/good-sudoku-review/
- https://www.pocketgamer.com/articles/083617/good-sudoku-aims-to-achieve-the-impossible-by-teaching-me-how-to-play-and-enjoy-sudoku/
- https://daringfireball.net/2020/07/good_sudoku_by_zach_gage
- https://www.imore.com/zach-gage-releases-good-sudoku-reimagined-and-fun-take-classic
- https://www.academia.edu/75467374/Case_Studies_in_Game_Based_Complex_Learning
- https://sixcolors.com/post/2024/08/interview-game-developer-zach-gage-on-pile-up-poker-and-resisting-dark-patterns/
- https://apps.apple.com/us/app/sudoku-com-number-games/id1193508329 · https://apps.apple.com/gb/app/sudoku-com-number-puzzle/id1193508329
- https://sudokuios.easybrain.com/hc/en-us/articles/360000896351-How-do-I-know-that-a-certain-number-has-been-placed-in-all-the-necessary-cells
- https://apps.apple.com/us/app/-/id418044512 (Brainium)
- https://thenewyorktimeshelpcenter.helpjuice.com/30467696592148-Sudoku (NYT)
- https://apps.apple.com/us/app/id1614071642 · https://apps.apple.com/us/app/id1529290990 (Not Evil)
- https://apps.apple.com/app/id1518508009 (Apparent Sudoku)
- https://www.sudokuwiki.org/Sudoku_Solver_for_Android?talk
- https://sudokupad.app · https://apps.apple.com/dk/app/classic-sudoku/id1488838275
- https://apps.apple.com/app/id1530683853 (Logic Wiz)
- https://apps.apple.com/gr/app/id1451683705 (Sudoku Extreme)
- https://apps.apple.com/gb/app/mister-sudoku/id369602654
- https://apps.apple.com/us/app/pure-sudoku-the-logic-game/id773121479?uo=4
- https://game-solver.com/?p=774556
- https://gamingroute.com/best-sudoku-apps/
- https://support.apple.com/guide/news/iph7f8229dd1/mac · https://support.apple.com/en-ge/guide/iphone/iph9b53d2906/ios
- https://dblp.uni-trier.de/rec/conf/hci/SommervoldONNS20.html (estudo de entrada, HCII 2020)

**Interface e acessibilidade**
- https://help.gnome.org/users/gnome-sudoku/stable/highlighting.html.en
- https://gitlab.gnome.org/GNOME/gnome-sudoku/-/issues/77 · https://bugzilla.gnome.org/show_bug.cgi?id=731223 · https://bugzilla.gnome.org/show_bug.cgi?id=732779
- https://bugs.kde.org/show_bug.cgi?id=510411
- https://lovattspuzzles.com/online-puzzles-competitions/example-sudoku
- https://onsudoku.com/how-to-solve-sudoku/notes-pencil-marks/
- https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements
- https://www.w3.org/WAI/ARIA/apg/patterns/grid/
- https://applevis.com/apps/ios/games/sudokublind
- https://alistapart.com/1-2-phone-grips-jpg/
- https://www.nngroup.com/articles/animation-duration/
- https://web.dev/learn/accessibility/motion
- https://adrianroselli.com/2026/02/honoring-mobile-os-text-size.html
- https://developer.chrome.com/docs/modern-web-guidance/guides/accessibility/respect-os-text-scale
- https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- https://caniuse.com/mdn-api_navigator_vibrate · https://w3c.github.io/vibration/reports/implementation.html
- https://npmjs.com/package/ios-haptics
- https://m2.material.io/design/color/dark-theme
- https://en.wikipedia.org/wiki/Atkinson_Hyperlegible · https://fonts.adobe.com/fonts/atkinson-hyperlegible-next · https://fontsource.org/fonts/atkinson-hyperlegible-next/about

**Medições próprias** (protótipo em [prototipos/sudoku/](../../prototipos/sudoku/), fora do app):
código, testes, `bench-output.txt`, `bench-output-n1000-s777.txt` e `results-*.json`. Medido em Node 26 num
notebook com Intel i7-14650HX.
