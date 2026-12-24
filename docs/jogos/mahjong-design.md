# Mahjong — Design do jogo

> **O que é:** como o Mahjong se apresenta e responde ao dedo. O porquê das escolhas está no [estudo](mahjong-estudo.md).
>
> **Para ver e jogar:** abra [mahjong-telas.html](../../prototipos/mahjong/mahjong-telas.html) com dois cliques.
>
> **(medido)** = conferido por programa ou no navegador do PC, com dedo simulado.
>
> Status: ✅ **aprovado em 23/12/2026 pelo chat coordenador, por delegação do dono** (ele pediu que o coordenador julgasse e aprovasse).
> Ícone 1, Mandacaru. Os ajustes pedidos estão na seção 10.

---

## 1. Os 6 pilares

1. **A mesa manda.** Durante a partida só existem a pausa, quantos pares faltam, a mesa e 2 ferramentas.
2. **O dedo nunca espera.** Dá para tocar no próximo par enquanto o anterior ainda sai.
3. **Nada escondido.** Toda peça aparece desde o começo, e o jogo avisa na hora em que a mesa fica sem saída.
4. **Travar não acaba a partida.** Sempre dá para voltar ou rearranjar.
5. **Nunca só cor.** Cada peça se distingue pela forma; todo aviso tem texto.
6. **O prêmio é o folheto.** Sem estrela, sem sequência de dias, sem bronca.

---

## 2. Identidade

**Nome:** Mahjong. **Ícone:** [mandacaru](mahjong-logos/logo-1-mandacaru.svg). **Visual:** carimbos de madeira entalhada, como na capa de um
folheto de cordel.

| Elemento | Como é |
|---|---|
| **Peça** | Bloco claro com lateral de madeira e um desenho em gravura |
| **Desenho** | Preto, com um segundo tom vermelho. São 36: bichos, plantas e objetos |
| **Peça presa** | Mais apagada. Dá para desligar na Config |
| **Peça escolhida** | Sobe e ganha um aro grosso |
| **Mesa limpa** | Vira um folheto: papel colorido, moldura de dentes e os desenhos da partida |
| **Letra** | Nunito, que já está no projeto |
| **Cor de ação** | Vermelho de tinta de carimbo |

**O folheto.** Cada par retirado é um carimbo. No fim, os carimbos caem no papel na ordem em que saíram, e o último sai grande, no meio. Por
isso dois folhetos dificilmente são iguais. Papel amarelo no Fácil, verde no Médio e rosa no Difícil, sempre com o nível escrito.

### 2.1 O que não pode lembrar os outros

| Nos aplicativos do gênero | No nosso |
|---|---|
| Peças com símbolos chineses, mesa de feltro verde ou paisagem | Gravura de cordel, mesa de papel. O verde do ícone é o do mandacaru |
| A formação em forma de tartaruga | 8 formações nossas |
| Pontos, combos, moedas, embaralhar por anúncio | Nada disso |
| Fogos e estrelas no fim | O folheto da partida |

---

## 3. As formações

Todas têm 7 colunas e nenhuma peça totalmente escondida no começo (medido). A formação é sorteada, sem repetir a última.

| Curta | Peças | | Média | Peças |
|---|---|---|---|---|
| Janela | 48 | | Ilha | 72 |
| Laço | 50 | | Sanfona | 70 |
| Pipa | 48 | | Portão | 72 |
| Balaio | 48 | | Quintal | 72 |

**Com quem joga prestando atenção (medido, partidas simuladas, sem o aviso):** trava em 21 a 26% das partidas no Médio e em 58 a 69% no
Difícil. No Fácil, nunca. Achar uma mesa do nível certo levou no máximo 0,3 s no PC.

---

## 4. As telas

| Tela | O que tem | O "voltar" do celular |
|---|---|---|
| **1. Abertura** | Continuar (só com partida salva), Desafio do dia, Jogo livre; embaixo: Meus folhetos, Estatísticas, Config, Como jogar | Sai para o catálogo |
| **2. Jogo livre** | Tamanho (Curta, Média), nível (Fácil, Médio, Difícil), Jogar. Lembra a última escolha | Abertura |
| **3. Partida** | Pausa, "24 pares", o tempo se a pessoa ligar, a mesa, Desfazer e Dica | Pausa |
| **4. Sem saída** | Faixa no lugar do contador: "Assim não dá para terminar. Desfaça.", com o botão Desfazer cheio, na cor de ação | Pausa |
| **5. Travou** | Folha: "Nenhum par livre", com "Voltar 6 jogadas" e "Rearranjar as peças". O botão de pausa continua funcionando | Pausa |
| **6. Dica** | As duas peças ganham um aro tracejado e balançam uma vez. O alto diz "Par de Galo" | Pausa |
| **7. Pausa** | Continuar, Recomeçar, Config, Como jogar, Sair e guardar | Sai, com a partida salva |
| **8. Folheto pronto** | O folheto, tempo, dicas e, se houve, rearranjos. Seta de voltar no alto. No livre: "Outra mesa" (mesmo tamanho e nível) e "Meus folhetos". No desafio: "Meus folhetos" e "Jogo livre" | Abertura |
| **9. Meus folhetos** | O mês, com a miniatura de cada desafio feito; dias passados podem ser jogados. Embaixo, os 12 últimos do jogo livre. Vindo de um desafio, abre no mês dele | Abertura |
| **10. Um folheto** | O folheto grande, com tempo, dicas e rearranjos | Meus folhetos |
| **11. Config** | Aparência, "Avisar quando não der para terminar" (vem ligado), "Destacar as peças livres", som, vibração, mostrar tempo, menos movimento | De onde veio |
| **12. Estatísticas** | Por tamanho: mesas limpas e melhor tempo de cada nível | Abertura |
| **13. Como jogar** | 3 cartões: ache o par; só peças livres; limpe a mesa | O mesmo que Pular |

**Textos do Como jogar:**

1. **Ache o par.** Toque em duas peças iguais e elas saem da mesa.
2. **Só as livres.** Uma peça está livre quando não tem nada em cima e um dos lados, esquerdo ou direito, está vazio.
3. **Limpe a mesa** e ganhe o folheto da partida. Sempre dá para terminar. Se uma jogada estragar isso, o jogo avisa, e é só desfazer.

**Situações sem tela própria:**

- **Recomeçar** volta à mesma mesa, sem perguntar. O alto diz "Desfazer traz a partida de volta." até a primeira
  jogada. Tempo, dicas e rearranjos voltam a zero, e o Desfazer devolve os três junto com a mesa.
- **Começar outra mesa livre com uma pela metade** pergunta: "Trocar a partida guardada por uma nova?". O botão de destaque é
  "Continuar a guardada", embaixo; o outro, "Começar outra", em cima. Quem insiste em "Jogar" tem o dedo embaixo, e ali fica o que não apaga nada.
  A primeira partida, depois do Como jogar, faz a mesma conferência: outra aba pode ter guardado uma.
- **Cabem duas partidas guardadas:** uma livre e uma do desafio. Começar o desafio de outro dia com um pela metade faz a mesma pergunta.
  "Continuar" abre a última que foi jogada.
- **Mesa sem par livre:** a folha de Travou aparece sempre que a partida está na tela assim, também ao voltar da pausa, ao reabrir e ao desfazer.
- **Depois do último par** nada mais responde até o folheto, e a partida deixa de estar guardada.
- **Preparando:** quase nunca aparece, porque há mesas de reserva feitas em segundo plano. Se demorar mais de 0,3 s: "Arrumando a mesa…", com
  Cancelar.
- **Tamanho e nível juntos** aparecem como "36 pares · Médio", nunca "Média · Médio".
- **Desafio do dia já feito:** o botão de destaque da abertura passa a ser Jogo livre.
- **Se a pessoa continuar depois do aviso,** a faixa passa a dizer "Assim não dá para terminar. Volte 3." e o botão volta todas de uma vez.
- **Com o aviso desligado,** só aparece a folha de Travou.
- **Partida salva que não abre:** é descartada, com um aviso de uma linha na abertura.
- **A mesa nunca muda de lugar** quando um aviso aparece.
- **O jogo aberto em duas abas:** vale o que foi jogado por último. Quem volta para uma partida que andou na outra a vê como ficou, já na
  pausa. Se lá ela acabou ou foi trocada, vai para a abertura.
- **Celular deitado:** aviso para virar em pé. Tablet: mesma tela, com a mesa até uns 520 px.

---

## 5. O toque

| Detalhe | Como fica |
|---|---|
| **Escolher** | A resposta aparece ao encostar o dedo, não ao soltar. Segurar o dedo não solta a peça |
| **Tocar perto** | Vale a peça livre mais próxima, até 14 px |
| **Segundo toque** | Se o par da escolhida está ali perto, ele ganha |
| **Tocar em outra livre** | Troca a escolha, sem erro nem som ruim |
| **Tocar numa presa** | Ela treme de leve e as peças que a prendem piscam uma vez |
| **Tocar de novo na escolhida, ou no vazio** | Solta |

**Medido:** com o dedo desviando uns 2 mm, 95 a 97% dos toques acertam a peça certa, e 99% no segundo toque.

---

## 6. Dica, voltar e rearranjar

- **Dica:** mostra um par que leva a uma mesa sem sobra. Se a saída já fechou, ela leva ao "Volte N jogadas".
- **A dica fica** até o par sair ou a pessoa escolher outra peça: ao tocar numa das duas, a outra continua marcada. Pedir de novo com ela na tela
  não conta outra.
- **Voltar N jogadas:** desfaz só o necessário para existir saída.
- **Rearranjar:** troca os desenhos das peças que sobraram, sempre para uma mesa com saída. Só aparece quando travou.
- **Desfazer é livre** e também desfaz um rearranjo, que continua contado.
- **Melhor tempo** só vale se aquela mesa nunca teve dica nem rearranjo, mesmo depois de recomeçar.
- **O tempo para** na pausa, com uma folha aberta e quando o app sai da tela.

---

## 7. Movimento e som

| Quando | Imagem | Som | Vibração (Android) |
|---|---|---|---|
| Escolher | A peça sobe, 90 ms | Toque de madeira | Nenhuma |
| **Par** | As duas se encontram no meio do caminho, batem como carimbo e somem, 320 ms | Batida de carimbo, uma nota acima da anterior | 12 ms |
| Peça que fica livre | Acende | Nenhum | Nenhuma |
| Peça presa | Treme de leve | Toque abafado | Nenhuma |
| Sem saída | A faixa aparece | Duas notas graves, baixas | Nenhuma |
| Rearranjar | As peças viram, em onda, uma faixa por vez: a mesa nunca some | Baralhar de madeira | Nenhuma |
| **Mesa limpa** | O papel desce, os carimbos caem na ordem do jogo e o último bate grande | Um toque por carimbo e um acorde | 20, 60, 40 ms |

**Mesa limpa, uns 2,4 s, e um toque pula.** Nada pisca repetidamente.

- **Sons feitos na hora pelo celular.** Nenhum arquivo de áudio.
- **Menos movimento:** o par some no lugar, o Desfazer esmaece uma vez em vez de pular, e o folheto aparece pronto.

---

## 8. Acessibilidade

- Peças de 39 a 42 px de largura no celular de 320 px, e mais nos outros (medido). Botões de 44 px ou mais.
- O leitor de tela anuncia desenho, livre ou presa, e a posição: "Galo, livre, linha 3, coluna 5, camada 2". Peça no meio de duas: "entre as
  colunas 4 e 5".
- Letra aumentada em 130% sem corte. No desenho da peça presa, contraste de 3 ou mais.
- Pelo teclado, as setas andam entre as peças livres e Enter escolhe. Toda peça livre se alcança, e o foco nunca se perde.
- Cada desenho tem nome, e a dica também fala: "Par de Galo". Enquanto ela está na tela, as duas peças dizem "Galo, livre, dica, linha 3…".

---

## 9. O desafio do dia

- Um por dia, igual para todo mundo, do mesmo jeito que no Connect: sorteado pela data, sem internet.
- O tamanho e o nível também saem da data e aparecem antes de jogar.
- Dias passados ficam abertos, a partir do dia do lançamento.
- As formações, os níveis e o jogador simulado que mede o nível ficam congelados por versão do sorteio. Uma tabela diz qual versão vale a partir
  de cada data, e uma versão nova só começa numa data futura. O Connect não tem isso; aqui é novo.
- Cada folheto guarda o nome dos desenhos na ordem: mudar a lista não muda folheto antigo.

---

## 10. Decisões

Tomadas pelo chat coordenador em 23/12/2026, por delegação do dono. Não são resposta direta dele.

| # | Pergunta | Decisão |
|---|---|---|
| 1 | **O visual e as telas estão aprovados?** | Sim. O folheto no fim fica |
| 2 | **Qual ícone?** | 1, Mandacaru |

**Ajustes pedidos:**

- O aviso de sem saída diz o que houve e o que fazer: "Assim não dá para terminar. Desfaça." O Como jogar e a Config falam igual.
- No ícone, o mandacaru da frente precisa ser lido em 24 e 32 px.
- A flor do ícone ganhou pétalas: no tamanho da lista, a de pontas parecia uma estrela vermelha. A flor das peças do jogo não mudou.
- A Estrela saiu e entrou o Boi: era o desenho mais confundido e, preta e vermelha, podia parecer símbolo de partido.
- O aviso vem ligado, e o Desfazer fica à vista quando ele aparece.

---

## 11. Padrões da Config

Aparência igual à do celular; avisar, destacar, som e vibração ligados; tempo escondido; menos movimento segue o celular.

---

## 12. Limites

- Nada foi testado em celular real: nem o toque, nem os sons, nem a vibração.
- Os níveis foram medidos com jogadores simulados, não com pessoas.
