# Jogo de letras em círculo com cruzadinha — Estudo antes do design

> **O que é este documento:** o que precisamos saber antes de desenhar e codar um jogo em que a pessoa liga
> letras num círculo para formar palavras e preenche uma cruzadinha: o gênero e o que não copiar, o
> gerador, as palavras, o gesto, a tela pequena, a identidade e o encaixe. Termina com as **decisões do dono** (seção 12).
>
> Base: 3 pesquisas (gênero e gesto, nomes, encaixe no código), 7 leituras de palavras por agentes e **1 protótipo**
> jogável e medido, em [prototipos/cruzadinha/](../../prototipos/cruzadinha/LEIAME.md).
>
> **Como ler:** link ao lado = a fonte afirma. **(visto)** = olhamos na tela ou no código em 23/12/2026. **(medido)** =
> rodamos no protótipo, no PC. **(dedução)** = conclusão nossa. **Nada foi medido em celular real.**
>
> **Revisado em 23/12/2026** por 3 agentes que tentaram derrubar tudo: gesto, listas, visual e perguntas mudaram por causa disso.
>
> Status: ✅ **decidido pelo dono em 23/12/2026** (seção 12). O jogo se chama **Ciranda**; por dentro, `cruzadinha`.
> O design está em [cruzadinha-design.md](cruzadinha-design.md).
> Tamanho do trabalho: **médio** (gerador, gesto novo e lista de palavras; um celular).

---

## 1. Resumo em 10 linhas

1. **O jogo:** 5 a 7 letras num círculo. A pessoa passa o dedo de letra em letra; cada palavra certa preenche a grade.
2. **É um gênero, não invenção de uma empresa.** Nome, cara, textos e fases serão nossos (seção 3).
3. **Cruzadinhas feitas na hora, no próprio celular e sem internet.** Em 21.000 geradas, nenhum defeito; ~3 ms em média no
   caso mais pesado, no PC (medido).
4. **2.774 palavras comuns podem ser pedidas,** lidas uma a uma por agentes *(corrigido na construção: são 3.022 na lista, mas 214 nunca
   saem, porque a roda delas não dá 3 palavras, e outras 34 saíram com as rodas que formavam insulto)*. Outras ~32 mil são reconhecidas.
5. **Há 1.912 rodas de letras,** e cada uma dá várias grades.
6. **A grade mostra os acentos;** no círculo, A vale Á, Â e Ã, e C vale Ç.
7. **O gesto exigiu uma regra nova:** na tela pequena, com 7 letras, o jeito simples de "encostou, pegou" erra ~1 em
   cada 8 palavras de um dedo rápido simulado; o nosso, ~1 em cada 22 (medido).
8. **Cabe em 320 × 548 sem rolar,** até com 12 palavras (medido). Dá para jogar só com toques.
9. **Partida curta:** a pessoa escolhe quantas letras e quantas palavras. Sem relógio, sem vidas, sem moedas.
10. **Recomendação:** um celular, desafio do dia e jogo livre sem fim, com o nome **Ciranda**.

---

## 2. As regras e o vocabulário

1. Ligue as letras do círculo para formar uma palavra de **3 letras ou mais**.
2. Cada letra do círculo só vale **uma vez por palavra**. Para usar dois A, tem de haver dois A.
3. Se a palavra está na cruzadinha, ela aparece no lugar.
4. **Terminou quando a grade está cheia.** Errar não custa nada.

| Termo | O que é |
|---|---|
| **Roda** | O círculo de letras |
| **Grade** | A cruzadinha |
| **Palavra grande** | A que usa todas as letras da roda. Toda fase tem uma na grade |
| **Palavra extra** | Existe, mas não está na grade |
| **Semente** | Número que fixa os sorteios: mesma semente, mesma fase em qualquer aparelho |

**Detalhes que decidimos:** uma palavra cujas casas já abriram todas (por cruzamento ou dica) conta como achada. Repetir
uma palavra achada faz ela pular na grade, sem bronca. "Não conheço" é diferente de "já achada".

**Como fica diferente do Letras:**

| | Letras | Este |
|---|---|---|
| O que se faz | Adivinhar **uma** palavra escondida | Achar **várias** com letras à vista |
| Letras | As 26, num teclado | Só as da roda, com o dedo |
| Pode perder? | Sim, são 6 tentativas | Não |
| Tamanho da palavra | Sempre 5 | De 3 a 7 |
| Sensação | Tensão e dedução | Calma e descoberta |

---

## 3. O gênero, e o que não vamos copiar

**Roda de letras com cruzadinha existia 10 meses antes do WoW:** Word Cookies, de ligar letras com o dedo, é de 11/12/2016
([loja](https://apps.apple.com/us/app/word-cookies/id1153883316)); Wordscapes, já com cruzadinha, de 14/06/2017
([loja](https://apps.apple.com/br/app/wordscapes/id1207472156), [Wikipedia](https://en.wikipedia.org/wiki/Wordscapes)); Words of Wonders, de 10/04/2018 (dias vistos nos dados da App Store). A lei
brasileira deixa regras de jogo fora do direito autoral, mas protege desenho, texto, música e programa
([Lei 9.610, arts. 7 e 8](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)). Nome e aparência podem ser protegidos por outro caminho, marca
e concorrência desleal ([Lei 9.279](https://www.planalto.gov.br/ccivil_03/leis/l9279.htm)). Isto é pesquisa, não parecer de advogado.

| Do gênero (podemos usar) | Deles (não vamos usar) |
|---|---|
| Letras em círculo ligadas por arraste, com traço | Disco branco translúcido sobre foto; uma cor por fase |
| Cruzadinha que se preenche | Casas translúcidas sobre paisagem; **uma só cor viva** em casa, bola e traço, com letra branca |
| Mostrar a palavra enquanto se forma | A pílula colorida logo acima do disco |
| Misturar as letras | As setas cruzadas no centro do disco (WoW); quatro botões redondos em volta (Wordscapes); dois botões redondos nos cantos de baixo (Roda de Letras) |
| Dica que abre uma letra | Lâmpada, martelo, alvo e foguete, e pagar por eles |
| Reconhecer palavra fora da grade | O medidor de bônus que enche e paga moedas |
| Desafio do dia, dificuldade que varia | Viagem, países, maravilhas, paisagens a destravar, mapa de fases, roleta, equipes, torneios |
| | Nome, logotipo, textos, sons, fases e listas de palavras |

Fontes: lojas do [WoW](https://apps.apple.com/br/app/words-of-wonders-crossword/id1369521645) e do
[Wordscapes](https://apps.apple.com/br/app/wordscapes/id1207472156) (visto). Nosso primeiro esboço repetia a cor única e os botões
redondos; já foi refeito: casa clara, traço de outra cor, letra escolhida só com contorno, e Misturar e Dica escritos ao lado da palavra.

**O que os jogadores dizem** (518 avaliações brasileiras do WoW e 148 do Wordscapes na App Store, contadas por palavra-chave; é
pista, não estatística):

| Queixa ou elogio | O que fazemos |
|---|---|
| Anúncio: em 64 das 128 notas 1 e 2 do WoW | Nenhum |
| Palavra comum recusada: "perna", "mala", "palhaço" | Reconhecemos ~35 mil, e a mesma palavra vale sempre |
| Palavra estranha exigida: "folar", "aia", "anca" | A grade só pede palavra comum no Brasil |
| Acento: "ter que imaginar os acentos" | A grade e a palavra pronta mostram o acento |
| Palavras que se repetem | Evitamos as das últimas partidas (seção 4.4) |
| Não funciona com o leitor de tela do iPhone (uma pessoa, 2019) | Toque letra por letra e anúncios desde o começo |
| Elogios: relaxa, sem tempo, sem internet | É o que já queremos |

---

## 4. O gerador

### 4.1 Como funciona

```
1. Sorteia a roda → 2. Escolhe as palavras → 3. Encaixa, 60 tentativas → 4. Fica com a grade mais compacta e cruzada
```

- **A roda** nasce sempre de uma palavra comum de 5, 6 ou 7 letras, então a palavra grande existe.
- **As outras** saem das comuns que cabem naquelas letras, contando repetidas. **No máximo um terço com 3 letras.**
- **Palavras irmãs não caem juntas:** MENINO e MENINA, FALA e FALAR, CANTO e CANTOR.
- **As que cabem em rodas demais** (ARO, ERA) são sorteadas menos.
- **O encaixe** só aceita uma palavra se ela cruza com outra e não encosta de lado em nenhuma.
- **Cruzamento respeita acento:** Ã só cruza com Ã. Assim a grade pode mostrar CORAÇÃO certo.
- **A ordem das letras no círculo** nunca deixa ler em volta uma palavra da grade nem um palavrão, de 4 letras ou mais. Toda roda
  tem uma ordem assim (medido).

### 4.2 Como conferimos (medido)

Um segundo programa, escrito à parte, pinta a grade, esquece as posições e **lê de volta** linha por linha e coluna por
coluna. O que ele lê tem de ser exatamente a lista pedida. Ele também confere se está tudo ligado, se cada palavra cabe na
roda e se a grade cabe na tela. **Em 21.000 fases, zero defeitos.** Um revisor escreveu outro conferente, do zero, e também não
achou nenhum em 11.939 fases da versão anterior.

| Letras | Palavras | Rodas que servem | Saiu | Média, pior (ms no PC) | Casa em 320 × 568: média, menor |
|---|---|---|---|---|---|
| 5 | 4 | 233 | 100% | 0,5 · 1,1 | 44 · 33 px |
| 5 | 8 | 30 | 100% | 1,3 · 3,9 | 31 · 25 px |
| 6 | 6 | 434 | 100% | 0,9 · 2,3 | 37 · 25 px |
| 6 | 8 | 275 | 100% | 1,4 · 2,8 | 31 · 25 px |
| 6 | 12 | 131 | 99,9% | 2,8 · 5,1 | 26 · 25 px |
| 7 | 8 | 594 | 100% | 1,5 · 2,6 | 30 · 25 px |
| 7 | 12 | 429 | 99,9% | 3,3 · 6,8 | 26 · 25 px |

- Quando não sai, o jogo tenta a semente seguinte.
- **Limites: até 8 palavras com 5 letras e até 12 com 6 ou 7.** Testamos 15: a casa ficava miúda e nem sempre saía.
- **Abrir o jogo a frio levou ~22 ms no PC** (medido): montar uma roda, a primeira fase e a lista das reconhecidas. Se o celular for 10
  vezes mais lento (suposição), ~0,2 s, uma vez só. Para isso, a tabela de quais rodas servem vai pronta no app. **Não
  precisa de segundo plano nem de fases de reserva.**

### 4.3 Dificuldade

Medimos assim: dadas as casas já abertas, **quantas combinações de letras ainda servem** em cada palavra, começando sempre
pela mais fechada. A contagem de combinações foi feita de duas maneiras e bateu em 400 de 400 casos.

| Letras e palavras | Trabalho total, em dobras (metade das fases fica abaixo de) |
|---|---|
| 5 e 4 | 18 |
| 6 e 6 | 34 |
| 6 e 8 | 44 |
| 7 e 8 | 54 |
| 7 e 12 | 78 |

(Dobras: cada uma dobra as combinações a considerar.)

**O que isso ensina:** o que pesa é **quantas letras** e **quantas palavras**. São duas escolhas que a pessoa entende, então não
precisamos de níveis com nome inventado. **O que a medida não vê:** se a palavra vem fácil à cabeça. Isso só se calibra
jogando, e a defesa é pedir apenas palavra comum.

### 4.4 Repetição

As palavras curtas cabem em muitas rodas e voltam. No primeiro estudo, a que mais voltava em 6 letras e 12 palavras aparecia ~22 vezes em 100
partidas. O coordenador pediu para baixar, e **uma memória das últimas 100 partidas levou a 8,6**; em 6 e 6, 3,4. A tabela está
na [seção 9.3 do design](cruzadinha-design.md#93-repetir-pouco-no-jogo-livre).

**Repetir é próprio do gênero,** e as medidas menores repetem menos: é mais um motivo para começar em 6 e 6. O jogo livre
não repete roda até usar todas as daquela medida.

### 4.5 Desafio do dia

A semente é a data do celular mais a versão do gerador, só com contas inteiras, como no Connect. **O tamanho também
sai da data:** 6 letras com 6 ou 8 palavras, ou 7 com 8. Uma medida só (6 e 8) teria 275 rodas, menos que os dias de um ano.
**Mudar a lista de palavras muda os dias,** então cada mudança cria uma versão nova que só vale dali para a frente. Um teste
guarda as fases de algumas datas.

---

## 5. As palavras

### 5.1 Duas listas

| | **Pedidas** (podem estar na grade) | **Reconhecidas** (valem como extra) |
|---|---|---|
| Quantas (medido) | 2.774: 83 de 3 letras, 355 de 4, 736 de 5, 721 de 6, 879 de 7. Nas medidas-padrão (5 e 4, 6 e 6, 7 e 8) aparecem ~2.200 | 34.717, contando as pedidas |
| O que entra | Forma simples e comum: casa, feliz, andar, nunca | Quase tudo do dicionário: plural, verbo conjugado, palavra rara; e 65 do dia a dia escritas por nós (pix, gif, selfie, açaí) |
| O que não entra | Plural, verbo conjugado, nome próprio, estrangeira, ofensa, tema pesado, palavra que confunde | Só o que o jogo proíbe. Outros insultos contra grupos e palavras pesadas entram, em silêncio |
| Peso no app (medido) | ~9 KB comprimida | 86 KB comprimida, baixada uma vez |

- **Por que só a forma simples na grade:** a pessoa não precisa pensar em CANTAM ou CANTASSE. Com o que sobra já há rodas
  suficientes.
- **Mesmas letras, duas palavras:** o jogo mostra as duas, "FACA / FAÇA", "AVÓ / AVÔ". Se uma delas é feia, só a outra: COCO, LOUÇA.
- **Palavrão e tema pesado, reconhecidos calados:** sem festa e sem contar. A roda de SUPORTE saiu do jogo, porque as mesmas letras
  formam uma palavra que ninguém quer ver ali.

### 5.2 O caminho (medido)

```
VERO, o corretor do LibreOffice → 173.402 formas de 3 a 7 letras → 164.507 grafias, sem contar as que só mudam no acento
   → critérios por script, mais as que ele pode ter cortado errado → 7.059 candidatas → 5 agentes leem uma a uma → 3.081
   → mais 3 leituras e a nossa lista de acertos → 2.774 que cabem em alguma roda usada
```

- O filtro do Letras é preso a 5 letras; o nosso está no protótipo e reusa só o leitor do dicionário e as listas de temas.
- **A leitura salvou o que o script cortaria:** CASA, COISA e AMIGO não têm verbete próprio no dicionário.
- **Limite:** a leitura foi feita por agentes, não por gente. O que escapar se corrige com uma linha em `criterios.txt`. A lista das
  "caladas" ainda precisa de uma leitura completa na construção.

### 5.3 Licença

**Nada novo a baixar:** usamos duas das três fontes do Letras, o VERO e a lista de frequência. O VERO pede crédito, aviso de que a lista
foi modificada, a lista em arquivo separado sob a mesma licença, e que qualquer pessoa possa trocá-la e montar o app de novo
([CREDITOS.md](../../ferramentas/palavra/CREDITOS.md)). A permissão que o dono deu fala "destas listas", as do Letras.
**Para as duas listas novas o dono deu um novo sim em 23/12/2026** (pergunta 6). A frequência serve para saber o que é comum e qual grafia
mostrar; não publicamos número, ordem nem candidatas. As listas finais, com aviso e crédito, nascem em
`ferramentas/cruzadinha/` na construção. A pasta `privado/` do protótipo segue fora do git, porque guarda a contagem da fonte.

---

## 6. O gesto

### 6.1 Regras

| Situação | O que acontece |
|---|---|
| Encostar numa letra e arrastar | A letra acende e o traço segue o dedo |
| Passar por outra letra | Entra. O jogo confere o **caminho** entre dois avisos, então dedo rápido não pula letra |
| Voltar para a letra anterior | A última sai |
| Passar por letra já usada | Nada |
| Encostar de lado numa letra | Ela fica tracejada: "se soltar aqui, eu entro" |
| Letra repetida (dois A) | São duas letras diferentes na roda; qualquer uma serve |
| Soltar | Envia o que está aceso, mais a tracejada. Nunca apaga letra. Com menos de 3, só limpa |
| Ligação, "voltar" ou outra interrupção | Descarta a palavra, nunca envia |
| Segundo dedo | Ignorado; Misturar e Dica também esperam o dedo sair |

São 84 testes dessas regras, com 5, 6 e 7 letras em 4 tamanhos de roda (medido).

### 6.2 A letra errada no caminho (medido)

Com 7 letras na tela pequena, quem vai da 1ª à 3ª passa a ~32 px do centro da 2ª, quase em cima. **A nossa regra:** no miolo da
letra ela entra na hora; no anel em volta, só se o dedo **virar** ou soltar ali. Quem passa reto está a caminho de outra. O
miolo cresce sozinho quando há espaço, então é uma regra só para todas as telas.

Palavras lidas certas, dedo simulado, 1.500 a 4.500 por caso. "Simples" já usa o melhor tamanho para cada caso:

| Dedo | Letras | 320 × 568: simples → nossa | 360 × 780: simples → nossa |
|---|---|---|---|
| Calmo | 7 | 98,9 → 99,9% | 99,9 → 99,9% |
| Lento, que para e treme | 7 | 98,7 → 99,4% | 99,9 → 99,6% |
| Rápido | 6 | 97,9 → 98,1% | 99,9 → 100% |
| Rápido | 7 | **87,3 → 95,5%** | 98,3 → 98,3% |
| Desajeitado | 6 | 89,4 → 89,5% | 96,7 → 96,7% |
| Desajeitado | 7 | **63,5 → 79,8%** | 85,3 → 87,3% |

**A regra só faz diferença onde é apertado,** 7 letras em tela pequena, e não atrapalha no resto. Mesmo assim, ali um dedo desajeitado
ainda erra 1 em 5: é um motivo para começar em 6 letras. São erros escolhidos por nós; mostram qual regra é melhor, não
quanto uma pessoa vai acertar.

### 6.3 Outros cuidados

- **Dedo cobrindo a letra:** a letra cresce, e a palavra em formação aparece acima da roda, longe do dedo.
- **Borda da tela:** o "voltar" do Android ocupa ~30 px de cada lado
  ([Android](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/packages/overlays/NavigationBarModeGesturalOverlay/res/values/config.xml)),
  até 40 no ajuste mais sensível (dedução). A área de toque das letras começa a 40 px ou mais em 320 de largura e a 35 em 360 (medido).
- **Começar a próxima palavra durante o efeito do acerto** funciona: só o enfeite da roda se mexe, as letras ficam paradas (testado
  de 0 a 300 ms depois do acerto).
- **Resposta:** a nossa conta por movimento do dedo leva ~0,1 ms (medido no PC, sem contar o tempo de a tela pintar).

### 6.4 Sem arrastar

Exigência de acessibilidade ([WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)), e a única saída com leitor de tela:

- **Tocar letra por letra.** Misturar e Dica, dos dois lados da palavra, viram Apagar e Enviar. O protótipo completa uma fase
  assim (medido).
- Cada letra é um botão com nome: "A, letra 2 de 6". O resultado é falado sem mover o foco: "CASA, achada. Faltam 5."
  ([WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)).
- **A grade tem versão falada:** "Horizontal, 4 letras: A, vazia, vazia, A."
- Teclado do computador: digitar, Apagar e Enter.
- Letra escolhida muda de cor **e** de tamanho; nada só pela cor.

---

## 7. A tela pequena

Conta para 320 × 568, conferida no protótipo:

| Faixa | Altura |
|---|---|
| Topo (voltar, nome, "4 de 10") | 44 |
| **Grade,** com respiro | 256 |
| Misturar · palavra em formação · Dica | 44 |
| **Roda** (letras de 50 px) | 212 |
| Respiro | 12 |

A grade tem no máximo **11 × 9 casas**, e a menor casa tem 25 px. As casas não são alvo de toque para jogar. Em 360 × 780 elas
chegam a 44 px. **Abaixo de 568 a roda encolhe:** em 320 × 548 nada muda na grade (medido). Mais baixo que isso, no navegador com
barras, o jogo livre pede uma grade de 8 linhas (sai em 98,7% ou mais das vezes, medido) e a casa pode passar um pouco dos 24 px para
baixo. **Letra aumentada a 130% ainda não foi medida.**
Veja [tela-pequena.png](../../prototipos/cruzadinha/capturas/tela-pequena.png).

---

## 8. Identidade: três direções

As três estão desenhadas, no claro e no escuro, em
[direcoes.png](../../prototipos/cruzadinha/capturas/direcoes.png). São esboços: servem para escolher o rumo, não são o design.

| | **Ciranda** (recomendada) | **Rodopio** | **Cruzadinha** |
|---|---|---|---|
| Ideia | Letras de mãos dadas numa roda, como na dança | Um pião visto de cima | Revistinha de passatempo e caneta marca-texto |
| Cores | Areia, rosa de chita e fita dourada; à noite, roxo-escuro | Verde-água, madeira e laranja | Papel, preto e amarelo |
| Ao acertar | A roda dá um passo e as letras saltam para a grade | O pião gira | A caneta risca a palavra |
| Grade completa | Todas as palavras dançam em volta, em onda | O pião gira e assenta | A página ganha um visto |
| A favor | O nome **é** o gesto: dar as mãos em roda. Brasileira, limpa | Alegre; combina com "misturar" | Todo mundo entende o nome |
| Contra | A editora Ciranda Cultural publica palavras cruzadas, e já há um jogo (não de palavras) com o nome exato | Não fala de palavras | Lembra o caderno do Sudoku; já há jogo de palavras com o nome exato |

**Nomes conferidos** em 23/12/2026 na App Store e no Google Play do Brasil e na web. "Não achei" não quer dizer que não existe. **O INPI
(marcas) foi consultado depois da decisão:** veja a [seção 2.2 do design](cruzadinha-design.md#22-o-nome).

| Nome | O que existe |
|---|---|
| **Ciranda** | [Um jogo de anéis](https://apps.apple.com/br/app/ciranda/id6817083792), de 18/11/2026, que não é de palavras; apps de outros ramos; a editora Ciranda Cultural, que publica [palavras cruzadas](https://www.buscape.com.br/livros/365-palavras-cruzadas-vol-1-cultural-ciranda-9788538069461). Nenhum jogo de palavras |
| **Rodopio** | Não achei nada |
| **Cruzadinha** | [Um jogo de palavras com o nome exato](https://play.google.com/store/apps/details?id=com.anderson.andre.dev.cruzadinha) e dois com roda de letras e "Cruzadinha" no nome, como o [Rolê das Letras](https://play.google.com/store/apps/details?id=br.com.zeroeum.roledasletras) |
| Roda de Letras | **Descartado:** [mesmo nome e mesma mecânica](https://apps.apple.com/br/app/id6847155328), de 17/12/2026 |
| Embolada | Não achei; reserva, se nenhum agradar |

---

## 9. O que entra

| Funcionalidade | Quando | Por quê |
|---|---|---|
| Arrastar, ou tocar letra por letra | Agora | Seção 6 |
| **Desafio do dia** | Agora | Igual para todos; o tamanho sai da data (4.5) |
| **Jogo livre sem fim** | Agora | Terminou, "Próxima" |
| Escolher **letras** (5, 6, 7) e **palavras** (4, 6, 8, 12 ou outro número a partir de 3) | Agora | O máximo é 8 com 5 letras e 12 com 6 ou 7; o atalho 12 some com 5 |
| **Dica grátis:** abre uma letra da palavra à escolha | Agora | O final mostra quantas foram usadas |
| Misturar as letras | Agora | Ajuda a ver palavra nova |
| Palavras extras contadas | Agora | "8 palavras e mais 3 extras". Não valem dica, porque a dica já é grátis |
| Salvar e continuar; claro e escuro; som e vibração desligáveis; movimento reduzido | Agora | Padrão da casa |
| Ver o significado da palavra | Depois | Precisaria de outra fonte e outra licença |
| **Disputa em sala** | Depois | Todos com as mesmas letras; cabe na corrida do Letras |
| Mapa de fases, moedas, vidas, relógio, sequência de dias | Nunca | São deles, ou trazem pressa e culpa |

**Duração (dedução, sem teste com gente):** ~2 minutos com 5 letras e 4 palavras, 3 a 5 com 6 e 8.

---

## 10. Encaixe e riscos

| Lugar | Muda? |
|---|---|
| `src/games/cruzadinha/` | Tudo do jogo fica aqui |
| `ferramentas/cruzadinha/` | O filtro e os créditos das listas |
| `src/core`, `src/shell`, `worker/`, outros jogos | **Não** |
| `vitest.config.ts` | Uma linha, para cobrar 100% de testes no motor |
| `docs/PLANO.md` e `README.md` | A linha da fase 9 e a da licença |

Aproveitamos por cópia: o traço fora do React e o segundo dedo (Connect), o desafio pela data (Connect), os anúncios falados, a tela de
créditos e o toque duplo (Letras).

| Risco | Como evitar |
|---|---|
| **Letra errada no celular de verdade** | Seção 6.2; o tamanho das áreas fica num lugar só, para ajustar depois de um teste no aparelho |
| **Palavra que incomoda ou que ninguém conhece** | Duas leituras feitas; lista de exceções; nova leitura das rodas mais usadas na revisão |
| **Parecer cópia** | Tabela da seção 3 conferida item a item no fim |
| **"Conheço essa palavra e ele não"** | ~35 mil reconhecidas. O dicionário é de 2013: juntamos 65 do dia a dia, em `acrescentadas.txt`, e a lista cresce fácil |
| **Lista mudar e trocar o desafio do dia** | Versão do gerador, valendo só dali para a frente |
| **"Voltar" sem querer pela borda** | Letras longe da borda; "voltar" abre a pausa; salvar a cada palavra |

---

## 11. Limites deste estudo

- **Nenhum celular real:** tempo, toque, borda e leitor de tela ficam para o teste no aparelho.
- **Nenhuma pessoa jogou:** duração e dificuldade são conta e dedução.
- O dedo é simulado, com erros escolhidos por nós.
- Concorrentes vistos pelas lojas, não jogados.

---

## 12. Decisões do dono

✅ **Decididas pelo dono em 23/12/2026,** neste chat: "Sim, autorizo" para a 6 e "Ok em tudo" para as outras. Valem todas as
recomendações. No mesmo dia o coordenador, por delegação do dono, confirmou as respostas 1 a 5 e pediu quatro correções: extra com duas grafias
sempre aceita, medir de novo quando a tela muda, seta de voltar maior e menos repetição em 6 e 12. Imagens: [direcoes.png](../../prototipos/cruzadinha/capturas/direcoes.png).

| # | Pergunta | Recomendação, agora decisão |
|---|---|---|
| 1 | **Nome e visual:** Ciranda, Rodopio ou Cruzadinha? | **Ciranda:** letras de mãos dadas em roda são o próprio gesto. Saiba antes: já existe um jogo pequeno com esse nome, que não é de palavras, e a editora Ciranda Cultural publica palavras cruzadas. Rodopio é o mais livre. O registro de marcas ainda não tinha sido consultado; foi depois, no design |
| 2 | **Só um celular na primeira versão?** | **Sim.** O gesto e as palavras precisam ficar bons primeiro; a disputa em sala vem depois, se você gostar |
| 3 | **Desafio do dia e jogo livre sem fim, sem mapa de fases nem moedas?** | **Sim,** os dois |
| 4 | **A pessoa escolhe 5, 6 ou 7 letras e quantas palavras** (4, 6, 8, 12 ou outro número)? O máximo é 8 com 5 letras e 12 com 6 ou 7 | **Sim,** começando em 6 letras e 6 palavras |
| 5 | **Jogo calmo?** Ganha quem completa a grade; não dá para perder, sem relógio, dica grátis, partida de 2 a 5 minutos | **Sim.** A tensão já é do Letras |
| 6 | ✅ **Autorização para publicar, no app e no repositório, duas listas novas de palavras** (as que o jogo pede e as que ele reconhece) e a página do protótipo, que leva um pedaço delas. Qualquer pessoa poderá baixar o código, trocar as listas, montar o app assim e examinar o funcionamento para corrigir a troca. O resto do código não muda de licença | **Sim:** é a mesma permissão que você deu nas listas do Letras. Nada novo a baixar |

**Já decidido por nós, por ser detalhe:** a grade só pede palavra comum na forma simples; plural e verbo conjugado valem como extra;
extra conta para os totais quando a partida fica completa e não vale dica; a grade mostra acento; palavrão é aceito calado.

**Depois da resposta:** design com telas para aprovar e o protótipo que se mexe. Código do jogo só depois.

---

## 13. Fontes

- **Gênero:** lojas do [WoW](https://apps.apple.com/br/app/words-of-wonders-crossword/id1369521645), [Wordscapes](https://apps.apple.com/br/app/wordscapes/id1207472156), [Word Cookies](https://apps.apple.com/us/app/word-cookies/id1153883316) e [Roda de Letras](https://apps.apple.com/br/app/id6847155328); [avaliações](https://itunes.apple.com/br/rss/customerreviews/page=1/id=1369521645/sortby=mostrecent/json)
- **Lei:** [9.610](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm), [9.279](https://www.planalto.gov.br/ccivil_03/leis/l9279.htm)
- **Gesto e acessibilidade:** [padrão de desbloqueio do Android](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/com/android/internal/widget/LockPatternView.java), WCAG [2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) e [4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- **Palavras:** [CREDITOS.md](../../ferramentas/palavra/CREDITOS.md) do Letras
- **Medições:** [prototipos/cruzadinha/medicoes/](../../prototipos/cruzadinha/medicoes/)
