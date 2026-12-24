# Ciranda — Design do jogo

> **O que é:** como a Ciranda se apresenta e responde ao dedo. O porquê das escolhas está no
> [estudo](cruzadinha-estudo.md).
>
> **Para ver e jogar:** abra [ciranda-telas.html](../../prototipos/cruzadinha/ciranda-telas.html) com dois
> cliques. É o jogo em miniatura: gera partidas na hora, com 90 rodas de amostra, e tem todas as telas.
>
> **(medido)** = conferido por programa no navegador do PC, com dedo simulado.
>
> Status: ✅ **telas, festa e ícone aprovados em 23/12/2026** pelo coordenador, por delegação do dono (seção 10). Os ajustes
> que ele pediu já estão no texto; as imagens são de antes deles. Construção: [fase-9-cruzadinha.md](../fase-9-cruzadinha.md).

---

## 1. Os 6 pilares

1. **O gesto é a dança.** As letras estão de mãos dadas; o dedo passa a fita entre elas.
2. **O dedo nunca espera.** A próxima palavra pode começar enquanto as letras da anterior ainda voam.
3. **Não dá para perder.** Sem relógio, vida, moeda ou bronca.
4. **Nunca só cor.** Letra escolhida cresce e ganha contorno grosso; opção marcada tem ✓.
5. **A dica é da pessoa.** Ela escolhe a casa, quantas vezes quiser.
6. **O prêmio é a festa.** A roda dança uma volta e as flores se espalham.

---

## 2. Identidade

**Nome:** Ciranda (escolha do dono). **Visual:** uma roda de gente de mãos dadas e as flores da chita.

| Elemento | Como é |
|---|---|
| **Roda** | Letras em bolas claras, ligadas por braços que pendem um pouco, com as mãos juntas no meio |
| **Traço** | Fita dourada |
| **Casa da grade** | Quadrado claro de cantos arredondados; preenchida, fica rosa-claro com letra vinho |
| **Marca na abertura** | CIRANDA tem 7 letras: a própria roda do jogo escreve o nome |
| **Festa** | Flores de chita em 5 cores. Só aparecem no fim, para a partida ficar limpa |
| **Letra** | Nunito, que já está no projeto |

### 2.1 O que não pode lembrar o Words of Wonders e os parecidos

| Neles | Na Ciranda |
|---|---|
| Disco translúcido sobre foto de paisagem | Roda aberta, de braços dados, sobre fundo liso |
| Uma só cor viva em casa, bola e traço, com letra branca | Casa rosa-clara, bola clara, fita dourada, letra escura |
| Pílula colorida com a palavra | Palavra escrita direto no fundo |
| Setas no centro da roda; botões redondos em volta | "Misturar" e "Dica" escritos ao lado da palavra; centro vazio |
| Lâmpada, martelo, moedas, medidor de bônus | Dica grátis, com nome |
| Viagem, países, mapa, fases numeradas | Desafio do dia e jogo livre |

### 2.2 O nome

Consulta pública ao INPI em 23/12/2026, marca idêntica "CIRANDA":

| Classe | O que existe |
|---|---|
| 9, programas | Um registro, de uma empresa de sistemas, **extinto** em 31/03/2026 |
| 28, jogos e brinquedos | Nenhuma idêntica. Parecida, em vigor: CIRANDA BRINQUEDOS |
| 41, entretenimento | Uma em vigor, só para palestras e educação; um pedido negado, com recurso; outro negado |
| Outras parecidas, em vigor | CIRANDA CULTURAL e CIRANDA DIGITAL, da editora; CIRANDA CIRANDINHA, da Globo; CIRANDA KIDS |

**Na prática (dedução, não é parecer de advogado):** para um app pessoal, grátis e fora das lojas, o risco parece baixo. **Para publicar
numa loja, vender ou registrar, o nome é disputado** e seria preciso rever. O id `cruzadinha` permite trocar o nome sem ninguém perder o progresso.

### 2.3 Ícone

Três propostas em [cruzadinha-logos/](cruzadinha-logos/), vistas em 48, 32 e 24 px
[ao lado dos outros jogos](../../prototipos/cruzadinha/capturas/ciranda/icones.png).

| Proposta | A favor | Contra |
|---|---|---|
| **1. Roda com fita** ([ver](cruzadinha-logos/logo-1-roda.svg)) | Mostra o gesto | Some em 24 px; lembra senha de celular |
| **2. Flor** ([ver](cruzadinha-logos/logo-2-flor.svg)) | A mais nítida em qualquer tamanho; é a flor que abre no fim; seis pétalas em roda | Não diz que é jogo de palavras |
| **3. C de mãos dadas** ([ver](cruzadinha-logos/logo-3-c.svg)) | A inicial do nome | Parece o C do Connect |

**Escolhida: 2, a flor.**

---

## 3. Cores

| Uso | Claro | Escuro |
|---|---|---|
| Fundo · cartões | `#fbf6f1` · `#ffffff` | `#1a1220` · `#281d30` |
| Texto · texto suave | `#2c1a33` · `#685670` | `#f8eef7` · `#c0afc7` |
| Contorno · braços | `#8f7d97` · `#ead7cc` | `#86749a` · `#46344f` |
| Casa pronta · letra dela | `#f8d5e2` · `#6d0f38` | `#642749` · `#ffe6f0` |
| Fita · letra tocada | `#b26a00` · `#ffefca` | `#ffc247` · `#4b3a17` |
| Botão principal · texto dele | `#a81e57` · `#ffffff` | `#ff8ab8` · `#2c0a1b` |

Flores, iguais nos dois temas: magenta `#a81e57`, verde `#1d6f4a`, azul `#2457a8`, laranja `#a84a10`, roxo `#6b3fa0`; miolo dourado. Exceção: a flor do meio da roda usa a cor do botão principal, que é rosa no escuro.

**Contraste (medido, 24 pares):** o menor texto tem 6,2 para 1 (mínimo 4,5); o menor contorno tem 3,5 (mínimo 3). Os braços são enfeite.
As cores ficam em [cores.mjs](../../prototipos/cruzadinha/telas/cores.mjs), que refaz a conta.

---

## 4. As telas

| Tela | O que tem | O "voltar" do celular |
|---|---|---|
| **1. Abertura** | Continuar (só se algo já foi feito nela), Desafio do dia (com "4 de 6 palavras" se começado, "Pronto" se feito), Jogo livre; embaixo: Meus dias, Config, Como jogar | Sai para o catálogo |
| **2. Jogo livre** | Letras (5, 6, 7), palavras com − e +, atalhos 4, 6, 8, 12, Jogar. Lembra a última escolha | Abertura |
| **3. Partida** | Pausa, "3 de 8 · +2" (as extras), grade, palavra, Misturar e Dica com fundo claro, roda. A tela não apaga | Pausa |
| **4. Dica** | As casas vazias ficam douradas: a pessoa toca numa, ou em Qualquer, que sorteia | Cancela a dica |
| **5. Pausa** | Continuar, Config, Como jogar, Sair e guardar | Sai, com a partida guardada |
| **6. Ciranda completa** | Palavras, extras e dicas; quais foram as extras; Início e Próxima. No desafio, "Jogo livre" no lugar de Próxima | Abertura |
| **7. Meus dias** | Totais e o mês, começando na segunda. Dia feito mostra o desenho da grade; dia começado, um risco embaixo do número. Dia passado pode ser jogado | Abertura |
| **7b. Dia pronto** | A grade pronta, palavras, extras e dicas, e Jogar de novo | De onde veio |
| **8. Config** | Aparência, Som, Vibração (só onde existe), Menos movimento, Créditos | De onde veio |
| **9. Como jogar** | 3 cartões. Aparece sozinho só antes da primeira partida | Volta um cartão; no primeiro, volta à tela de onde veio. A seta da tela faz o mesmo |
| **10. Créditos** | Palavras, letra e "Ler as licenças", que abre os textos inteiros | Config; das licenças, créditos |

### 4.1 Textos exatos

| Onde | Texto |
|---|---|
| Começo da partida | Ligue as letras e forme palavras |
| Palavra curta | Pelo menos 3 letras |
| Palavra extra | **RAP** palavra extra! |
| Extra repetida | **RAP** extra, já achada |
| Repetida | **PIOR** já está na grade |
| Desconhecida | **SROA** não conheço esta |
| Palavrão | Nada: a palavra só some |
| Extra com duas grafias | **AVÓ / AVÔ** palavra extra!. As duas valem, sempre. A segunda só aparece se também for conhecida: DIÃ vale, mas o jogo mostra só DIA |
| Uma palavra fecha outra | **ESMAGAR** e GRAMA |
| Dica fecha uma palavra | **GRAMA** completa |
| Dica | Toque numa casa vazia · Cancelar · Qualquer. Depois: Uma letra aberta |
| Fim | Ciranda completa! · 8 palavras · 3 extras · sem dica |
| "Continuar partida" no catálogo | Desafio do dia · 3 de 8 palavras; ou Jogo livre · 3 de 8 palavras. Com as duas: Desafio do dia 3 de 8 · Jogo livre 2 de 6 (o × de lá apaga as duas) |
| Trocar a livre guardada | Trocar a partida guardada por uma nova? O que você já fez nela será perdido. · Começar uma nova · Continuar a guardada · Cancelar |
| Trocar o dia guardado | O desafio de 5 de dezembro está pela metade. Trocar por este? O que você já fez nele será perdido. · **Continuar o de 5 de dezembro** (em destaque) · Trocar · Cancelar. Se o guardado for o de hoje: "O desafio de hoje" |
| Dia pronto | 23 de dezembro · 6 palavras · 3 extras · sem dica · Extras: RAP, AVÓ / AVÔ · Jogar de novo |
| Como jogar 1 | **Ligue as letras.** Arraste o dedo de uma à outra e solte. Não ligue para acentos: A vale também Á, Â e Ã, e C vale Ç. (O desenho liga M, A, C, A, e a grade mostra MAÇÃ) |
| Como jogar 2 | **Ou toque nelas.** Toque uma letra por vez, na ordem, e depois em Enviar. |
| Como jogar 3 | **Complete a grade.** Uma palavra que não está na grade conta como extra. Travou? A Dica abre uma letra, quantas vezes você quiser. |

**Créditos, texto exato** (o endereço vem do repositório configurado no app, como no Letras):

> **Palavras:** lista derivada do VERO 3.2, o verificador ortográfico do LibreOffice. Copyright © 2006–2013 Raimundo Santos Moura e
> colaboradores. Licenças LGPL 3 e MPL 2.0, sem garantia; a lista, o programa que a gerou e as licenças estão no repositório: *(link para
> ferramentas/cruzadinha)*. O uso das palavras foi conferido com FrequencyWords, de Hermit Dave (CC BY-SA 4.0), feito das legendas do
> OpenSubtitles.
>
> **Letra:** Nunito (OFL).
>
> *Botão:* Ler as licenças

**Outros textos:** partida que não abriu: "A partida guardada não abriu e foi descartada." · Celular deitado: "Vire o celular em pé para jogar" ·
Calendário, falado: "23 de dezembro, hoje: pronto", "pela metade" ou "em aberto".

### 4.2 Situações sem tela própria

- **Começar outra livre com uma pela metade** pergunta antes (texto em 4.1). Vale também se só houver extra ou dica. A do dia fica num espaço separado.
- **Abrir outro dia com um dia pela metade** pergunta antes (4.1). Fica guardado um dia por vez, como no Connect.
- **Dia já feito:** tocar nele, na abertura ou em Meus dias, abre a tela Dia pronto. Jogado de novo, continua marcado com o primeiro resultado e não soma outra vez.
- **Dia feito e refeito pela metade:** a abertura e o calendário mostram Pronto; em Dia pronto, o botão vira "Continuar · 1 de 6".
- **As perguntas de troca** ignoram o toque nos primeiros 0,7 s: um toque duplo não escolhe nada.
- **Trocar a partida guardada** só apaga a antiga na primeira palavra, extra ou dica da nova. Quem troca e sai sem jogar reencontra a antiga. É de propósito.
- **Da última palavra ao cartão** não há pausa: o botão some, e o "voltar" ou uma tecla abre o cartão na hora. A partida conta na última palavra, então fechar o app na festa não perde nada.
- **Dois "voltar" seguidos sem tocar na tela** saem para o catálogo: é limite do app inteiro (o Chrome só deixa segurar o "voltar" depois de um toque). Nada se perde.
- **Voltar no primeiro Como jogar** volta à tela anterior, sem começar a partida, e ele aparece de novo na próxima vez. Pular e Jogar contam como visto.
- **Duas abas abertas:** cada uma relê o que está guardado antes de gravar; nenhuma apaga a partida da outra. Se a mesma partida andou em outra aba, esta volta para a abertura com "Esta partida mudou em outra aba.", e Continuar traz a mais nova.
- **Partida sem nada feito** (nenhuma palavra, extra ou dica) não é guardada, então nunca aparece em Continuar.
- **Próxima** repete as letras e a quantidade de palavras da partida que acabou.
- **Os três totais** somam uma vez só, quando a ciranda fica completa: uma ciranda, as palavras da grade e as extras. Partida largada não soma.
- **Virou a meia-noite com o app aberto:** a partida continua e conta para o dia em que começou. Abertura e Meus dias mudam de data sozinhos.
- **Data no futuro no que está guardado** (relógio do celular mexido): não quebra nem é apagada.
- **Pausa no meio de uma palavra tocada letra por letra:** as letras continuam acesas na volta. A dica aberta é cancelada.
- **De 7 para 5 letras com 12 palavras:** mostra 8, e volta a 12 quando a pessoa volta para 7.
- **Partida guardada que não abre:** é descartada, com um aviso de uma linha na abertura.
- **A tela muda de tamanho no meio do traço:** a partida fica do tamanho que estava, em px, até o dedo sair. A roda não anda debaixo dele.
- **Celular deitado:** aviso para virar em pé. **Tablet:** o mesmo desenho, com até 460 px de largura.

---

## 5. O gesto

As regras são as da [seção 6 do estudo](cruzadinha-estudo.md#6-o-gesto). O que o protótipo acrescentou:

| Detalhe | Como ficou |
|---|---|
| **Tocar letra por letra** | Misturar e Dica viram Apagar e Enviar |
| **Tocar na casa da dica** | Vale a casa vazia mais perto do dedo, então casa pequena não atrapalha |
| **Toque a mais** | Os dois botões trocam de função no mesmo lugar. Por 0,4 s **contados da troca**, tocar de novo não faz nada; o toque ignorado não recomeça a conta |
| **Toque logo depois de um arrasto rápido** | A roda segura o gesto do navegador (`preventDefault` no `touchstart`, com `passive: false`); sem isso, o primeiro toque em Dica, Misturar ou Pausa se perde |
| **Começar no vazio** | O dedo que encosta no vazio da roda e entra numa letra começa o traço por ela |
| **Dois polegares** | Se o primeiro dedo só tocou numa letra, o segundo toque vale também, na ordem em que encostaram. Vale também nos botões ao lado: Enviar e Apagar respondem ao soltar o dedo, com o outro ainda na roda. Misturar e Dica, só com o outro dedo no vazio da roda: numa letra, ela entra, o botão troca de função e o toque não vale. Se o primeiro já arrasta, o segundo é ignorado |
| **Letra que voa** | Não recebe toque. Sem isso ela passava por cima da roda e engolia a palavra seguinte (achado e corrigido) |
| **Misturar** | As letras deslizam para o novo lugar, e a roda sempre muda. A nova ordem também nunca mostra palavrão nem palavra pedida |

---

## 6. Efeitos e sons

| Quando | Imagem | Som | Vibração (Android) |
|---|---|---|---|
| Nova letra | Cresce, 90 ms | Marimba, uma nota acima da anterior | Nenhuma |
| Voltar uma letra | Apaga na hora | A mesma nota, grave e baixa | Nenhuma |
| **Palavra certa** | As letras voam da roda até as casas, uma a uma; a roda dá um passo. ~0,6 s, sem travar o dedo | Escala subindo e duas notas juntas | 14 ms |
| Extra | O contador sobe | Duas notas | 8 ms |
| Já está na grade | As casas dela pulam, 260 ms | Uma nota suave | Nenhuma |
| Misturar | As letras deslizam, 220 ms | Quatro notas rápidas | Nenhuma |
| Não conheço | A palavra balança, 180 ms | Um toque grave | Nenhuma |
| Dica | A letra brota na casa | Uma nota | Nenhuma |
| **Ciranda completa** | Linha do tempo abaixo | Melodia nossa, de 8 notas, com um tambor | 20, 60, 40 ms |

**Ciranda completa, ~2,3 s da última palavra até o cartão, e um toque pula (abaixo):** (1) a última palavra chega; (2) a roda dá uma volta inteira, com as letras coloridas e em
pé, e uma flor abre no meio; (3) a grade pula em roda, dourada, enquanto flores sobem; (4) o cartão sobe e deixa a grade à vista. Nada pisca.

- **O toque que pula a festa só abre o cartão,** ao soltar o dedo. Os botões do cartão só aceitam o toque que começou neles, 0,4 s ou mais depois de ele aparecer.
- **Sons feitos na hora pelo celular.** Nenhum arquivo de áudio. A melodia é nossa, não é a da cantiga.
- Convivem com a música da pessoa e respeitam o silencioso do iPhone, como nos outros jogos.
- **Menos movimento:** sem voo, giro nem flores soltas; as letras ganham cor, a flor aparece pronta e o cartão vem.

---

## 7. Acessibilidade

- Tudo se joga só com toques, ou pelo teclado (medido: partida completa só com toques).
- Letras de 50 px; botões de 44 px ou mais. **Exceção:** os dias do calendário têm 39 px em 320 de largura; 7 colunas não deixam mais.
- **Letra do celular em 130% e 200%:** nada é cortado nem rola de lado; páginas de texto rolam para baixo (medido). Na partida, que não rola, o texto cresce até onde cabe.
- **Dica pelo teclado ou leitor de tela:** as casas vazias viram botões, "Horizontal, 4 letras, casa 2, vazia"; as setas andam entre elas.
- **Folhas** (pausa e perguntas): o fundo para, Esc fecha e o foco volta para onde estava. No cartão do fim, Esc vai para a abertura.
- O leitor de tela ouve "esmagar, achada. Também: grama. Faltam 6." e tem a grade em lista: "Horizontal, 4 letras: vazia, i, vazia, vazia".
- Extras, erros e dicas também são falados.
- **Na festa,** a letra nunca se confunde com a casa: contraste de 8,5 ou mais nos dois temas (medido de 20 em 20 ms).

---

## 8. O que foi conferido no protótipo (medido)

- **160 telas:** 20 situações em 320 × 548, 320 × 568, 360 × 780 e 768 × 1024, e com letra de 130% e 200% nas duas do meio. Só o calendário fica abaixo de 44 px.
- **Dedo:** partidas inteiras de 4, 6 e 12 palavras; palavra seguinte começada 0 a 500 ms depois do acerto, 5 de 5; tela mudando
  de tamanho no meio do traço, 6 de 6; dica na casa tocada, 12 de 12.
- **Só com dicas** a partida termina; segundo dedo ignorado durante um arrasto; interrupção descarta a palavra; sair e continuar mantém a grade.
- **Desafio do dia:** 28 dias, 28 partidas diferentes, sempre as mesmas para a mesma data.
- **Palavras:** toda palavra reconhecida que cabe em cada uma das 1.942 rodas do protótipo foi enviada, 222.222 envios: nenhuma recusada, e as caladas seguem caladas.
- **Três revisores tentaram quebrar** o design e o protótipo: ~3.000 ações ao acaso sem travar, e 30 observações, algumas repetidas, todas tratadas no protótipo ou neste texto.
- **Conta por movimento do dedo:** 0,1 ms no meio, 0,5 no pior caso, sem contar a pintura da tela.

Imagens: [telas principais](../../prototipos/cruzadinha/capturas/ciranda/folha-1-telas.png) ·
[outras telas](../../prototipos/cruzadinha/capturas/ciranda/folha-2-telas.png) ·
[o acerto e a festa](../../prototipos/cruzadinha/capturas/ciranda/folha-3-momento.png) ·
[tela pequena](../../prototipos/cruzadinha/capturas/ciranda/folha-4-pequena.png)

---

## 9. Como será construído

```
src/games/cruzadinha/
  manifest.ts · jogo.tsx · cruzadinha.css · logo-simbolo.svg
  motor/     sorteio, letras, grade, acervo, gerador, desafio do dia, jogo livre   (puro, 100% testado)
  regras.ts · gesto.ts · festa.ts · anuncios.ts                                   (puros, 100% testados)
  mesa.ts    a grade, a roda e o dedo na tela
  dados/     as listas, em .ts, para funcionarem sem internet
  palavras.ts · historico.ts · memoria.ts · preferencias.ts · som.ts · textos.ts · fontes.ts · licencas.ts
  telas/ · componentes/
ferramentas/cruzadinha/   o filtro, os critérios e os créditos das listas
```

- **O nome fica num lugar só** (`textos.ts`), para trocar fácil. O id não muda.
- **Fora da pasta do jogo:** as linhas da Ciranda em `vitest.config.ts`, `docs/PLANO.md`, `README.md` e `.gitignore`.
- **Contagem de uso:** não é gravada: `gerar.mjs` lê a fonte, usa os números na memória e escreve tudo em ordem alfabética. `ferramentas/cruzadinha/privado/` guarda só listas de trabalho, fora do git.
- **Cada arquivo de lista** leva no topo o aviso do VERO, a data da mudança e as licenças. Os textos das licenças ficam em `ferramentas/cruzadinha/CREDITOS.md`, que vai inteiro dentro do app. A permissão do dono é a de 23/12/2026 (estudo, seção 12).
- **Ordem:** motor e listas → gesto e roda → partida e guardar → acerto e festa → outras telas → acessibilidade → revisão no navegador.

### 9.1 O que é guardado

| O quê | Para quê |
|---|---|
| **Partida livre e partida do dia,** uma de cada: a grade inteira, a ordem da roda, achadas, casas abertas, extras, dicas, a data do desafio, id e versão; e qual foi a última jogada | Continuar igual mesmo se a lista de palavras mudar |
| **Dias feitos:** a grade, quais foram as extras e quantas dicas, do primeiro resultado | Meus dias e Dia pronto |
| **Jogo livre:** rodas já usadas em cada medida e as palavras das últimas 100 partidas | Repetir pouco |
| Totais, última escolha, preferências, "já viu Como jogar" | — |

### 9.2 O desafio de um dia nunca muda

O dia usa uma **cópia congelada** das palavras pedidas, das rodas e das caladas, com versão. Trocar uma palavra só (testado: tirar CASTOR) mudaria
39 de 60 dias. Então: lista nova vira versão 2, com data de início, e a versão 1 continua no app (~40 KB).

- **A semente leva a versão da lista e a do gerador.** Mudar o código do gerador sobe a versão dele.
- **A ordem da roda** só evita as palavras da cópia congelada, então a lista de reconhecidas pode crescer sem mudar nada no dia.
- **As rodas saem de uma lista embaralhada uma vez,** uma por dia corrido: com 6 letras nenhuma volta antes de 272 dias; com 7, de 576.
- **O teste guarda a grade e a ordem da roda** de datas fixas.

### 9.3 Repetir pouco no jogo livre

Entre 20 rodas ainda não usadas, o jogo pega a de palavras menos vistas; dentro dela, as mais vistas vão para o fim da fila. Em 100
partidas seguidas, a palavra que mais volta (medido):

| Letras e palavras | Sorteio puro | Com memória |
|---|---|---|
| 5 e 4 | 6,6 vezes | **3,0** |
| 6 e 6 | 8,8 | **3,4** |
| 6 e 8 | 9,6 | **4,0** |
| 6 e 12 | 25,8 | **8,6** |
| 7 e 8 | 8,2 | **3,2** |
| 7 e 12 | 16,4 | **5,6** |

Por isso 6 letras continua indo até 12 palavras. Mesmo assim, é a medida que mais repete: só 127 rodas servem, e 54% das palavras já terão
saído em 100 partidas (38% em 7 e 12). Custa ~4 ms por partida no PC. Com 5 letras e 8 palavras há 29 rodas: 7,2 vezes em 30 partidas.

---

## 10. Decisões

Respondidas em 23/12/2026 pelo coordenador, por delegação do dono.

| # | Pergunta | Resposta |
|---|---|---|
| 1 | O visual, as telas e a festa estão aprovados? | **Sim** |
| 2 | Qual ícone? | **2, a flor** |
| 3 | 6 letras vai até 12 palavras? | **Sim:** repetir 8,6 vezes em 100 partidas é aceitável |

Junto vieram correções e detalhes, todos já neste texto: acentos no Como jogar, dia pronto, desafio pela metade, o "voltar" na pausa, palavras caladas, segunda
grafia, insulto na roda, toque perdido, toque que pula a festa, créditos, contagem privada, botões com fundo, semana na segunda, tela acesa e dedos no vazio ou em dupla.

**Já decidido por nós, por ser detalhe:** dias passados podem ser jogados, a partir do lançamento, como no Connect; a partida não mostra tempo; não
há estatística além dos três totais; "Como jogar" aparece sozinho só uma vez.

---

## 11. Limites

- Nada foi testado em celular real: toque, som no alto-falante, vibração e leveza da festa num aparelho simples.
- Ninguém ouviu os sons ainda; são um rascunho.
- O protótipo usa 90 rodas e guarda tudo só na memória: fechou, zerou.
- Leitor de tela de verdade não foi usado.
