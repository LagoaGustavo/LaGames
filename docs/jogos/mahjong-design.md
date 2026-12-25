# Mahjong — Design do jogo

> **O que é:** como o Mahjong se apresenta e responde ao dedo. O porquê das primeiras escolhas está no [estudo](mahjong-estudo.md).
>
> **(medido)** = conferido por programa ou no navegador do PC, com dedo simulado.
>
> Status: **versão 2, de 24/12/2026.** A primeira foi aprovada em 23/12 pelo chat coordenador, por delegação do dono. Ele a jogou e pediu as
> mudanças da seção 10. Visual, ícone, folheto e desafio do dia continuam os mesmos.
>
> As telas em [mahjong-telas.html](../../prototipos/mahjong/mahjong-telas.html) são as da **primeira versão**: ficam como registro.

---

## 1. Os 6 pilares

1. **É passatempo, não prova.** A dificuldade é achar o símbolo. Não há derrota, nível nem aviso de erro.
2. **A mesa manda.** Durante a partida só existem a pausa, o espaço, quantos pares faltam, a mesa e 3 ferramentas.
3. **O dedo nunca espera.** Dá para pegar a próxima peça enquanto a anterior ainda voa.
4. **Ninguém perde a mesa, mas o erro custa.** Peça que subiu não volta; quem enche o espaço à toa precisa embaralhar. E nada fica escondido:
   toda peça aparece desde o começo.
5. **Nunca só cor.** Cada peça se distingue pela forma; todo aviso tem texto.
6. **Acabou, já vem outra.** O prêmio é o folheto, e a próxima mesa está a um toque. Sem estrela, sem sequência de dias, sem bronca.

---

## 2. Identidade

**Nome:** Mahjong. **Ícone:** [mandacaru](mahjong-logos/logo-1-mandacaru.svg). **Visual:** carimbos de madeira entalhada, como na capa de um
folheto de cordel.

| Elemento | Como é |
|---|---|
| **Peça** | Bloco claro com lateral de madeira e um desenho em gravura |
| **Desenho** | Preto, com um segundo tom vermelho. São 36: bichos, plantas e objetos |
| **Peça presa** | Mais apagada. Dá para desligar na Config |
| **Espaço** | 4 lugares fundos, no alto da tela |
| **Mesa limpa** | Vira um folheto: papel colorido, moldura de dentes e os desenhos da partida |
| **Letra** | Nunito, que já está no projeto |
| **Cor de ação** | Vermelho de tinta de carimbo |

**O folheto.** Cada par retirado é um carimbo. No fim, os carimbos caem no papel na ordem em que saíram, e o último sai grande, no meio. Por
isso dois folhetos dificilmente são iguais. O papel é amarelo, verde ou rosa, sorteado para cada partida e sempre o mesmo naquele folheto. No
pé vem o nome da mesa ("Mahjong · Pipa"). Os folhetos antigos do Médio e do Difícil guardam a cor deles, verde e rosa.

### 2.1 O relevo

O dono teve dificuldade de ver o que estava na mesma camada. O que mostra a altura:

- **Degrau grande:** cada camada anda 20% da largura da peça para a esquerda e 15% da altura para cima (antes, 11,5%).
- **Lateral da mesma espessura do degrau,** com contorno: a peça de cima pousa certinho na de baixo.
- **Sombra em dois tons** sobre as peças de baixo.
- **Face mais clara a cada camada,** nos dois temas.

### 2.2 O que não pode lembrar os outros

| Nos aplicativos do gênero | No nosso |
|---|---|
| Peças com símbolos chineses, mesa de feltro verde ou paisagem | Gravura de cordel, mesa de papel. O verde do ícone é o do mandacaru |
| A formação em forma de tartaruga | 24 formações nossas |
| Pontos, combos, moedas, embaralhar por anúncio | Nada disso. Embaralhar é livre |
| Fogos e estrelas no fim | O folheto da partida |

---

## 3. As regras

- **Pegar.** Toque numa peça livre e ela sobe para o **espaço**, de 4 lugares. Se a igual já está lá, as duas somem e o lugar se libera.
- **Livre** é a peça sem nada em cima e com um dos lados, esquerdo ou direito, vazio.
- **Espaço cheio.** Só entra a peça que faz par com uma de lá. Outra é recusada: o espaço treme e o recado diz "Espaço cheio. Ache a igual
  de uma delas.".
- **Cheio e sem par à vista.** Só Embaralhar continua: o recado "Espaço cheio. Embaralhe para continuar." fica na tela e o botão dá um pulo.
- **Quem subiu não volta.** Tocar numa peça do espaço não faz nada, e não há desfazer de jogada: a escolha é de quem joga.
- **Mesa limpa:** acabou, e sai o folheto.

**Por que o erro é da pessoa, e não da mesa.** Numa mesa nova cada desenho aparece exatamente 2 vezes, então não existe par errado. A mesa é feita a partir
de uma ordem que a limpa, e essa ordem continua valendo para o que restou: enquanto sobra lugar no espaço, há sempre um par à vista. Só encalha
quem guarda 4 sem par. Medido com jogador simulado, em 300 mesas de cada: guardando sem olhar em 1 de cada 5 toques, 9% das mesas pediram
para embaralhar; em metade dos toques, 48%.

**Mesa antiga** (desafios de 24 e 25/12/2026 e partidas salvas da primeira versão) pode ter o mesmo desenho 4 vezes, e nela dá para formar o par
errado. Aí a dica mostra o caminho e, se nem ela achar, chama para o Embaralhar, que sempre resolve.

---

## 4. As formações

São **24**, de até 7 colunas por 8 linhas e no máximo 3 camadas. Nenhuma peça começa totalmente escondida (medido).

| Tamanho | Mesas, com o número de peças |
|---|---|
| **Curta** (38 a 50) | Janela 48, Laço 50, Pipa 48, Balaio 48, Coração 44, Casa 44, Barco 42, Peixe 42, Mandacaru 46, Ampulheta 50, Escada 46, Guarda-chuva 38 |
| **Média** (56 a 72) | Ilha 72, Sanfona 70, Portão 72, Quintal 72, Borboleta 56, Sol 56, Troféu 56, Castelo 62, Gato 56, Cogumelo 56, Ferradura 58, Ponte 58 |

As 4 primeiras de cada tamanho são da primeira versão. No jogo livre a formação é sorteada sem repetir as 3 últimas daquele
tamanho, a não ser que a pessoa escolha a mesa. O tamanho diz quanto dura, não quanto é difícil.

---

## 5. As telas

| Tela | O que tem | O "voltar" do celular |
|---|---|---|
| **1. Abertura** | Continuar (só com partida salva), Desafio do dia, Jogo livre; embaixo: Meus folhetos, Estatísticas, Config, Como jogar | Sai para o catálogo |
| **2. Jogo livre** | Sortida, Curta ou Média (lembra a última), Jogar e, embaixo, "Ou escolha a mesa": as 24, com desenho, nome e pares | Abertura |
| **3. Partida** | No alto: pausa, o espaço e os pares que faltam, com o tempo se a pessoa ligar. Uma linha de recado, a mesa, e no pé Dica e Embaralhar. O Desfazer aparece só depois de Recomeçar | Pausa |
| **4. Pausa** | Continuar, Recomeçar, Config, Como jogar, Sair e guardar | Sai, com a partida salva |
| **5. Folheto pronto** | O folheto, tempo, dicas e, se houve, quantas vezes embaralhou. "Próxima mesa" grande e "Meus folhetos" menor. Seta de voltar no alto | Durante a festa, pula; depois, Abertura |
| **6. Meus folhetos** | O mês, com a miniatura de cada desafio feito; dias passados podem ser jogados. Embaixo, os 12 últimos do jogo livre. Vindo de um desafio, abre no mês dele | Abertura |
| **7. Um folheto** | O folheto grande, com tempo, dicas e embaralhadas | A tela de onde veio |
| **8. Config** | Aparência, "Destacar as peças livres", som, vibração, mostrar o tempo, menos movimento | De onde veio |
| **9. Estatísticas** | Por tamanho: mesas limpas e melhor tempo. Os níveis antigos entram somados | Abertura |
| **10. Como jogar** | 3 cartões com figuras animadas | O mesmo que Pular |

**Textos do Como jogar:**

1. **Ache o par.** Toque numa peça livre e ela sobe para o espaço. Achou a igual, as duas somem.
2. **Só as livres.** Uma peça está livre quando não tem nada em cima e um dos lados, esquerdo ou direito, está vazio.
3. **Cabem 4 no espaço.** Peça que subiu não volta. Encheu? Só entra a igual a uma delas. Se não houver, embaralhe.

**Próxima na hora:**

- **"Próxima mesa" vale desde que o folheto aparece,** até no meio da festa: um toque só corta a festa e abre a mesa nova. Os primeiros 0,25 s não
  contam, para o último toque da partida não apertar o botão.
- Ela segue o tamanho escolhido no Jogo livre, também depois de um desafio ou de uma mesa escolhida a dedo.
- **Do toque à mesa nova: 25 a 42 ms (medido, no PC).** Há mesas de reserva feitas em segundo plano.
- Se já há uma partida livre pela metade, o botão diz "Continuar o jogo livre" e a abre, sem perguntar.
- **"Arrumando a mesa…",** com Cancelar, só aparece quando não há reserva e o sorteio demora.

**Situações sem tela própria:**

- **Recomeçar** volta à mesma mesa, sem perguntar. O recado diz "Desfazer traz a partida de volta." até a primeira jogada. Tempo, dicas e
  embaralhadas voltam a zero, e o Desfazer devolve os três junto com a mesa.
- **Começar outra mesa livre com uma pela metade** (pelo Jogo livre) pergunta: "Trocar a partida guardada por uma nova?". O botão de destaque é
  "Continuar a guardada", embaixo; o outro, "Começar outra", em cima. Quem insiste em "Jogar" tem o dedo embaixo, e ali fica o que não apaga nada.
- **Cabem duas partidas guardadas:** uma livre e uma do desafio. Começar o desafio de outro dia com um pela metade faz a mesma pergunta.
  "Continuar" abre a última que foi jogada.
- **Depois do último par** nada mais responde até o folheto, e a partida deixa de estar guardada.
- **Desafio do dia já feito:** o botão de destaque da abertura passa a ser Jogo livre.
- **Partida salva que não abre:** é descartada, com um aviso de uma linha na abertura.
- **A mesa nunca muda de lugar:** a linha de recado existe sempre, vazia ou não.
- **O jogo aberto em duas abas:** vale o que foi jogado por último. Quem volta para uma partida que andou na outra a vê como ficou, já na
  pausa. Se lá ela acabou ou foi trocada, vai para a abertura.
- **Celular deitado:** aviso para virar em pé. Tablet: mesma tela, com a mesa até uns 520 px.

---

## 6. O toque

| Detalhe | Como fica |
|---|---|
| **Pegar** | A resposta sai ao encostar o dedo, não ao soltar |
| **Tocar perto** | No vazio, vale a peça livre mais próxima, até 14 px. Sobre uma presa, só até 5 px: o toque já joga, e quem tocou na presa não quer a vizinha |
| **Tocar numa presa** | Ela treme de leve e as peças que a prendem piscam uma vez |
| **Tocar na lateral** | A lateral que se vê é da peça dela, como a face |
| **Toque duplo no mesmo ponto** | Na mesa, o segundo em menos de 0,2 s não conta: levaria a peça de baixo sem a pessoa ver. No espaço, em menos de 0,3 s: a vizinha escorrega para baixo do dedo |
| **Tocar numa do espaço** | Ela volta para a mesa. A área vai até a vizinha |
| **Tocar assim que a partida aparece** | Nos primeiros 0,4 s nada responde ao dedo, ao abrir a mesa e ao fechar a pausa: é onde cai o segundo toque de quem bateu duas vezes no botão |
| **Tocar durante a montagem** | Vale nas peças que já caíram, e a primeira jogada assenta o resto. No vazio, ou na que ainda não apareceu, nada muda |
| **Tocar durante a onda** | Ela termina e o toque já vale, menos na peça que ainda mostrava o desenho antigo |

**Medido:** com o dedo desviando uns 2 mm, nas 24 formações, na menor tela, o teste exige 92% ou mais na peça certa e no máximo 6% em outra.

---

## 7. Dica, desfazer e embaralhar

- **Dica:** marca as duas peças do par, na mesa ou no espaço. Com o espaço cheio e sem par, mostra o Embaralhar.
  Havendo lugar no espaço, quem só segue a dica limpa qualquer mesa nova.
- **A dica fica** enquanto a pessoa pega as peças dela; outra jogada a apaga. Pedir de novo com ela na tela não conta outra.
- **Desfazer** só existe logo depois de Recomeçar, até a primeira jogada, e traz a partida de volta.
- **Embaralhar** está sempre à mão. Devolve as do espaço e troca os desenhos de tudo o que falta, sempre para uma mesa com saída.
- **Melhor tempo** só vale se aquela mesa nunca teve dica nem embaralhada, mesmo depois de recomeçar.
- **O tempo para** na pausa, com a Config ou o Como jogar abertos e quando o app sai da tela.

---

## 8. Movimento e som

| Quando | Imagem | Som | Vibração (Android) |
|---|---|---|---|
| **Mesa nova** | As peças caem no lugar em onda, camada por camada, 850 ms | Teclado mecânico: uma tecla a cada 35 ms e a barra de espaço no fim | Nenhuma |
| Pegar | A peça voa para o espaço, 180 ms | Toque de madeira | Nenhuma |
| **Par** | A peça chega ao lado da igual, as duas batem como carimbo e somem, 370 ms | Batida de carimbo, uma nota acima da anterior | 12 ms |
| Peça que fica livre | Acende | Nenhum | Nenhuma |
| Peça presa | Treme de leve | Toque abafado | Nenhuma |
| Espaço cheio | O espaço treme e a moldura em volta acende. Ela fica à vista, mais fraca, enquanto houver 4 | Dois toques graves | Nenhuma |
| Embaralhar | As do espaço voltam e as peças viram, em onda, uma faixa por vez: a mesa nunca some | Baralhar de madeira | Nenhuma |
| **Mesa limpa** | O papel desce, os carimbos caem na ordem do jogo e o último bate grande | Um toque por carimbo e um acorde | 20, 60, 40 ms |

**A festa bate o último carimbo em 1,15 s, e um toque pula.** A primeira jogada, ou a pausa, cala o teclado da montagem. Nada pisca repetidamente.

- **A montagem é só da mesa nova.** Continuar uma partida abre direto.
- **Sons feitos na hora pelo celular.** Nenhum arquivo de áudio.
- **Menos movimento:** tudo só esmaece, a mesa e o folheto aparecem prontos, e não há teclado.

---

## 9. Acessibilidade e desafio do dia

- Peças de 39,5 px ou mais de largura no celular de 320 × 568, na mesa (medido).
- O leitor de tela anuncia desenho, livre ou presa, e a posição: "Galo, livre, linha 3, coluna 5, camada 2". Peça no meio de duas: "entre as
  colunas 4 e 5". No espaço: "Galo, no espaço".
- Letra aumentada em 130% sem corte em nenhuma tela (medido em 320 px): no Jogo livre, a grade de mesas passa de 3 para 2 colunas. No desenho da
  peça presa, contraste de 3 ou mais nas camadas em que ela aparece, nos dois temas.
- Pelo teclado, as setas andam entre as peças livres e Enter pega. O foco não se perde quando a peça muda de lugar.
- Cada desenho tem nome, e a dica também fala: "Par de Galo. Uma está no espaço.".

**O desafio do dia:**

- Um por dia, igual para todo mundo: sorteado pela data, sem internet. O tamanho aparece antes de jogar.
- Dias passados ficam abertos, a partir de 24/12/2026.
- As regras do sorteio ficam congeladas por versão, e uma tabela diz qual vale a partir de cada data. **24 e 25/12/2026** são da versão 1, com
  níveis, e não mudaram. **De 26/12/2026 em diante** vale a versão 2: sem níveis, com as 24 formações.
- Cada folheto guarda o nome dos desenhos na ordem: mudar a lista não muda folheto antigo.

---

## 10. Decisões

**Versão 2 (24/12/2026): o dono jogou e pediu.** Os detalhes foram decididos por nós, porque ele pediu para não ser perguntado.

| O que ele disse | O que mudou |
|---|---|
| Detestou o aviso "assim não dá para terminar" | Saíram o aviso, a folha Travou, "voltar N jogadas" e a opção da Config |
| Quer um espacinho de 4 cartas, como nos outros que joga | O espaço, no alto da tela |
| "A dificuldade é cadê o símbolo": é passatempo | Saíram os níveis. Cada desenho aparece 2 vezes |
| Quer mais formatos | De 8 para 24, e dá para escolher a mesa |
| Quer jogar de novo muito rápido, com a mesa se montando e barulhinho de tecla | "Próxima mesa" na hora, a montagem e o teclado |
| Teve dificuldade de ver o que é 3D | O relevo da seção 2.1 |

**Depois de jogar a versão 2 (24/12/2026):** ele achou bem melhor e pediu uma mudança: peça recolhida não pode ser devolvida, "foi opção do
jogador e ele deve de certa forma ser punido por errar". Saíram o devolver e o Desfazer das jogadas, que dava no mesmo. Vidas e um modo corrida
ele pediu para pensar: não estão no jogo.

**Primeira versão (23/12/2026),** decidida pelo chat coordenador por delegação do dono, e ainda valendo:

- Visual de cordel, ícone 1 (Mandacaru) e o folheto no fim.
- No ícone, o mandacaru da frente precisa ser lido em 24 e 32 px, e a flor tem pétalas: a de pontas parecia uma estrela vermelha.
- A Estrela saiu e entrou o Boi: era o desenho mais confundido e, preta e vermelha, podia parecer símbolo de partido.

**Padrões da Config:** aparência igual à do celular; destacar, som e vibração ligados; tempo escondido; menos movimento segue o celular.

---

## 11. Limites

- A versão 2 não foi testada em celular real: nem o toque, nem a vibração. Ninguém ouviu os sons novos.
- Quem já viu o Como jogar antigo não vê o novo sozinho: ele está na abertura e na pausa.
- Quem corta a festa em "Próxima mesa" ouve o acorde junto com o começo do teclado.
